import {readFileSync,readdirSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {join} from "node:path";
const read=p=>readFileSync(join('public',p));
if(!read('index.html').toString().includes('После шума'))throw Error('Missing issue');
for(const p of readdirSync('public',{recursive:true})){
 if(/\.m?js$/.test(p))execFileSync(process.execPath,['--check',join('public',p)]);
 if(p.endsWith('.json'))JSON.parse(read(p));
}
for(let n=1;n<=20;n++){
 const p='press/home/'+String(n).padStart(2,'0')+'.webp';
 if(read(p).toString('ascii',8,12)!=='WEBP')throw Error(p);
}
console.log('Edition, scripts, JSON and 20 preview images checked');
