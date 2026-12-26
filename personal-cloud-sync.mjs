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
// Read-only cloud check: never uploads or overwrites an unsynced local edit.
export function cloudUpdateDecision(local,remote,base){
 if(!remote)return "missing";
 if(local===remote.hash)return "same";
 if(!base)return "initial";
 if(local===base.hash)return "pull";
 if(base.hash===remote.hash)return "local-only";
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
 // Upgrade safety: never automatically adopt either copy on first load of recovery release.
 if(pref.recoveryVersion!==2)persist({...pref,enabled:false,recoveryVersion:2});
 const root=document.createElement("details");root.id="personal-cloud-sync";root.className="card panel";root.style.cssText="width:calc(100% - 32px);max-width:836px;margin:12px auto calc(112px + env(safe-area-inset-bottom, 0px));box-sizing:border-box;overflow-wrap:anywhere;order:1";
 const make=(tag,text,parent=root)=>{const el=document.createElement(tag);if(text)el.textContent=text;parent.append(el);return el};
 make("summary","端末同期・クラウドバックアップ").style.cssText="min-height:44px;cursor:pointer;align-content:center;font-weight:700";
 const status=make("p","未接続：端末内保存を継続");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 make("small","上部のクラウド確認で別端末の変更を確認できます。自動同期中は端末に未同期の変更がない場合だけ安全に取り込みます。");
 if(scope==="study"&&adapter.beforePush){
  make("p","ガイドの目標・達成・メモ・週の振り返りも一緒に同期します。ガイドで変更した後は、自動同期を有効にした週間アプリをオンラインで開いてください。").className="dg-cloud-info";
  make("small","両端末で同じアカウントを使い、初回は最新の記録がある端末から同期します。どちらかを優先すると、両アプリの記録が対象になります。上書きする前に双方のJSONを保存してください。同期できる容量は合計3 MiBまでです。");
 }else make("small","復旧時は両端末の自動同期を停止し、iPhoneの正しいデータをJSON保存 → iPhoneで端末優先 → iPadでクラウド優先 → 両端末確認後に自動同期再開。同期対象はこのアプリのみ。無料枠内、1回の本文上限3 MiB。");
 const email=make("input");email.type="email";email.placeholder="Firebaseのメールアドレス";email.autocomplete="username";email.setAttribute("aria-label","メールアドレス");
 const pwd=make("input");pwd.type="password";pwd.placeholder="パスワード";pwd.autocomplete="current-password";pwd.setAttribute("aria-label","パスワード");
 const buttons=make("div");buttons.style.cssText="display:grid;gap:8px;margin-top:10px";
 let sdk,auth,db,user,busy=false,pending=null,epoch=0,retryAfter=0,lastRun=0,timer,booting=false,unsubscribe=null,remoteHint=null,lastHintAttempt=null;
 const headerButton=document.createElement('button');headerButton.type='button';headerButton.className='personal-cloud-check secondary';headerButton.hidden=true;headerButton.textContent='クラウド確認';headerButton.setAttribute('aria-label','クラウドの更新を確認・反映');document.querySelector('header')?.append(headerButton);
 headerButton.onclick=()=>checkCloud().catch(e=>{fail(e);alert(e?.message||String(e))});
 const button=(label,fn)=>{const b=make("button",label,buttons);b.type="button";b.style.cssText="min-height:44px;width:100%;white-space:normal";b.onclick=()=>Promise.resolve().then(fn).catch(fail);return b};
 const login=button("接続・ログイン",async()=>{if(busy||booting)return;booting=true;try{await init();await sdk.setPersistence(auth,sdk.browserLocalPersistence);if(!email.value||!pwd.value)throw Error("メールアドレス・パスワードを入力してください");const c=await sdk.signInWithEmailAndPassword(auth,email.value,pwd.value);pwd.value="";if(c.user.uid!==ownerUid){await sdk.signOut(auth);throw Error("許可されたアカウントではありません")}user=c.user;epoch++;watchRemote();draw();message("ログイン済み。初回同期を開始してください。");if(pref.enabled){booting=false;await sync(false)}}finally{booting=false;draw()}});
 const start=button("自動同期を再開／今すぐ同期",()=>sync(true));
 const check=button('クラウドの更新を確認・反映',()=>checkCloud());
 const pull=button("クラウドのデータを優先",()=>forceSync("pull"));
 const push=button("この端末のデータを優先",()=>forceSync("push"));
 push.style.border="2px solid #b45309";
 button("現在の端末データをJSON保存",()=>download(scope,adapter.read()));
 const remoteBackup=button("保留中のクラウドデータをJSON保存",()=>{if(!pending?.remote)throw Error("保留中のクラウドデータがありません");download(scope+"-cloud",pending.remote.value)});
 button("同期前の端末データを取得",async()=>{const v=await snapshotDB(scope);if(!v)throw Error("同期前の控えはまだありません");download(scope+"-before-sync",v.local)});
 button("同期前のクラウド控えを取得",async()=>{const v=await snapshotDB(scope);if(!v?.remote)throw Error("以前のクラウド控えはまだありません");download(scope+"-cloud-before-sync",v.remote)});
 const pause=button("自動同期を停止（ログイン維持）",()=>{if(busy||booting)return;persist({...pref,enabled:false});message("自動同期停止。手動で同期方向を選択できます。")});
 const logout=button("同期停止・ログアウト",async()=>{if(busy||booting)return;epoch++;stopWatching();persist({...pref,enabled:false});await sdk.signOut(auth);user=null;pending=null;draw();message("同期停止。端末データは保持しています。")});
 const settings=make("details","");make("summary","端末設定・バックアップ履歴",settings);const device=make("input","",settings);device.placeholder="端末名（例：iPhone）";device.setAttribute("aria-label","端末名");device.value=pref.deviceName||"";device.onchange=()=>{persist({...pref,deviceName:device.value.trim().slice(0,60)});draw()};
 const role=make("select","",settings);role.setAttribute("aria-label","端末区分");for(const [value,label] of [["none","指定なし"],["main","メイン端末"],["sub","サブ端末"]]){const option=make("option",label,role);option.value=value}role.value=pref.role||"none";role.onchange=()=>{persist({...pref,role:role.value});draw()};
 const info=make("p","",settings);info.style.whiteSpace="pre-line";
 make("label","JSONから端末データを復元",settings);const restoreInput=make("input","",settings);restoreInput.type="file";restoreInput.accept=".json,application/json";restoreInput.setAttribute("aria-label","JSONから端末データを復元");restoreInput.onchange=()=>restoreJSON().catch(fail);
 const historyButton=make("button","過去3世代のバックアップをJSON保存",settings);historyButton.type="button";historyButton.onclick=()=>snapshotDB(scope+":history").then(v=>{if(!v?.length)throw Error("履歴はまだありません");download(scope+"-history",v)}).catch(fail);
 const link=make("a","Firebase Console（権限・無料枠）",settings);link.href="https://console.firebase.google.com/";link.target="_blank";link.rel="noopener noreferrer";
 const message=s=>{status.textContent=s;draw()};
 function draw(){email.hidden=pwd.hidden=login.hidden=!!user;start.hidden=check.hidden=logout.hidden=pause.hidden=pull.hidden=push.hidden=!user;headerButton.hidden=!user;headerButton.disabled=busy||booting;headerButton.textContent=busy?'同期中…':pending?.kind==='conflict'?'同期の競合を確認':pending||hasNewRemote()?'クラウド更新あり':'クラウド確認';headerButton.dataset.changed=String(!!pending||hasNewRemote());headerButton.title=status.textContent;remoteBackup.hidden=!pending?.remote;for(const b of [login,start,check,pull,push,pause,logout,restoreInput,device,role,historyButton])b.disabled=busy||booting;info.textContent="自動同期："+(pref.enabled?"有効":"停止中")+"\n端末："+(pref.deviceName||"未設定")+"\n最終同期："+(pref.lastSync||"未記録")+"\n最終バックアップ："+(pref.lastBackup||"未記録")+"\n端末区分は表示用です。競合時は手動で選択してください。"}
 const style=document.createElement("style");style.textContent="#personal-cloud-sync[hidden],#personal-cloud-sync [hidden],.personal-cloud-check[hidden]{display:none!important}.personal-cloud-check{min-height:44px!important;font-size:12px!important;white-space:normal;padding:7px 12px!important;flex:none}.personal-cloud-check[data-changed=true]{border:2px solid #79AFA2!important;background:#28493F!important;color:#F2F7F3!important}#personal-cloud-sync input{width:100%;box-sizing:border-box;margin-top:8px;font-size:16px;min-height:44px}#personal-cloud-sync small{display:block;margin:6px 0}";document.head.append(style);
 adapter.mount(root);draw();
 async function init(){if(sdk)return;const [a,b,d]=await Promise.all([import(BASE+"firebase-app.js"),import(BASE+"firebase-auth.js"),import(BASE+"firebase-firestore.js")]);const app=a.initializeApp(firebaseConfig,"personal-os-sync");auth=b.getAuth(app);db=d.getFirestore(app);sdk={...b,...d};await auth.authStateReady()}
 async function local(){const v=normalize(adapter.read());adapter.validate(v);const text=JSON.stringify(v);if(bytes(text)>LIMIT)throw Error("同期対象が3 MiBを超えています。JSONを保存してください。");return {value:v,text,hash:await digest(v)}}
 function fail(e){if(e?.code==="resource-exhausted")retryAfter=Date.now()+3600000;message("同期エラー・端末データ保持："+(e?.code==="permission-denied"?"FirebaseのアクセスルールにStudy OS・CAREER OSの許可が必要です。":e?.message||String(e)))}
 function refs(){const uid=user.uid,meta=sdk.doc(db,"users",uid,"learningApps",scope),part=i=>sdk.doc(db,"users",uid,"learningApps",scope,"chunks",String(i));return {meta,part}}
 function hasNewRemote(){return !!remoteHint&&remoteHint!==pref.base?.revision}
 function canPull(){return adapter.safe()&&(!adapter.canPull||adapter.canPull())}
 function stopWatching(){if(unsubscribe)unsubscribe();unsubscribe=null;remoteHint=null;lastHintAttempt=null}
 function watchRemote(){
  stopWatching();if(!user||auth.currentUser?.uid!==ownerUid)return;
  const {meta}=refs();
  // Observe only the small version document; actual content is fetched transactionally.
  unsubscribe=sdk.onSnapshot(meta,{includeMetadataChanges:true},snap=>{
   if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
   const revision=snap.exists()?snap.data().revision:null;
   if(typeof revision!=="string"&&revision!==null)return;
   if(remoteHint!==revision){remoteHint=revision;lastHintAttempt=null}
   draw();if(hasNewRemote()&&pref.enabled)tick();
  },e=>{if(e?.code==="resource-exhausted")retryAfter=Date.now()+3600000;message("更新通知を取得できません。クラウド確認から手動更新できます。")});
 }
 async function checkCloud(){
  if(busy||booting||!user)return;
  if(!navigator.onLine)throw Error("オンラインで実行してください。");
  if(!canPull())throw Error("入力・学習・日報または週報を保存してから、ホームまたは設定で更新してください。");
  if(auth.currentUser?.uid!==ownerUid)throw Error("ログイン状態が変わりました。");
  busy=true;draw();let kind;
  try{
   const l=await local(),{meta,part}=refs(),r=await sdk.runTransaction(db,tx=>readRemote(tx,meta,part));
   kind=cloudUpdateDecision(l.hash,r,pref.base);
   if(kind==="same"){complete({revision:r.revision,hash:r.hash},!!pref.enabled);alert("クラウドと端末は最新の状態です。");return}
   if(kind==="missing"||kind==="local-only"){
    pending=null;message(kind==="missing"?"クラウドデータがありません。":"クラウドに新しい変更はありません。端末側の変更は保持しています。");alert(status.textContent);return
   }
   pending={kind,remote:r,localHash:l.hash,local:l.value};root.open=true;
   message(kind==="conflict"?"端末とクラウドの両方に変更があります。設定で内容を確認してください。":"クラウドの更新を検出しました。");
  }finally{busy=false;draw()}
  if(kind==="conflict"){if(adapter.openSettings)adapter.openSettings();root.open=true;alert(status.textContent);return}
  if(kind==="initial"||kind==="pull")await resolvePending("pull",false);
 }
 async function readRemote(tx,meta,part){const snap=await tx.get(meta);if(!snap.exists())return null;const h=snap.data();if(h.schema!==1||typeof h.revision!=="string"||!Number.isInteger(h.parts)||h.parts<1||h.parts>40||!Number.isInteger(h.bytes)||h.bytes<0||h.bytes>LIMIT)throw Error("クラウド形式が不正です");
 const docs=await Promise.all(Array.from({length:h.parts},(_,i)=>tx.get(part(i))));const pieces=docs.map(x=>{if(!x.exists()||typeof x.data().text!=="string")throw Error("クラウドの一部が欠損しています");return x.data().text});const text=pieces.join("");if(bytes(text)!==h.bytes)throw Error("クラウドの容量情報が一致しません");const value=JSON.parse(text);adapter.validate(value);return {revision:h.revision,hash:await digest(value),value,pieces}}
 function put(tx,meta,part,local,remote){adapter.beforePush?.(local.value,remote?.value);const pieces=split(local.text);if(pieces.length>40)throw Error("分割数が上限を超えました");for(let i=0;i<pieces.length;i++)if(pieces[i]!==remote?.pieces[i])tx.set(part(i),{text:pieces[i]});for(let i=pieces.length;i<(remote?.pieces.length||0);i++)tx.delete(part(i));const revision=crypto.randomUUID();tx.set(meta,{schema:1,revision,parts:pieces.length,bytes:bytes(local.text),updatedAt:sdk.serverTimestamp()});return {revision,hash:local.hash}}
 function complete(b,enabled=true){remoteHint=b.revision;lastHintAttempt=b.revision;const at=new Date().toLocaleString("ja-JP");persist({...pref,enabled,base:b,lastSync:at});pending=null;message("同期済み · "+at+(enabled?"":"（自動同期停止中。両端末を確認後、再開してください）"))}
 async function saveSafety(localValue,remoteValue,direction){const record={at:new Date().toISOString(),device:pref.deviceName||"未設定",direction,local:localValue,remote:remoteValue};const history=await snapshotDB(scope+":history")||[];await snapshotDB(scope+":history",[record,...history].slice(0,3));await snapshotDB(scope,record);persist({...pref,lastBackup:new Date().toLocaleString("ja-JP")})}
 function summary(v){if(!v)return "なし";return (v.dailyGuide?"ガイド記録 "+Object.keys(v.dailyGuide.days).length+"日 / ":"")+Object.entries(v).filter(([,value])=>Array.isArray(value)).map(([key,value])=>key+":"+value.length+"件").slice(0,12).join(" / ")||"登録データあり"}
 async function forceSync(mode){
  if(busy||booting||!user)return;if(!navigator.onLine)throw Error("オンラインで実行してください");if(!adapter.safe()||(mode==="pull"&&!canPull()))throw Error("入力・学習・報告書を保存してから同期してください");if(auth.currentUser?.uid!==ownerUid)throw Error("ログイン状態が変わりました");
  busy=true;draw();try{const l=await local(),{meta,part}=refs();const r=await sdk.runTransaction(db,tx=>readRemote(tx,meta,part));if(mode==="pull"&&!r)throw Error("クラウドデータがありません");if(mode==="push"&&adapter.empty(l.value))throw Error("空データの送信は禁止されています");
   const label=mode==="push"?"この端末のデータでクラウドを上書き":"クラウドのデータでこの端末を上書き";if(!confirm(label+"しますか？\n端末（"+(pref.deviceName||"未設定")+"）："+summary(l.value)+"\nクラウド："+summary(r?.value)+"\n両方を復元用に保存します。"))return;
   persist({...pref,enabled:false});await saveSafety(l.value,r?.value??null,mode);if(!adapter.safe()||!same(adapter.read(),l.value))throw Error("端末データが変更されました。再度確認してください。");
   const result=await sdk.runTransaction(db,async tx=>{const current=await readRemote(tx,meta,part);if((current?.revision??null)!==(r?.revision??null)||(current?.hash??null)!==(r?.hash??null))throw Error("クラウドが変更されました。再度確認してください。");return mode==="push"?put(tx,meta,part,l,current):{revision:current.revision,hash:current.hash}});
   if(mode==="pull"){if(!canPull()||!same(adapter.read(),l.value))throw Error("端末が変更されました。取り込みを中止しました。");adapter.apply(structuredClone(r.value));const applied=await local();if(applied.hash!==result.hash){persist({...pref,enabled:false,base:result});pending=null;message("取り込み完了。互換変換後の内容を確認し、問題なければ再度同期してください。");return}}
   complete(result,false);
  }finally{busy=false;draw()}
 }
 async function restoreJSON(){const file=restoreInput.files?.[0];restoreInput.value="";if(!file||busy||booting)return;if(!adapter.safe())throw Error("入力・学習を終了してください");if(file.size>LIMIT*4)throw Error("ファイルが大きすぎます");busy=true;draw();try{const v=JSON.parse(await file.text());adapter.validate(v);if(bytes(JSON.stringify(v))>LIMIT)throw Error("復元データが上限を超えています");if(!confirm("JSONの内容で端末データを復元しますか？ 自動同期は停止します。"))return;const old=await local();await saveSafety(old.value,null,"restore");if(!adapter.safe()||!same(adapter.read(),old.value))throw Error("端末データが変更されました");persist({...pref,enabled:false});pending=null;adapter.apply(v);message("端末データを復元しました。確認後、同期方向を選択してください。")}finally{busy=false;draw()}}
 async function sync(manual=false){
 if(busy||booting||!user||!navigator.onLine||(!manual&&(!pref.enabled||pending||Date.now()<retryAfter||(Date.now()-lastRun<60000&&!(hasNewRemote()&&lastHintAttempt!==remoteHint)))))return;
 if(!adapter.safe()){if(manual)message("入力・学習を終了してから同期してください。");return}
 if(auth.currentUser?.uid!==ownerUid)throw Error("ログイン状態が変わりました");
 busy=true;lastRun=Date.now();lastHintAttempt=remoteHint;const e=epoch;draw();message("同期中…");
 try{
  const l=await local(),{meta,part}=refs(),base=pref.base;
  let r=await sdk.runTransaction(db,async tx=>{const header=await tx.get(meta);if(base&&header.exists()&&header.data().revision===base.revision&&l.hash===base.hash)return {kind:"done",base};const remote=await readRemote(tx,meta,part);const kind=syncDecision(l.hash,remote,base,manual);if(kind==="push"&&!adapter.empty(l.value)){if(!pref.enabled&&!manual)return {kind:"wait"};return {kind:"done",base:put(tx,meta,part,l,remote)}};return {kind,remote}});
  if(e!==epoch)return;
  if(r.kind==="first"){
   if(adapter.empty(l.value))return message("空の端末データは送信しません。先にiPhoneの登録データを準備してください。");
   if(!confirm("この端末の現在のデータを初回クラウドバックアップに登録しますか？ iPhone側のデータであることを確認してください。"))return message("初回同期を中止しました。");
   await saveSafety(l.value,null,"first");
   if(!adapter.safe()||!same(adapter.read(),l.value))return message("端末データが変わりました。もう一度同期してください。");
   const b=await sdk.runTransaction(db,async tx=>{const remote=await readRemote(tx,meta,part);if(remote)throw Error("別端末が先に同期しました。再度同期してください。");return put(tx,meta,part,l,null)});complete(b);return;
  }
  if(r.kind==="done"){complete(r.base);return}
  if(r.kind==="same"){complete({revision:r.remote.revision,hash:r.remote.hash});return}
  if(["initial","pull","conflict"].includes(r.kind)){
   pending={kind:r.kind,remote:r.remote,localHash:l.hash,local:l.value};
   if(r.kind==="pull"&&!manual&&canPull()&&adapter.autoPull()){busy=false;await resolvePending("pull",true);return}
   root.open=true;message(r.kind==="conflict"?"双方で変更を検出。両方を保持し停止。控えを保存してから採用するデータを確認してください。":r.kind==="initial"?"クラウドに既存データがあります。iPadでは取り込みを選択してください。":"別端末の更新があります。取り込みを選択してください。");return;
  }
  message(r.kind==="missing"?"以前のクラウド記録が見つかりません。上書きを停止しました。":r.kind==="push"?"空の端末データでの上書きを停止しました。":"初回同期を開始してください。");
 }finally{busy=false;draw()}
 }
 async function resolvePending(mode,automatic=false){
 if(!pending||busy||!user||!canPull())return;const p=pending;busy=true;draw();try{const l=await local();if(l.hash!==p.localHash){pending=null;return message("端末データが変わりました。再同期して確認してください。")}
 if(!automatic&&!confirm(mode==="pull"?"クラウドのデータを取り込みますか？ 現在の端末データは復元用の控えに保存します。":"端末側を採用しますか？ 現在のクラウドデータと端末データの両方を控えに保存します。"))return;
 if(mode==="push"&&(p.kind!=="conflict"||adapter.empty(l.value)))throw Error("このデータはクラウドに上書きできません。");
  await saveSafety(l.value,p.remote.value,mode);
  if(!adapter.safe()||!same(adapter.read(),l.value))throw Error("端末が変更されました。同期をやり直してください。");
  const {meta,part}=refs();const result=await sdk.runTransaction(db,async tx=>{const r=await readRemote(tx,meta,part);if(!r||r.revision!==p.remote.revision||r.hash!==p.remote.hash)throw Error("クラウドが変更されました。同期をやり直してください。");return mode==="push"?put(tx,meta,part,l,r):{revision:r.revision,hash:r.hash}});
  if(mode==="pull"){
   if(!canPull()||!same(adapter.read(),l.value))throw Error("端末が変更されました。取り込みを中止しました。");
   adapter.apply(structuredClone(p.remote.value));const applied=await local();if(applied.hash!==result.hash){persist({...pref,enabled:false,base:result});pending=null;return message("取り込み完了。互換変換後の内容を確認し、問題なければ再度同期を開始してください。")}
  }
  complete(result,!!pref.enabled);
 }catch(e){pending=null;throw e}finally{busy=false;draw()}
 }
 function tick(){if(document.visibilityState!=="visible")return;if(pending?.kind==="pull"&&pref.enabled&&!busy&&canPull()&&adapter.autoPull()){resolvePending("pull",true).catch(fail);return}sync(false).catch(fail)}
 function changed(){clearTimeout(timer);timer=setTimeout(tick,1500)}
 window.addEventListener("online",tick);window.addEventListener("focus",tick);document.addEventListener("visibilitychange",tick);window.addEventListener("personal-os-saved",changed);if(scope==="study")window.addEventListener("personal-guide-saved",changed);setInterval(tick,120000);
 if(pref.enabled||pref.base){booting=true;init().then(()=>{if(auth.currentUser?.uid===ownerUid){user=auth.currentUser;epoch++;watchRemote();message(pref.enabled?"接続済み：自動同期有効":"接続済み：自動同期停止中。同期方向を選択してください。")}else message("再ログインしてください")}).catch(fail).finally(()=>{booting=false;draw();tick()})}
}
