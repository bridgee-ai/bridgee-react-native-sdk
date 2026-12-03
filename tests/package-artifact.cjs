const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {spawnSync}=require('node:child_process');

test('actual npm tarball contains runtime and excludes native build/cache canaries',()=>{
 const root=path.resolve(__dirname,'..'),destination=fs.mkdtempSync(path.join(os.tmpdir(),'bridgee-pack-'));
 const owned=['android/build','android/.gradle','ios/build','ios/Pods'].map(base=>path.join(root,base,'bridgee-owned-canary-'+randomUUID()));
 try {
  for(const directory of owned){fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'private-fixture.txt'),'synthetic fixture must not ship');}
  const args=['pack','--ignore-scripts','--json','--pack-destination',destination];
  const run=process.env.npm_execpath?spawnSync(process.execPath,[process.env.npm_execpath,...args],{cwd:root,encoding:'utf8'}):spawnSync('npm',args,{cwd:root,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  // npm 10 can print prepare output before the final --json payload even with
  // --ignore-scripts. Preserve the lifecycle result and parse its trailing metadata.
  const starts=[0,...Array.from(run.stdout.matchAll(/\n(?=[\[{])/g),match=>match.index+1)];let metadata;
  for(const start of starts.reverse()){
   try {const response=JSON.parse(run.stdout.slice(start));const value=Array.isArray(response)?response[0]:response['@bridgee-ai/react-native-sdk'];if(value?.name==='@bridgee-ai/react-native-sdk'){metadata=value;break;}}catch{}
  }
  assert.ok(metadata);const names=metadata.files.map(file=>file.path);
  for(const required of ['lib/commonjs/index.js','lib/module/index.js','lib/typescript/index.d.ts','plugin/build/index.js','docs/NATIVE_INSTALL_POLICY.md','react-native.config.js'])assert.ok(names.includes(required),required);
  for(const name of names){
   assert.ok(!/^(?:android\/(?:build|\.gradle)\/|ios\/(?:build|Pods)\/|native-sdks\/|native-maven\/|tests\/|scripts\/|patches\/)/.test(name),name);
   assert.ok(!name.includes('bridgee-owned-canary-'),name);assert.notEqual(name,'android/local.properties');
  }
  assert.equal(require('../package.json').private,true,'Unpublished native dependencies must keep the candidate private');
  assert.equal(path.basename(metadata.filename),metadata.filename);
  const extract=path.join(destination,'extracted');fs.mkdirSync(extract);
  const unpack=spawnSync('tar',['-xzf',path.join(destination,metadata.filename),'-C',extract],{encoding:'utf8'});assert.equal(unpack.status,0,unpack.stderr);
  const runtime=spawnSync(process.execPath,['--test',path.join(__dirname,'first-open-contract.cjs'),path.join(__dirname,'native-policy.cjs')],{
    cwd:root,encoding:'utf8',env:{...process.env,BRIDGEE_PACKAGED_SDK:path.join(extract,'package')},
  });
  assert.equal(runtime.status,0,runtime.stdout+'\n'+runtime.stderr);
 } finally {
  for(const directory of owned)fs.rmSync(directory,{recursive:true,force:true});
  fs.rmSync(destination,{recursive:true,force:true});
 }
});
