// Executes the actual SDK source through a real native module in the Simulator.
// Bundled offline; no Metro server, real tenant, match request or payment.
import React from 'react';
import {AppRegistry, Text, TurboModuleRegistry} from 'react-native';

AppRegistry.registerComponent('BridgeeSdkCompile', () => () => React.createElement(Text, null, 'SDK runtime validation'));
const reporter = TurboModuleRegistry.getEnforcing('BridgeeRuntimeReporter');
const architecture = {
  bridgeless: global.RN$Bridgeless === true,
  fabric: global.nativeFabricUIManager != null,
  turboProxy: global.__turboModuleProxy != null,
  hermes: global.HermesInternal != null,
};
const checks = [];
const observations = {};
let stage = 'architecture';
const check = (condition) => { if (!condition) throw Error('runtime_contract_failed'); checks.push(stage); };
const empty = r => ['utm_source','utm_medium','utm_campaign'].every(key => r[key] === '');
async function execute() {
  const expected = await reporter.expectedArchitecture();
  check(architecture.bridgeless === expected && architecture.fabric === expected && architecture.hermes);
  stage = 'module_discovery';
  const {BridgeeSDK} = require('../../src/BridgeeSDK');
  const {MatchBundle} = require('../../src/MatchBundle');
  const native = TurboModuleRegistry.getEnforcing('BridgeeSdk');
  check(typeof native.firstOpenWithConsent === 'function');

  stage = 'native_configuration_receipt';
  const context = await native.configure('synthetic-runtime', 'synthetic-not-a-credential', true);
  check(typeof context === 'string' && /^[a-f0-9-]{36}$/.test(context));
  stage = 'sdk_configure';
  const events = [], properties = [];
  await BridgeeSDK.configure({tenantId:'synthetic-runtime',tenantKey:'synthetic-not-a-credential',dryRun:true,
    provider:{logEvent:(...v)=>events.push(v),setUserProperty:(...v)=>properties.push(v)}});
  check(true);
  stage = 'sdk_native_dry_run';
  const dry = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(),{consentGranted:true,preserveNativeGoogleAttribution:false});
  check(dry.match_state === 'dry_run' && empty(dry));
  stage = 'native_consent_denied';
  let denied = false;
  try { await native.firstOpenWithConsent({},false,false); } catch (error) { denied = String(error?.message).includes('attribution_consent_required'); }
  check(denied);
  stage = 'native_google_preserved';
  const google = await native.firstOpenWithConsent({},true,true);
  check(google.match_state === 'native_google_preserved' && empty(google));
  stage = 'ios_no_install_referrer';
  const referrer = await native.getDeferredLink();
  observations.iosReferrerKind = referrer === null ? 'null' : typeof referrer;
  check(referrer === null);
  stage = 'no_fabricated_analytics';
  check(events.length === 0 && properties.length === 0);
  await reporter.report({status:'passed',checks,architecture,observations});
}
execute().catch(async () => {
  // Report fixed stage names only, never raw native errors, keys or campaign data.
  await reporter.report({status:'failed',failedStage:stage,checks,architecture,observations});
});
