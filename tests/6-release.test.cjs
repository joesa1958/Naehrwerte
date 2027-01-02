// Ohne Browser, Netzwerk und produktiven Speicher.
const fs=require('node:fs');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const src=read('app.js'),Journal=require('../journal.js');
const clone=x=>JSON.parse(JSON.stringify(x));
const sample=()=>JSON.parse(read('tests/data/naehrwerte.beispiel.json'));
const part=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a);if(a<0||b<a)throw Error(start);return src.slice(a,b)};
const {reconcile,applyOp}=Function('Journal','clone',part('function applyOp','let writer=')+part('function reconcile','function remoteDoc')+';return {reconcile,applyOp}')(Journal,clone);
let n=0;
function check(name,ok){if(!ok)throw Error(name);n++}
function fails(fn){try{fn();return false}catch{return true}}
const day='2025-03-30',p='alpha',item=id=>({id,name:'Probe',meal:'mittag',n:[12.345,null,0,1.1,0,0,.04,0],g:50});
const op={t:'add',p,day,e:item('local')};
const base=sample(),remote=clone(base);
applyOp(remote,{...op,e:item('remote')});
const values={base,rev:'r1',pending:[op]};
const storage={getItem:k=>JSON.stringify(values[k]??null) ?? null,setItem:(k,v)=>values[k]=JSON.parse(v)};
const old=Journal.read(storage,'');
check('V57 offen',old.pending.length===1&&old.rev==='r1');
Journal.write(storage,'',old);
const next=Journal.read(storage,'');
check('Neustart',JSON.stringify(next.pending)===JSON.stringify([op]));
const merged=reconcile(next.base,remote,next.pending);
check('Beide Buchungen',merged.log[p][day].map(e=>e.id).join()==='remote,local');
check('Anderes Profil',JSON.stringify(merged.log.beta)===JSON.stringify(base.log.beta));
check('Wiederholung',reconcile(base,merged,[op]).log[p][day].length===2);
const edited=clone(merged);edited.log[p][day][0].g=33;
const set={t:'set',p,day,id:'remote',patch:{g:55}};
check('Konflikt',fails(()=>reconcile(merged,edited,[set])));
check('Fehlendes Ziel',fails(()=>applyOp(clone(base),set)));
for(const bad of [{...op,p:'other'},{...op,p:null},{...op,day:'2025-02-29'},{...set,moveTo:'x'},{...set,patch:{id:'other'}},{...op,e:{}},{...op,t:'addCombo',es:[{}]}]){
 values.journal.pending=[bad];check('Fehlerhafter Auftrag',fails(()=>Journal.read(storage,'')));
}
values.journal={format:1,base:null,rev:'r1',pending:[]};
check('Basis fehlt',fails(()=>Journal.read(storage,'')));
for(const years of [1,3,5]){
 const d=sample();d.log={alpha:{},beta:{}};
 for(let i=0;i<365*years;i++)for(const id of ['alpha','beta']){
  const k=new Date(Date.UTC(2020,0,1+i)).toISOString().slice(0,10);
  d.log[id][k]=Array.from({length:6},(_,j)=>item(i+'-'+j));
 }
 const start=Date.now(),json=JSON.stringify(d);
 check('Rundlauf '+years,JSON.stringify(Journal.validate(JSON.parse(json)))===json);
 console.log('Last',years,json.length,Date.now()-start);
}
const version=JSON.parse(read('version.json')).v;
check('Version',src.includes('const APP_VERSION = '+version+';')&&['journal.js','nutrition.js','app.js','style.css'].every(f=>read('index.html').includes(f+'?v='+version+'"')));
check('Bedienung',src.includes('Foto mit KI schätzen')&&src.includes('kcal selbst schätzen')&&src.includes('Restguthaben bei OpenAI prüfen')&&src.includes('I.dish}<span>Schätzen KI</span>'));
console.log('Wechsel und Last',n,'bestanden');
