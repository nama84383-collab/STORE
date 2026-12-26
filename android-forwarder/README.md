# NETSTORE Notification Forwarder (Android)
Native Kotlin starter: NotificationListenerService, app allowlist, keyword filter, live local log, basic Rupiah parsing, configurable HTTPS webhook, WorkManager retry, event ID and GitHub Actions APK build.

## Build
Requires JDK 17, Android SDK 35 and Gradle 8.9:
```bash
gradle assembleDebug
```
APK: `app/build/outputs/apk/debug/app-debug.apk`.
Or run **Actions → Build NETSTORE Forwarder APK** and download artifact `netstore-forwarder-debug-apk`.

## Setup
1. Install APK; set HTTPS webhook URL and secret token.
2. Set package allowlist (comma-separated package IDs; empty means all apps).
3. Set keywords, e.g. `berhasil,diterima,pembayaran`.
4. Save, then grant Notification Access in Android settings.
5. If needed, exempt app from battery optimization / enable vendor autostart manually.

Android can reconnect an enabled NotificationListenerService, but OEM power controls can delay or stop background work.

## Webhook
POST fields: `nominal`, `message`, `package`, `title`, `event_id`, `ts`.
Headers: `X-PayListen-Token` and `X-Idempotency-Key`.

## Limitations
Amount parsing is heuristic and must be tested against each payment app. This app forwards notification signals only; never credit a wallet or mark an invoice paid without official payment-provider/bank verification. Notification text can contain private financial data; monitor only apps you are authorized to monitor and protect the token.