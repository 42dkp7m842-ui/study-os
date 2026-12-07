const firebaseConfig = {
 apiKey: 'AIzaSyAEsP_gIHzvL_IlalGgobI6PrMS-DHB__g',
 authDomain: 'learning-lab-sync.firebaseapp.com',
 projectId: 'learning-lab-sync',
 appId: '1:540438162675:web:46781e2b6226ddcde7db86'
};
const ownerUid='mSfrjoVothZeXox5dvUahlMR5Q42';

const BASE="https://www.gstatic.com/firebasejs/12.11.0/", LIMIT=3*1024*1024;
const bytes=s=>new TextEncoder().encode(s).length;
const canonical=v=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const normalize=v=>JSON.parse(JSON.stringify(v));
const same=(a,b)=>canonical(normalize(a))===canonical(normalize(b));
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(v))))).map(n=>n.toString(16).padStart(2,"0")).join("");
function split(s){const a=[];for(let i=0;i<s.length;){let end=Math.min(i+100000,s.length);if(end<s.length&&/[\uD800-\uDBFF]/.test(s[end-1]))end--;a.push(s.slice(i,end));i=end}return a}
export function syncDecision(local,remote,base,manual){
 if(!remote)return base?"missing":manual?"first":"wait";
 if(local===remote.hash)return "same";
 if(!base)return "initial";
 if(base.revision===remote.revision&&base.hash===remote.hash)return "push";
 if(local===base.hash)return "pull";
 return "conflict";
}
function snapshotDB(scope,value){
 return new Promise((resolve,reject)=>{const req=indexedDB.open("personal-os-cloud-safety-v1",1);req.onupgradeneeded=()=>req.result.createObjectStore("snapshots");req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction("snapshots",value===undefined?"readonly":"readwrite"),st=tx.objectStore("snapshots"),q=value===undefined?st.get(scope):st.put(value,scope);let result;q.onsuccess=()=>result=q.result;tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error("控えの保存に失敗しました"))}}});
}
function download(scope,value){const blob=new Blob([JSON.stringify(value,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=scope+"-sync-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
export function mountPersonalSync(adapter){
 const scope=adapter.scope;if(!["career","study"].includes(scope))throw Error("同期対象が不正です");
 const prefKey="personal-os-sync-v1:"+scope;let pref={};try{pref=JSON.parse(localStorage.getItem(prefKey)||"{}")||{}}catch{}
 const persist=v=>{localStorage.setItem(prefKey,JSON.stringify(v));pref=v};
 const root=document.createElement("details");root.id="personal-cloud-sync";root.className="card panel";root.style.cssText="width:calc(100% - 32px);max-width:836px;margin:12px auto calc(112px + env(safe-area-inset-bottom, 0px));box-sizing:border-box;overflow-wrap:anywhere;order:1";
 const make=(tag,text,parent=root)=>{const el=document.createElement(tag);if(text)el.textContent=text;parent.append(el);return el};
 make("summary","端末同期・クラウドバックアップ").style.cssText="min-height:44px;cursor:pointer;align-content:center;font-weight:700";
 const status=make("p","未接続：端末内保存を継続");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 make("small","初回はiPhoneの既存データをバックアップし、先に同期を開始。iPadはその後、同じアカウントで接続してください。同期対象はこのアプリのみ。無料枠内、1回の本文上限3 MiB。");
 const email=make("input");email.type="email";email.placeholder="Firebaseのメールアドレス";email.autocomplete="username";email.setAttribute("aria-label","メールアドレス");
 const pwd=make("input");pwd.type="password";pwd.placeholder="パスワード";pwd.autocomplete="current-password";pwd.setAttribute("aria-label","パスワード");
 const buttons=make("div");buttons.style.cssText="display:grid;gap:8px;margin-top:10px";
 let sdk,auth,db,user,busy=false,pending=null,epoch=0,retryAfter=0,lastRun=0,timer,booting=false;
 const button=(label,fn)=>{const b=make("button",label,buttons);b.type="button";b.style.cssText="min-height:44px;width:100%;white-space:normal";b.onclick=()=>Promise.resolve().then(fn).catch(fail);return b};
 const login=button("接続・ログイン",async()=>{if(busy||booting)return;booting=true;try{await init();await sdk.setPersistence(auth,sdk.browserLocalPersistence);if(!email.value||!pwd.value)throw Error("メールアドレス・パスワードを入力してください");const c=await sdk.signInWithEmailAndPassword(auth,email.value,pwd.value);pwd.value="";if(c.user.uid!==ownerUid){await sdk.signOut(auth);throw Error("許可されたアカウントではありません")}user=c.user;epoch++;draw();message("ログイン済み。初回同期を開始してください。");if(pref.enabled){booting=false;await sync(false)}}finally{booting=false;draw()}});
 const start=button("同期を開始／今すぐ同期",()=>sync(true));
 const pull=button("クラウドのデータを取り込む",()=>resolvePending("pull"));
 const push=button("端末のデータをクラウドに採用",()=>resolvePending("push"));
 button("現在の端末データをJSON保存",()=>download(scope,adapter.read()));
 const remoteBackup=button("保留中のクラウドデータをJSON保存",()=>{if(!pending?.remote)throw Error("保留中のクラウドデータがありません");download(scope+"-cloud",pending.remote.value)});
 button("同期前の端末データを取得",async()=>{const v=await snapshotDB(scope);if(!v)throw Error("同期前の控えはまだありません");download(scope+"-before-sync",v.local)});
 button("同期前のクラウド控えを取得",async()=>{const v=await snapshotDB(scope);if(!v?.remote)throw Error("以前のクラウド控えはまだありません");download(scope+"-cloud-before-sync",v.remote)});
 const logout=button("同期停止・ログアウト",async()=>{if(busy||booting)return;epoch++;persist({...pref,enabled:false});await sdk.signOut(auth);user=null;pending=null;draw();message("同期停止。端末データは保持しています。")});
 const link=make("a","Firebase Console（権限・無料枠）");link.href="https://console.firebase.google.com/";link.target="_blank";link.rel="noopener noreferrer";
 const message=s=>{status.textContent=s;draw()};
 function draw(){email.hidden=pwd.hidden=login.hidden=!!user;start.hidden=logout.hidden=!user;pull.hidden=!(user&&pending&&["initial","pull","conflict"].includes(pending.kind));push.hidden=!(user&&pending&&pending.kind==="conflict");remoteBackup.hidden=!pending?.remote;for(const b of [login,start,pull,push,logout])b.disabled=busy||booting}
 const style=document.createElement("style");style.textContent="#personal-cloud-sync[hidden],#personal-cloud-sync [hidden]{display:none!important}#personal-cloud-sync input{width:100%;box-sizing:border-box;margin-top:8px;font-size:16px;min-height:44px}#personal-cloud-sync small{display:block;margin:6px 0}";document.head.append(style);
 adapter.mount(root);draw();
 async function init(){if(sdk)return;const [a,b,d]=await Promise.all([import(BASE+"firebase-app.js"),import(BASE+"firebase-auth.js"),import(BASE+"firebase-firestore.js")]);const app=a.initializeApp(firebaseConfig,"personal-os-sync");auth=b.getAuth(app);db=d.getFirestore(app);sdk={...b,...d};await auth.authStateReady()}
 async function local(){const v=normalize(adapter.read());adapter.validate(v);const text=JSON.stringify(v);if(bytes(text)>LIMIT)throw Error("同期対象が3 MiBを超えています。JSONを保存してください。");return {value:v,text,hash:await digest(v)}}
 function fail(e){if(e?.code==="resource-exhausted")retryAfter=Date.now()+3600000;message("同期停止・端末データ保持："+(e?.code==="permission-denied"?"FirebaseのアクセスルールにStudy OS・CAREER OSの許可が必要です。":e?.message||String(e)))}
 function refs(){const uid=user.uid,meta=sdk.doc(db,"users",uid,"learningApps",scope),part=i=>sdk.doc(db,"users",uid,"learningApps",scope,"chunks",String(i));return {meta,part}}
 async function readRemote(tx,meta,part){const snap=await tx.get(meta);if(!snap.exists())return null;const h=snap.data();if(h.schema!==1||typeof h.revision!=="string"||!Number.isInteger(h.parts)||h.parts<1||h.parts>40||!Number.isInteger(h.bytes)||h.bytes<0||h.bytes>LIMIT)throw Error("クラウド形式が不正です");
 const docs=await Promise.all(Array.from({length:h.parts},(_,i)=>tx.get(part(i))));const pieces=docs.map(x=>{if(!x.exists()||typeof x.data().text!=="string")throw Error("クラウドの一部が欠損しています");return x.data().text});const text=pieces.join("");if(bytes(text)!==h.bytes)throw Error("クラウドの容量情報が一致しません");const value=JSON.parse(text);adapter.validate(value);return {revision:h.revision,hash:await digest(value),value,pieces}}
 function put(tx,meta,part,local,remote){const pieces=split(local.text);if(pieces.length>40)throw Error("分割数が上限を超えました");for(let i=0;i<pieces.length;i++)if(pieces[i]!==remote?.pieces[i])tx.set(part(i),{text:pieces[i]});for(let i=pieces.length;i<(remote?.pieces.length||0);i++)tx.delete(part(i));const revision=crypto.randomUUID();tx.set(meta,{schema:1,revision,parts:pieces.length,bytes:bytes(local.text),updatedAt:sdk.serverTimestamp()});return {revision,hash:local.hash}}
 function complete(b){persist({enabled:true,base:b});pending=null;message("同期済み · "+new Date().toLocaleString("ja-JP"))}
 async function sync(manual=false){
 if(busy||booting||!user||!navigator.onLine||(!manual&&(!pref.enabled||pending||Date.now()<retryAfter||Date.now()-lastRun<60000)))return;
 if(!adapter.safe()){if(manual)message("入力・学習を終了してから同期してください。");return}
 if(auth.currentUser?.uid!==ownerUid)throw Error("ログイン状態が変わりました");
 busy=true;lastRun=Date.now();const e=epoch;draw();message("同期中…");
 try{
  const l=await local(),{meta,part}=refs(),base=pref.base;
  let r=await sdk.runTransaction(db,async tx=>{const header=await tx.get(meta);if(base&&header.exists()&&header.data().revision===base.revision&&l.hash===base.hash)return {kind:"done",base};const remote=await readRemote(tx,meta,part);const kind=syncDecision(l.hash,remote,base,manual);if(kind==="push"&&!adapter.empty(l.value)){if(!pref.enabled&&!manual)return {kind:"wait"};return {kind:"done",base:put(tx,meta,part,l,remote)}};return {kind,remote}});
  if(e!==epoch)return;
  if(r.kind==="first"){
   if(adapter.empty(l.value))return message("空の端末データは送信しません。先にiPhoneの登録データを準備してください。");
   if(!confirm("この端末の現在のデータを初回クラウドバックアップに登録しますか？ iPhone側のデータであることを確認してください。"))return message("初回同期を中止しました。");
   await snapshotDB(scope,{at:new Date().toISOString(),local:l.value,remote:null});
   if(!adapter.safe()||!same(adapter.read(),l.value))return message("端末データが変わりました。もう一度同期してください。");
   const b=await sdk.runTransaction(db,async tx=>{const remote=await readRemote(tx,meta,part);if(remote)throw Error("別端末が先に同期しました。再度同期してください。");return put(tx,meta,part,l,null)});complete(b);return;
  }
  if(r.kind==="done"){complete(r.base);return}
  if(r.kind==="same"){complete({revision:r.remote.revision,hash:r.remote.hash});return}
  if(["initial","pull","conflict"].includes(r.kind)){
   pending={kind:r.kind,remote:r.remote,localHash:l.hash,local:l.value};
   if(r.kind==="pull"&&!manual&&adapter.autoPull()){busy=false;await resolvePending("pull",true);return}
   root.open=true;message(r.kind==="conflict"?"双方で変更を検出。両方を保持し停止。控えを保存してから採用するデータを確認してください。":r.kind==="initial"?"クラウドに既存データがあります。iPadでは取り込みを選択してください。":"別端末の更新があります。取り込みを選択してください。");return;
  }
  message(r.kind==="missing"?"以前のクラウド記録が見つかりません。上書きを停止しました。":r.kind==="push"?"空の端末データでの上書きを停止しました。":"初回同期を開始してください。");
 }finally{busy=false;draw()}
 }
 async function resolvePending(mode,automatic=false){
 if(!pending||busy||!user||!adapter.safe())return;const p=pending,l=await local();if(l.hash!==p.localHash){pending=null;return message("端末データが変わりました。再同期して確認してください。")}
 if(!automatic&&!confirm(mode==="pull"?"クラウドのデータを取り込みますか？ 現在の端末データは復元用の控えに保存します。":"端末側を採用しますか？ 現在のクラウドデータと端末データの両方を控えに保存します。"))return;
 if(mode==="push"&&(p.kind!=="conflict"||adapter.empty(l.value)))throw Error("このデータはクラウドに上書きできません。");
 busy=true;draw();try{
  await snapshotDB(scope,{at:new Date().toISOString(),local:l.value,remote:p.remote.value});
  if(!adapter.safe()||!same(adapter.read(),l.value))throw Error("端末が変更されました。同期をやり直してください。");
  const {meta,part}=refs();const result=await sdk.runTransaction(db,async tx=>{const r=await readRemote(tx,meta,part);if(!r||r.revision!==p.remote.revision||r.hash!==p.remote.hash)throw Error("クラウドが変更されました。同期をやり直してください。");return mode==="push"?put(tx,meta,part,l,r):{revision:r.revision,hash:r.hash}});
  if(mode==="pull"){
   if(!adapter.safe()||!same(adapter.read(),l.value))throw Error("端末が変更されました。取り込みを中止しました。");
   adapter.apply(structuredClone(p.remote.value));const applied=await local();if(applied.hash!==result.hash){persist({enabled:false,base:result});pending=null;return message("取り込み完了。互換変換後の内容を確認し、問題なければ再度同期を開始してください。")}
  }
  complete(result);
 }catch(e){pending=null;throw e}finally{busy=false;draw()}
 }
 function tick(){if(document.visibilityState!=="visible")return;if(pending?.kind==="pull"&&pref.enabled&&!busy&&adapter.safe()&&adapter.autoPull()){resolvePending("pull",true).catch(fail);return}sync(false).catch(fail)}
 function changed(){clearTimeout(timer);timer=setTimeout(tick,1500)}
 window.addEventListener("online",tick);document.addEventListener("visibilitychange",tick);window.addEventListener("personal-os-saved",changed);setInterval(tick,120000);
 if(pref.enabled||pref.base){booting=true;init().then(()=>{if(auth.currentUser?.uid===ownerUid){user=auth.currentUser;epoch++;message("接続済み：端末保存を優先")}else message("再ログインしてください")}).catch(fail).finally(()=>{booting=false;draw();tick()})}
}
