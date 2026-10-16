import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ownRequire=createRequire(import.meta.url);
const builderRequire=createRequire(ownRequire.resolve('electron-builder'));
const libRequire=createRequire(builderRequire.resolve('app-builder-lib'));
const {getCurrentFuseWire,FuseV1Options}=libRequire('@electron/fuses');
export async function verifyFuses(executable){
  const wire=await getCurrentFuseWire(executable);
  // Fuse wire encodes disabled/enabled as ASCII '0'/'1'; FuseState is not a
  // public export in the pinned @electron/fuses version used by builder.
  for(const name of ['RunAsNode','EnableNodeOptionsEnvironmentVariable','EnableNodeCliInspectArguments'])assert.equal(wire[FuseV1Options[name]],48,`${name} must be disabled`);
  for(const name of ['EnableEmbeddedAsarIntegrityValidation','OnlyLoadAppFromAsar'])assert.equal(wire[FuseV1Options[name]],49,`${name} must be enabled`);
  assert.equal(wire[FuseV1Options.GrantFileProtocolExtraPrivileges],48,'GrantFileProtocolExtraPrivileges must be disabled');
  return {version:wire.version,runAsNode:false,nodeOptions:false,inspect:false,asarIntegrity:true,onlyAsar:true,fileProtocolPrivileges:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await verifyFuses(resolve(process.argv[2]))));
