import {build} from "esbuild";
import {mkdirSync,writeFileSync,existsSync,readFileSync,readdirSync} from "node:fs";
import {dirname,resolve,join} from "node:path";
mkdirSync("web/vendor",{recursive:true});
const out=await build({stdin:{contents:'export {parseBlob} from "music-metadata";',resolveDir:process.cwd(),sourcefile:"metadata-entry.js"},bundle:true,format:"esm",platform:"browser",target:"es2022",minify:true,legalComments:"linked",outfile:"web/vendor/music-metadata.js",metafile:true});
const roots=new Set();for(const input of Object.keys(out.metafile.inputs)){let d=dirname(resolve(input));while(d!==dirname(d)&&!existsSync(join(d,"package.json")))d=dirname(d);if(d.includes("node_modules"))roots.add(d)}
let notices="Bundled browser metadata library and dependency notices.\n";
for(const d of roots){const p=JSON.parse(readFileSync(join(d,"package.json"),"utf8"));notices+="\n=== "+p.name+" "+p.version+" ("+p.license+") ===\n";for(const n of readdirSync(d).filter(x=>/^(license|licence|copying|notice)(\.|$)/i.test(x)))try{notices+=readFileSync(join(d,n),"utf8")+"\n"}catch{}}
writeFileSync("web/vendor/THIRD-PARTY.txt",notices);
console.log("Metadata parser bundle built; dependency notices recorded.");
