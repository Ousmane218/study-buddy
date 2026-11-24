# Lab 13 — Study Buddy

## Questions (reference answers)

1. The subject comes from notification data or a route parameter. It is external input and may not be a valid subject, so its type and membership must be checked.
2. Permission is requested when scheduling because the user has just chosen a feature that needs it. Asking on startup is unnecessary and lacks context.
3. Without a foreground handler, a local notification is not shown as a banner while the app is open by default. The handler sets the presentation policy.
4. The operating system owns scheduled reminders. Reading its list avoids stale records after delivery, cancellation or restarting the app.
5. A daily reminder stays pending because it repeats. A one-time reminder is removed after delivery.
6. Without reading the last notification response at launch, the app opens its default screen; a live response listener may miss the tap that occurred before it was registered.
7. Snooze follows a delivered reminder, so permission was previously granted. Permission can still be revoked, so scheduling errors are handled.

## Verification

The web preview supports selecting subjects and time options, but does not implement local notifications. Run the original Step 10 assessment on a phone or Android emulator. No device results are claimed here.
