# Development dependency security

For a source checkout, run `npm ci --ignore-scripts`, then
`npm run patch:dev-tools` before tests or native fixture preparation. CI performs
these steps explicitly and runs `npm audit --audit-level=low`. There is no
automatic install hook for SDK consumers.

The lockfile update retains React Native 0.74 and Expo config-plugins 8 for the
existing compatibility fixtures. Scoped overrides replace vulnerable transitive
tools without changing native SDK version pins or the runtime bridge:

| Parent | Replacement | Compatibility evidence |
| --- | --- | --- |
| @expo/plist | @xmldom/xmldom 0.8.15 | plist round-trip with special characters, arrays and booleans |
| xcode | uuid 11.1.1 | real project parse/write and identifier generation |
| React Native Android/Apple CLI | fast-xml-parser 5.12.1 | actual CLI manifest parsing and native compile fixtures |
| Metro 0.80.12 | image-size 2.0.3 | actual Metro PNG asset dimension reader |

Metro 0.80.12 expects image-size's old callable CommonJS export. Version 2 uses
the named `imageSize` export, so overriding the dependency alone breaks asset
handling. `dev-patches/metro+0.80.12.patch` changes that single import. The
explicit patch command requires exactly that Metro version and fails on patch
errors. Revisit this patch when upgrading the React Native development baseline;
do not remove it while retaining the v2 override. The regression failed with the
unpatched import and passed after adaptation.

These tools, the adaptation and its script are excluded from the SDK package's
explicit files list. Only source-checkout development uses them. Check the actual
npm pack contents when changing packaging or release scripts. The obsolete native
pin patch was removed from this private policy candidate. The scoped Metro patch
remains development-only and is applied by npm run patch:dev-tools.

On 2026-12-03, the complete lockfile matched zero OSV advisories after these
changes; npm audit also returned zero. The initial scan matched 20 package/version
combinations, all development entries. Advisory databases change, so rerun both
checks before publishing. A clean advisory scan does not prove absence of code
vulnerabilities or validate a customer app/device attribution journey.
