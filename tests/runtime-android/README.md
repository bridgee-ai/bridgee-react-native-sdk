# React Native Android runtime fixture

This internal app executes the actual public TypeScript SDK entry, Android
bridge, pinned native SDK 3, native serializer/parser and SQLite identity store.
Hermes runs with the legacy and New Architecture RN 0.74.0 hosts. Bridgee uses
legacy module registration/interoperability; this is not a claim of a new
TurboModule implementation.

The fixture intercepts all native HTTP(S) inside its own process. Requests must
match the exact synthetic tenant, consent, POST, HTTPS URL and stable UUIDv4.
The first match returns 404, then a synthetic positive campaign. Nothing is
forwarded to the network. Product SDK sources have no test hooks added.

The JS driver checks fifteen ordered contracts: architecture, module discovery,
configuration receipt, configure, dry run, denied consent, native Google
preservation, bounded empty referrer outside a store install, no fabricated
analytics, no dry-run identity/network I/O, unmatched, positive campaign,
repeat/reconfigure deduplication, and native request scope/stable identity.
Reports are atomic and private; the runner requires exact checks, architecture,
APK hash and source SHA. A missing report or timeout fails. It creates/stops its
own AVD without selecting or wiping existing emulators/devices.

Native 3.0.0 is staged in an isolated Maven directory because it is unpublished.
This does not prove registry installation, Play Store referrer, real matching,
Firebase/GA4, signed app links, deferred store journey, reinstall/restore or RN
process restart. Native-only process restart evidence is separate.

See `.github/workflows/android-runtime.yml` for build/run commands.
