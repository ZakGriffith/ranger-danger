const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { createCanvas } = require('canvas');
require.extensions['.ts'] = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(outputText, file);
};

global.document = { createElement: () => createCanvas(1,1) };
const { createDeepwoodGroundCanvas } = require('../src/assets/art/deepwood/ground.ts');
const { DEEPWOOD_SITES } = require('../src/terrain/deepwoodRuins.ts');
const { drawDeepwoodStructure } = require('../src/assets/art/deepwoodRuins.ts');
const out = path.join(__dirname, 'out/forest-browser');
fs.mkdirSync(out, { recursive: true });
function render(name, width, height, scale, centerX, centerY) {
  const canvas=createCanvas(width,height), c=canvas.getContext('2d');
  c.imageSmoothingEnabled=true;
  c.scale(scale,scale); c.translate(width/(2*scale)-centerX,height/(2*scale)-centerY);
  const left=centerX-width/(2*scale), top=centerY-height/(2*scale);
  for(let cy=Math.floor(top/512);cy<=Math.floor((top+height/scale)/512);cy++) {
    for(let cx=Math.floor(left/512);cx<=Math.floor((left+width/scale)/512);cx++) {
      c.drawImage(createDeepwoodGroundCanvas(cx*512,cy*512,512),cx*512,cy*512,512,512);
    }
  }
  for(const site of DEEPWOOD_SITES.slice().sort((a,b)=>a.y-b.y)) {
    c.save(); c.translate(site.x*32,site.y*32); drawDeepwoodStructure(c,site.kind); c.restore();
  }
  fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'));
}
render('deepwood-castle-approach-study',1440,960,1.5,0,-25);
render('deepwood-gatehouse-study',1440,720,2.3,16,-167);
console.log('Rendered whole approach and enlarged gatehouse directly from the drawing code.');
