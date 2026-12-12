# Masrofi Admin Mobile

Standalone Expo/React Native/TypeScript administration app for Masrofi. The app uses the shared Masrofi API over HTTPS through the public `sharedApiBaseUrl` runtime setting. It deliberately does not use the API server provisioned for this standalone Mobile project, and it contains no API keys, manager passwords, or other protected values.

For a different deployment of the shared API, set `EXPO_PUBLIC_SHARED_API_BASE_URL` at build/runtime configuration time. The existing fallback is the currently verified shared API origin from the Masrofi project; replace that public URL when the shared backend receives a durable production domain.

## Local checks

- `pnpm check`
- `pnpm db:push` is not used by the admin screen's API connection; the fixed Manus Mobile backend remains intact for project infrastructure.
- Dashboard actions: **Publish** for the independent app and **Build → Android APK/AAB** for native release artifacts.
