const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const result={utm_source:'source',utm_medium:'cpc',utm_campaign:'campaign',match_state:'resolved'};
function harness({failListener=false}={}){
 const listeners=new Map(),legacy=[],policies=[],events=[],properties=[];let generation=0;
 const native={configure:async()=>`context-${++generation}`,firstOpen:async payload=>{legacy.push(payload);return result;},firstOpenWithConsent:async(...args)=>{policies.push(args);return result;}};
 let addCount=0;
 class Emitter {addListener(name,fn){if(failListener&&++addCount===2){failListener=false;throw new Error('listener_setup_failed');}listeners.set(name,fn);return {remove(){listeners.delete(name);}};}}
 const exports={};const source=process.env.BRIDGEE_PACKAGED_SDK ? fs.readFileSync(require('node:path').join(process.env.BRIDGEE_PACKAGED_SDK,'lib/commonjs/BridgeeSDK.js'),'utf8') : ts.transpileModule(fs.readFileSync('src/BridgeeSDK.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText;
 vm.runInNewContext(source,{exports,URL,AbortController,setTimeout,clearTimeout,require(name){assert.equal(name,'react-native');return {NativeModules:{BridgeeSdk:native},NativeEventEmitter:Emitter,Platform:{select:()=>'',OS:'android'}};}});
 const sdk=exports.BridgeeSDK,bundle={toJSON:()=>({opaque:'Ação+%&',gclid:'Mixed+%26'})};
 const provider={logEvent:(...args)=>events.push(args),setUserProperty:(...args)=>properties.push(args)};
 const options=(tenant='tenant-a',value=provider)=>({tenantId:tenant,tenantKey:'synthetic-key',provider:value});
 return {sdk,native,bundle,provider,options,listeners,legacy,policies,events,properties};
}
test('explicit policy reaches the new native RPC without legacy fallback and preserves resolution state',async()=>{
 const h=harness();await h.sdk.configure(h.options());
 assert.equal(await h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:false}),result);
 assert.equal(h.legacy.length,0);assert.equal(h.policies.length,1);assert.deepEqual(JSON.parse(JSON.stringify(h.policies[0])),[h.bundle.toJSON(),true,false]);
 h.native.firstOpenWithConsent=async()=>({...result,utm_source:'',utm_medium:'',utm_campaign:'',match_state:'unmatched'});
 assert.equal((await h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:false})).match_state,'unmatched');
});
test('denial and native Google preservation do not call native attribution',async()=>{
 const h=harness();await h.sdk.configure(h.options());
 for(const consentGranted of [false,undefined,'true'])await assert.rejects(h.sdk.firstOpenWithConsent(h.bundle,{consentGranted,preserveNativeGoogleAttribution:false}),/attribution_consent_required/);
 await assert.rejects(h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true}),/native_google_policy_required/);
 const preserved=await h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:true});
 assert.equal(preserved.match_state,'native_google_preserved');assert.equal(h.policies.length,0);assert.equal(h.legacy.length,0);
});
test('an old binary fails with an upgrade error instead of using the unconsented method',async()=>{
 const h=harness();h.native.configure=async()=>undefined;
 await assert.rejects(h.sdk.configure(h.options()),/native_sdk_upgrade_required/);assert.equal(h.listeners.size,0);
 h.native.configure=async()=>'context-modern';await h.sdk.configure(h.options());delete h.native.firstOpenWithConsent;
 await assert.rejects(h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:false}),/native_sdk_upgrade_required/);
 assert.equal(h.legacy.length,0);
});
test('unknown native resolution states are rejected rather than marked complete',async()=>{
 const h=harness();await h.sdk.configure(h.options());h.native.firstOpenWithConsent=async()=>({...result,match_state:'invented'});
 await assert.rejects(h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:false}),/native_sdk_upgrade_required/);
});
test('in-flight results and analytics cannot cross a reconfiguration boundary',async()=>{
 const h=harness();await h.sdk.configure(h.options());let finish;
 h.native.firstOpenWithConsent=()=>new Promise(resolve=>{finish=resolve;});
 const pending=h.sdk.firstOpenWithConsent(h.bundle,{consentGranted:true,preserveNativeGoogleAttribution:false});
 const rejected=assert.rejects(pending,/configuration_superseded/);
 const nextEvents=[],nextProperties=[];
 await h.sdk.configure(h.options('tenant-b',{logEvent:(...args)=>nextEvents.push(args),setUserProperty:(...args)=>nextProperties.push(args)}));
 const log=h.listeners.get('BridgeeAnalytics.logEvent'),property=h.listeners.get('BridgeeAnalytics.setUserProperty');
 log({configuration_id:'context-1',name:'campaign_details',params:{campaign:'old'}});
 property({configuration_id:'context-1',name:'install_campaign',value:'old'});
 log({name:'campaign_details',params:{campaign:'missing-context'}});
 assert.equal(nextEvents.length,0);assert.equal(nextProperties.length,0);
 log({configuration_id:'context-2',name:'campaign_details',params:{campaign:'current'}});
 property({configuration_id:'context-2',name:'install_campaign',value:'current'});
 finish(result);await rejected;assert.equal(nextEvents.length,1);assert.equal(nextProperties.length,1);assert.equal(h.events.length,0);
});
test('a slow older configure cannot tear down a newer successful configuration',async()=>{
 const h=harness();let finish;h.native.configure=()=>new Promise(resolve=>{finish=resolve;});
 const older=h.sdk.configure(h.options());const rejected=assert.rejects(older,/configuration_superseded/);
 h.native.configure=async()=>'new-context';await h.sdk.configure(h.options('tenant-b'));
 finish('old-context');await rejected;assert.equal(h.listeners.size,2);
 assert.equal(await h.sdk.firstOpen(h.bundle),result);
});

test('partial listener setup failure leaves no subscription before a successful retry',async()=>{
 const h=harness({failListener:true});await assert.rejects(h.sdk.configure(h.options()),/listener_setup_failed/);
 assert.equal(h.listeners.size,0);await assert.rejects(h.sdk.firstOpen(h.bundle),/before configure/);
 await h.sdk.configure(h.options());assert.equal(h.listeners.size,2);assert.equal(await h.sdk.firstOpen(h.bundle),result);
});
