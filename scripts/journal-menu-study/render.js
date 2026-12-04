import { readFile, mkdir, writeFile } from 'node:fs/promises';
const source = new URL('./', import.meta.url);
const output = new URL('../out/journal-menu-study/', source);
const [page, css, script] = await Promise.all(['index.html','study.css','study.js'].map(file=>readFile(new URL(file,source),'utf8')));
await mkdir(output,{recursive:true});
await writeFile(new URL('index.html',output),page.replace('<link rel="stylesheet" href="./study.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="./study.js"></script>',()=>`<script type="module">${script}</script>`));
console.log(new URL('index.html',output).pathname);
