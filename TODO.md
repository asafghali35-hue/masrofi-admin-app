# Masrofi Admin Mobile — delivery outcomes

- [x] Create a standalone Manus Mobile project with its own project identity, Publish control, Expo/Metro runtime, and independent Android package identity.
- [x] Import the supplied `masrofi-admin` source as the root administration screen without copying the source `app.json` over Manus-managed native identity.
- [x] Keep authentication and admin actions connected to the shared Masrofi API through a public runtime URL configuration; never fall back to the new project's own API.
- [x] Preserve the supplied admin flows: manager sign-in, activation requests, password-recovery requests, device-approval requests, copy/share codes, activation duration, approve, reject, and refresh actions.
- [x] Keep protected values out of source, configuration metadata, and logs; credentials are entered only by the manager at runtime and are sent to the shared API over HTTPS.
- [ ] Android APK/AAB release artifact: ready for the project Dashboard Build action after the accepted checkpoint; this sandbox does not run native release builds.
