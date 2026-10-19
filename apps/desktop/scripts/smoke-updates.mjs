import {createHash,randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceIdentity} from './package-provenance.mjs';

// Read-only planning preflight. Only Git read commands create child processes;
// it never starts Electron, a server or an installer.
// Runtime/NSIS acceptance remains a separate, explicitly authorized root task.
if(process.argv.slice(2).some(value=>value!=='--preflight'))throw Error('Only --preflight is supported; no execution mode exists');
const desktop=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=resolve(desktop,'../..');
const sourceHead=sourceIdentity(root),require=createRequire(join(desktop,'package.json'));
const sdk=require('electron-updater/package.json');if(sdk.version!=='6.8.10')throw Error('Unexpected updater SDK');
const config=await readFile(join(desktop,'update-config.json'));
if(config.toString('utf8').trim()!=='{"enabled":false}')throw Error('This preflight expects the disabled production candidate');
const token=randomBytes(16).toString('hex'),fixtureRoot=join(tmpdir(),`JDLens-ut-${token.slice(0,8)}`);
const proposed={token,fixtureRoot,evidenceRoot:join(tmpdir(),`JDLens-ue-${token.slice(0,8)}`),
  appId:`io.jdlens.desktop.update-test.${token}`,productName:`JDLens Update Harness ${token}`,
  partition:`persist:jdlens-update-test-${token}`,cacheDirName:`JDLens-update-test-${token}-cache`,
  installationRoot:join(fixtureRoot,'安装 根'),installationLeaf:join(fixtureRoot,'安装 根','JDLens'),
  oldVersion:'2.0.0-update-test.1',newVersion:'2.0.0-update-test.2',channel:'update-test'};
console.log(JSON.stringify({format:'jdlens-update-preflight/v1',gate:'read-only-preflight',sourceHead,sourceClean:true,
  productVersion:JSON.parse(await readFile(join(root,'package.json'),'utf8')).version,sdk:sdk.version,
  updateConfigSha256:createHash('sha256').update(config).digest('hex'),proposed,
  reviewRequired:'UPDATES-INSTALL-HARNESS.md: test-only identity patch and builder GUID binding require root review before constructing or executing anything',
  notRun:['Electron/BrowserWindow/utility','real business drafts or tasks','TLS server or real feed','fresh package and CLI real artifact binding','NSIS install/upgrade/uninstall','profile or Key retention','Computer Use','cloud/upload/release'],
  createdDirectories:0,spawnedApplications:0,networkRequests:0},null,2));
