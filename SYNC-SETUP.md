# Study OS / CAREER OS — private device sync

Both apps keep their existing localStorage keys. Sync is opt-in and each app has a separate Firestore document under `users/{uid}/learningApps/{study|career}`.

## Activation

1. Back up the existing iPhone data in each app as native JSON before switching devices.
2. In the existing Firebase project, preserve the current owner-only Firestore rules and extend only the `appAllowed` list with `study` and `career`. Publish the rules in Firebase Console; repository changes alone do not deploy rules. Keep the project on Spark (no billing upgrade).
3. In each iPhone app's settings, open device sync, sign in with the existing permitted account, start sync, and confirm the initial upload. Confirm both apps report successful sync before using the iPad.
4. On iPad open each app in Safari or its installed home-screen PWA, sign in within that app and choose to import the existing cloud data. Never initialize a blank iPad as the source before the iPhone upload.

## Safety

Initial conflicts and concurrent edits are not silently merged. Download native JSON backups of both sides before choosing a version. The most recent pre-change snapshot is retained in IndexedDB. Study OS's running timer, focus draft and local backup date are device-local; completed study logs are synced. CAREER OS's unsaved editor drafts stay local. Background sync runs only while the app is open and online; it is not an iOS background service. The transfer limit is 3 MiB per app; free project quotas are shared with the existing apps. No new paid services are required. Do not reset local data or remove the original installed app until actual iPhone/iPad synchronization is verified.

Live Firebase permissions and physical-device behavior require verification after activation.

## Study OS v85 and DAILY GUIDE 2.1

The Study OS sync snapshot may include a validated `dailyGuide` object with goals, dates, manual results, notes and reviews. It uses the existing owner-only Study OS documents and sync settings. No new database or access rule is needed. Open Study OS online on each device to send or receive changes. From the guide, open settings and select 週間アプリで同期を確認. A guide open on its own saves locally. Keep using the same browser or installed Study OS app to open the guide.

A guide-free legacy snapshot leaves local guide records intact. The adapter blocks replacing a cloud guide with an empty local copy. Conflicts and explicit version choices apply to both apps together. Export each copy before selecting a side. Sync JSON contains the shared data. The native Study OS backup remains separate. The guide's own JSON also keeps added links. User-added links, timers, the temporary timetable cache and the separate RHYTHM database stay on the device.
