const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('Metro reads PNG dimensions with the fixed image-size API', () => {
  const {getAssetSize} = require('metro/src/Assets');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9YQAAAAASUVORK5CYII=', 'base64');
  assert.deepEqual(getAssetSize('png', png, 'synthetic.png'), {width:1, height:1});
  assert.throws(() => getAssetSize('png', Buffer.alloc(0), 'empty.png'), /empty/);
});

test('Expo plist round-trip preserves text, booleans and arrays with the fixed XML parser', () => {
  const plist = require('@expo/plist').default;
  const input = {CFBundleDisplayName:'Bridgee <test> & "fixture"', enabled:true, values:['one', 'dois']};
  assert.deepEqual(plist.parse(plist.build(input)), input);
});

test('React Native CLI discovers the Android activity with the fixed XML parser', () => {
  const {default:getMainActivity} = require('@react-native-community/cli-platform-android/build/config/getMainActivity');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bridgee-manifest-'));
  try {
    const filename = path.join(directory, 'AndroidManifest.xml');
    fs.writeFileSync(filename, '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application><activity android:name=".MainActivity"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>');
    assert.equal(getMainActivity(filename), '.MainActivity');
  } finally { fs.rmSync(directory, {recursive:true, force:true}); }
});

test('Xcode project generation preserves the uppercase 24-character identifier contract', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bridgee-pbx-'));
  try {
    const filename = path.join(directory, 'project.pbxproj');
    fs.writeFileSync(filename, '// !$*UTF8*$!\n{ archiveVersion = 1; classes = {}; objectVersion = 46; objects = {}; rootObject = 000000000000000000000001; }\n');
    const project = require('xcode').project(filename).parseSync();
    const ids = Array.from({length:20}, () => project.generateUuid());
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.match(id, /^[A-F0-9]{24}$/);
    assert.match(project.writeSync(), /archiveVersion/);
  } finally { fs.rmSync(directory, {recursive:true, force:true}); }
});
