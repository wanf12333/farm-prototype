// Package the standalone Cocos web preview for the company's static origin.
// Usage: node deploy/prepare-company-preview.cjs <new-output-directory> <release-index-https-url>
const fs = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
const sharp = require('sharp');
const esbuild = require('esbuild');
const source = path.resolve(__dirname, '../site/cocos');
const types = {
  '.js':'application/javascript', '.html':'text/html; charset=utf-8', '.json':'application/json',
  '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png',
  '.jpg':'image/jpeg', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.bin':'application/octet-stream'
};

async function prepare(file) {
  let bytes = await fs.readFile(path.join(source, file));
  let ext = path.extname(file);
  if (['.png','.jpg'].includes(ext) && bytes.length >= 10000) {
    const image = sharp(bytes);
    const meta = await image.metadata();
    let encoder = image;
    if (meta.width >= 700 && bytes.length > 150000) {
      // Keep the atlas dimensions and UV coordinates used by Cocos.
      const small = await image.resize(Math.round(meta.width * .65), Math.round(meta.height * .65), {fit:'fill'}).png().toBuffer();
      encoder = sharp(small).resize(meta.width, meta.height, {fit:'fill', kernel:'cubic'});
    }
    const webp = await encoder.webp({quality:meta.width < 700 ? 78 : 65, alphaQuality:90, effort:4}).toBuffer();
    if (webp.length < bytes.length * .92) { bytes = webp; ext = '.webp'; }
  }
  if (['game/assets/main/index.js','game/cocos-js/cc.js'].includes(file)) {
    const result = await esbuild.transform(bytes.toString('utf8'), {minifyWhitespace:true, legalComments:'inline', target:'esnext', charset:'utf8'});
    bytes = Buffer.from(result.code);
  }
  const headers = {'Content-Type':types[ext], 'Cache-Control':'public, max-age=31536000, immutable'};
  if (!headers['Content-Type']) throw Error('Unknown asset type: '+file);
  if (['.js','.json','.html','.css','.svg'].includes(ext) && bytes.length > 512) {
    bytes = zlib.brotliCompressSync(bytes, {params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9}});
    headers['Content-Encoding'] = 'br';
  }
  return {bytes, headers};
}

async function packagePreview(output, url) {
  const entry = new URL(url);
  if (entry.origin !== 'https://play.staging.xiaoman-farm.com' || !/^\/cocos-preview\/releases\/[a-zA-Z0-9_-]+\/index\.html$/.test(entry.pathname) || entry.search || entry.hash) {
    throw Error('Expected a versioned URL under the company preview origin.');
  }
  await fs.mkdir(output); // Never overwrite a previous release.
  const objects = path.join(output, 'objects'), files = {};
  async function visit(relative) {
    for (const item of await fs.readdir(path.join(source,relative),{withFileTypes:true})) {
      const file = path.posix.join(relative,item.name);
      if (item.isDirectory()) { await visit(file); continue; }
      if (!item.isFile()) throw Error('Unexpected file type: '+file);
      const {bytes,headers} = await prepare(file);
      const target = path.join(objects,file);
      await fs.mkdir(path.dirname(target),{recursive:true});
      await fs.writeFile(target,bytes);
      files[file] = headers;
    }
  }
  await visit('');
  const relay = await fs.readFile(path.join(__dirname,'company-workbench.html'),'utf8');
  await fs.writeFile(path.join(output,'index.html'),relay.replace('__COMPANY_PREVIEW_URL__',entry.href));
  await fs.writeFile(path.join(output,'headers.json'),JSON.stringify(files,null,2));
  console.log(Object.keys(files).length+' static objects ready');
}
if (process.argv.length !== 4) { console.error('Expected output directory and release index URL.'); process.exitCode=1; }
else packagePreview(...process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
