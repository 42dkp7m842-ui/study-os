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
