# Architecture compile fixtures

These fixtures use React Native 0.74.0 from the development lockfile and exact
unpublished native SDK 3 source commits staged in CI. They do not use registry
replacements in customer builds. package.json remains private:true.

* `native-android` retains the legacy Gradle 7.6.4 bridge build.
* `newarch-android` uses the RN 0.74 template's Gradle 8.6/RN Gradle plugin and an
  app configuration to provide codegen paths. `newArchEnabled=true` generates and
  compiles the actual TS schema alongside the Android library against SDK 3.
  The command builds the library; it does not assemble or start an app, run JSI,
  compile generated JNI into an app, or prove module registration at runtime.
* `native-ios` builds and starts an actual Simulator app twice, with
  `RCT_NEW_ARCH_ENABLED=0` and `1`, using Hermes and an offline Metro bundle of
  the actual SDK source. The latter also enables Fabric and Bridgeless mode.
  Project preparation, Pods and the build receive the same architecture value.
  Both compile the actual native SDK. An app-fixture reporter records the JS
  RPC checks, and the runner validates their order and architecture/engine flags.
  It creates its own Simulator and deletes only that owned device on completion.

The bridge currently uses legacy ReactPackage/RCTEventEmitter registration.
This does not turn it into a native TurboModule. The iOS runtime fixture checks
discovery, configuration and consent/dry-run RPCs, Google preservation, the iOS
referrer null result and absence of fabricated analytics or identity-store files.
It uses a synthetic tenant and makes no real attribution/payment request. It
does not prove matching, campaign-event delivery, registry-backed installation,
physical-device/store DDL/UL or compatibility with newer React Native versions.
Android still has compile-only evidence. Broad peerDependencies are not a
compatibility certificate. CI artifacts contain the runtime result and cleanup
receipt; require successful execution before claiming those checks passed.
