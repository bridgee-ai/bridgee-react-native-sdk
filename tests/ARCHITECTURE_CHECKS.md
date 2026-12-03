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
* `native-ios` builds an actual Simulator app twice, with
  `RCT_NEW_ARCH_ENABLED=0` and `1`. The latter also enables Fabric. Pods and the
  build receive the same architecture value. Both compile the actual native SDK.

The bridge currently uses legacy ReactPackage/RCTEventEmitter registration.
These builds are checks of the respective consumer build configurations;
they do not turn it into a native TurboModule or prove runtime interoperability.
Device/simulator execution, new-architecture module discovery and event delivery,
registry-backed installs, newer React Native versions and signed store flows
remain release gates. Broad peerDependencies are not a compatibility certificate.
