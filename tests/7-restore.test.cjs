// Echter Importpfad mit simulierten Dialogen, Sicherungsdownload und Dropbox.
const fs=require('node:fs'),Journal=require('../journal.js');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const src=read('app.js'),doc=()=>JSON.parse(read('tests/data/naehrwerte.beispiel.json'));
const code=src.slice(src.indexOf('async function restoreFile'),src.indexOf('/* ---------- Dropbox ---------- */'));
async function scenario(opts={}){
 const view=doc(),store={rev:'r1',owner:'test',pending:[],...opts.store};
 const imported=doc();imported.source='synthetic';if(opts.foreign)imported.people.push({id:'other',name:'Test C'});
 const writes=[],confirms=[true,!opts.cancel];let saves=0,syncs=0,error='';
 const env={writer:true,startupError:false,Journal,store,view,connected:()=>true,memoryOnly:false,syncing:false,confirm:()=>confirms.shift(),
  backup:async()=>{saves++;return JSON.stringify(view)},commit:op=>writes.push(op),sync:async()=>syncs++,
  dbxDownload:async()=>({rev:opts.remote||'r1'})};
 const restore=Function(...Object.keys(env),code+';return restoreFile')(...Object.values(env));
 try{await restore({text:async()=>opts.invalid?'{}':JSON.stringify(imported)})}catch(e){error=e.message}
 return {writes,saves,syncs,error};
}
return (async()=>{
 let count=0;
 for(const [opts,expected] of [[{store:{pending:[{}]}},'offenen'],[{store:{owner:null}},'offenen'],[{invalid:true},'Datenstand'],[{foreign:true},'Profile'],[{remote:'r2'},'Dropbox-Stand'],[{cancel:true},'']]){
  const r=await scenario(opts);
  if(r.writes.length||r.syncs||(expected?!r.error.includes(expected):r.error!==''))throw Error(JSON.stringify(r));
  count++;
 }
 const r=await scenario();
 if(r.error||r.writes.length!==1||r.writes[0].expected!=='r1'||r.writes[0].doc.source!=='synthetic'||r.saves!==1||r.syncs!==1)throw Error('Import');
 console.log('Import',count+1,'bestanden');
})().catch(e=>{console.error(e);process.exitCode=1});
