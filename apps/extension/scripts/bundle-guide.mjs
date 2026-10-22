import { createRequire } from 'node:module';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
const repo = resolve(import.meta.dirname, '../../..');
const { zipSync } = createRequire(resolve(repo, 'apps/web/package.json'))('fflate');
const files = {};
async function add(folder, prefix) {
  for (const item of await readdir(folder, { withFileTypes: true })) {
    if (item.isSymbolicLink()) throw Error('Guide bundle rejects symbolic links');
    const path = join(folder, item.name), name = `${prefix}${item.name}`;
    if (item.isDirectory()) await add(path, `${name}/`);
    else if (item.isFile()) files[name] = new Uint8Array(await readFile(path));
  }
}
await add(resolve(repo, 'apps/web/public/guide'), '');
for (const browser of ['chrome', 'edge']) {
  const folder = resolve(repo, `apps/extension/.output/${browser}-mv3`);
  const manifest = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'));
  if (manifest.manifest_version !== 3 || manifest.name !== 'JDLens') throw Error('Build both audited extension packages first');
  await add(folder, `extensions/${browser}/`);
}
const images = Object.keys(files).filter(name => name.startsWith('images/'));
if (images.length < 12) throw Error('Complete the real synthetic guide screenshots first');
files['先读我.txt'] = new TextEncoder().encode('JDLens 扩展与离线入门\r\n\r\n请完整解压此ZIP，然后双击 index.html 阅读操作指南。Chrome 加载 extensions/chrome 文件夹；Edge 加载 extensions/edge 文件夹。请长期保留解压目录，加载后不要移动或删除。\r\n\r\n扩展用于配套支持桌面配对的新版 JDLens。当前未上架商店。不得把此ZIP当成桌面 Setup 安装包。\r\n');
const bytes = zipSync(files, { level: 6 }), output = resolve(repo, 'temp/desktop-extension-delivery'); await mkdir(output, { recursive: true });
const path = join(output, 'JDLens-扩展与入门.zip'); await writeFile(path, bytes);
const receipt = { path: relative(repo, path), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), files: Object.keys(files).length, images: images.length };
await writeFile(join(output, 'bundle-receipt.json'), JSON.stringify(receipt, null, 2));
console.log(JSON.stringify(receipt));
