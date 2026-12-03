const {execFileSync} = require('node:child_process');
const path = require('node:path');
const version = require('metro/package.json').version;
if (version !== '0.80.12') {
  throw new Error(`Review the development-only image-size compatibility patch for Metro ${version} before building.`);
}
execFileSync(process.execPath, [require.resolve('patch-package'), '--patch-dir', 'dev-patches', '--error-on-fail'], {
  cwd:path.resolve(__dirname, '..'), stdio:'inherit',
});
