// Executes the actual SDK source through a real native module in the Simulator.
// Bundled offline; native HTTP is intercepted by app-fixture URLProtocol.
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
  stage = 'dry_run_no_io';
  const before = await reporter.campaignTransportState();
  observations.dryRunIdentityStoreUntouched = !before.identityStoreExists;
  check(before.requestCount === 0 && !before.identityStoreExists);
  const policy = {consentGranted:true,preserveNativeGoogleAttribution:false};
  const options = {tenantId:'synthetic-runtime',tenantKey:'synthetic-not-a-credential',dryRun:false,
    provider:{logEvent:(...v)=>events.push(v),setUserProperty:(...v)=>properties.push(v)}};
  await BridgeeSDK.configure(options);
  stage = 'unmatched_no_analytics';
  const unmatched = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(),policy);
  check(unmatched.match_state === 'unmatched' && empty(unmatched) && events.length === 0 && properties.length === 0);
  stage = 'positive_campaign_bridge';
  const matched = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(),policy);
  const expectedUTMs = {utm_source:'fixture-source',utm_medium:'fixture-medium',utm_campaign:'fixture-campaign'};
  const deadline = Date.now() + 4000;
  while ((events.length < 2 || properties.length < 3) && Date.now() < deadline) await new Promise(r=>setTimeout(r,20));
  check(matched.match_state === 'resolved' && Object.entries(expectedUTMs).every(([k,v])=>matched[k] === v) &&
    events.map(e=>e[0]).sort().join(',') === 'campaign_details,synthetic_runtime_campaign_details' &&
    events.every(e=>Object.entries(expectedUTMs).every(([k,v])=>e[1][k] === v)) &&
    JSON.stringify([...properties].sort()) === JSON.stringify([['install_source','fixture-source'],['install_medium','fixture-medium'],['install_campaign','fixture-campaign']].sort()));
  stage = 'repeat_campaign_deduplicated';
  const again = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(),policy);
  await new Promise(r=>setTimeout(r,150));
  check(again.match_state === 'resolved' && events.length === 2 && properties.length === 3);
  stage = 'reconfigure_claim_preserved';
  const secondEvents = [], secondProperties = [];
  await BridgeeSDK.configure({...options,provider:{logEvent:(...v)=>secondEvents.push(v),setUserProperty:(...v)=>secondProperties.push(v)}});
  const reconfigured = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(),policy);
  await new Promise(r=>setTimeout(r,150));
  check(reconfigured.match_state === 'resolved' && secondEvents.length === 0 && secondProperties.length === 0 && events.length === 2);
  stage = 'native_http_identity_contract';
  const transport = await reporter.campaignTransportState();
  observations.transport = transport;
  check(transport.requestCount === 4 && transport.requestsValid && transport.stableUUIDv4 && transport.identityStoreExists);
  await reporter.report({status:'passed',checks,architecture,observations});
}
execute().catch(async () => {
  // Report fixed stage names only, never raw native errors, keys or campaign data.
  await reporter.report({status:'failed',failedStage:stage,checks,architecture,observations});
});
