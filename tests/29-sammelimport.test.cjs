// V71 – ausschließlich synthetische Lebensmittel und simulierter Dropbox-Abgleich.
const T=require('../textimport.js'),assert=require('node:assert/strict');
const item=(name='Testgericht',extra='')=>`GutEssen-Import 1
Name: ${name}
Marke: Testmarke
Bezug: 100 g
Energie: ca. 100 kcal
Fett: ca. 4 g
Kohlenhydrate: ca. 10 g
davon Zucker: 2 g
Ballaststoffe: 2 g
Eiweiß: 5 g
Salz: unbekannt
Wasser: 79 g
Portion: geschätzte Portion = 355 g
${extra}`;
const bulk=Array.from({length:27},(_,i)=>`\n${i+1} · Testgericht ${i+1}\n`+item('Testgericht '+(i+1))).join('\n----------------\n');
const checkBatch=(t)=>T.parseBatch(t);
const result=checkBatch(bulk);
assert.equal(result.errors.length,0); assert.equal(result.additions.length,27);
assert.deepEqual(result.additions[0].n,[100,5,4,10,2,2,null,79]);
assert.deepEqual(result.additions[0].portions,[{n:'Geschätzte Portion',g:355}]);
assert.match(result.additions[0].name,/Schätzwert/);
assert.equal(checkBatch('\uFEFF'+bulk.replaceAll('\n','\r\n')).additions.length,27);
assert.equal(checkBatch(item()+'\n'+item()).skipped,1);
assert.ok(checkBatch(item()+'\n'+item().replace('355 g','300 g')).errors.length);
for(const invalid of [
 item().replace('Bezug: 100 g','Bezug: 250 g'),
 item().replace('Energie: ca. 100 kcal','Energie: unbekannt'),
 item().replace('Fett: ca. 4 g','Fett: 4–5 g'),
 item().replace('davon Zucker: 2 g','davon Zucker: 20 g'),
 item('Testgericht','Portion: geschätzte Portion = 300 g'),
 item('Testgericht','Portion: Glas = 200 ml'),
 item('Testgericht','Fett: 4 g'),
 item().replace('GutEssen-Import 1','')+'\n'+item(),
 item('Testgericht','Unbekanntfeld: 1'),
 item().replace('Eiweiß: 5 g','Eiweiß: 5 mg'),
 item().replace('Bezug: 100 g','Bezug: 100 ml'),
 item().replace('Name: Testgericht','Name:'),
 ] )assert.ok(checkBatch(invalid).errors.length,invalid);
assert.ok(checkBatch(item().repeat(251)).errors.length);
assert.ok(checkBatch('x'.repeat(1000001)).errors.length);
const prior={...result.additions[0],id:'existing',hidden:true,n:[100,0,0,0,0,0,0,0]};
assert.equal(T.parseBatch(bulk,{existing:prior}).additions.length,26);
console.log('Sammelimport Parser: 27 Blöcke, Dubletten, CRLF/BOM, 14 Fehlerfälle, Grenzen und unbekannte Werte bestanden');
// Echte Produktionsfunktionen ohne Browser: atomare lokale Transaktion und Konflikt-Replay.
const fs=require('node:fs'),Journal=require('../journal.js'),src=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const part=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const clone=x=>JSON.parse(JSON.stringify(x));
const {applyOp,reconcile}=Function('Journal','clone','TextImport',part('function applyOp','let writer=')+part('function reconcile','function remoteDoc')+';return {applyOp,reconcile}')(Journal,clone,T);
const sample=()=>JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'data/naehrwerte.beispiel.json')));
const base=sample(),ops=result.additions.map(f=>({t:'food',f,insertOnly:true}));
const remote=clone(base), remoteFood={...ops[0].f,id:'parallel-anders',n:[101,5,4,10,2,2,null,79]};
remote.foods[remoteFood.id]=remoteFood;
const merged=reconcile(base,remote,ops);
assert.equal(Object.keys(merged.foods).length,Object.keys(base.foods).length+27);
assert.deepEqual(merged.foods[remoteFood.id],remoteFood);
const replay=clone(remote);ops.forEach(o=>applyOp(replay,o));assert.deepEqual(replay,merged);
assert.deepEqual(reconcile(base,merged,ops),merged);
const same=clone(base);applyOp(same,ops[0]);same.foods[ops[0].f.id].n[0]=109;
assert.equal(reconcile(base,same,ops).foods[ops[0].f.id].n[0],109);
const hidden=clone(base);hidden.foods[remoteFood.id]={...remoteFood,hidden:true};
assert.deepEqual(reconcile(base,hidden,ops).foods[remoteFood.id],hidden.foods[remoteFood.id]);
// Importiertes Lebensmittel inzwischen umbenannt: kein Konflikt, Name bleibt, nichts doppelt.
const renamed=clone(base);renamed.foods[ops[0].f.id]={...ops[0].f,name:'Umbenannt'};
const kept=reconcile(base,renamed,ops);assert.equal(kept.foods[ops[0].f.id].name,'Umbenannt');assert.equal(Object.keys(kept.foods).length,Object.keys(base.foods).length+27);
const again=T.parseBatch(bulk,renamed.foods);assert.deepEqual([again.errors.length,again.additions.length,again.skipped,again.rows[0].info],[0,26,1,'jetzt „Umbenannt“']);
assert.equal(T.parseBatch(item(),{x:{...result.additions[0],name:'Testgericht (Schätzwert)',hidden:true}}).rows[0].info,'ausgeblendet');
// Mehrdeutige Tausenderpunkte und unlesbare Umlaute nie still übernehmen; Zeichen aus der Zwischenablage vertragen.
for(const bad of [item().replace('355 g','1.200 g'),item().replace('ca. 100 kcal','1.200 kcal'),item('K\uFFFDse')])assert.ok(checkBatch(bad).errors.length,bad);
assert.equal(checkBatch(item().replace('Salz: unbekannt','Salz: 1.250 g')).additions[0].n[6],1.25);
const odd=checkBatch(item('Käse geschätzt').replace('geschätzte Portion','Stück').normalize('NFD').replace('Import 1','Import 1\u00A0').replaceAll(' g','\u00A0g'));
assert.deepEqual([odd.errors,odd.additions[0]?.name,odd.additions[0]?.portions],[[],'Käse geschätzt',[{n:'Stück',g:355}]]);
const withoutFoods=clone(merged);withoutFoods.foods=base.foods;assert.deepEqual(withoutFoods,base);
function testSave({fail=false,changed=false,blocked=false}={}){
 const storage={count:0,setItem(k,v){this.count++;if(fail)throw Error('quota');this.value=JSON.parse(v);}},store={base,rev:'r1',pending:[],blocked};
 const batch={text:bulk,preview:T.parseBatch(bulk,base.foods)};
 const ctx={toast:[],sync:0,render:0};
 const args={TextImport:T,Journal,clone,applyOp,store,view:clone(base),localStorage:storage,LS:'test.',offMem:new Map(),offRes:null,location:{hash:'#/lebensmittel/sammelimport'},memoryOnly:false,batchDraft:batch,batchState:()=>batch,connected:()=>true,person:()=>true,$:()=>({value:changed?item():bulk}),toast:s=>ctx.toast.push(s),scheduleSync:()=>ctx.sync++,render:()=>ctx.render++};
 const got=Function(...Object.keys(args),part('function saveBatch','let foodDel')+';saveBatch();return {view,store,location,batchDraft} ')(...Object.values(args));
 if(fail||changed||blocked){assert.deepEqual(got.view,base);assert.equal(got.store.pending.length,0);assert.equal(ctx.sync,0);assert.equal(storage.count,fail?1:0);}
 else {assert.equal(storage.count,1);assert.equal(storage.value.pending.length,27);assert.equal(got.store.pending.length,27);assert.equal(ctx.sync,1);assert.equal(got.location.hash,'#/lebensmittel');assert.equal(got.batchDraft,null);assert.deepEqual(reconcile(base,base,got.store.pending),got.view);}
}
testSave();testSave({fail:true});testSave({changed:true});testSave({blocked:true});
console.log('Sammelimport Produktionsfunktionen: atomarer Journal-Schreibvorgang, Fehler/Abbruch, Parallel-/Wiederholimport und Bestandsschutz bestanden');
if(process.env.BATCH_UNIT_ONLY==='1')process.exit(0);
require('./browser.cjs')('Sammelimport' ,async({p,go,ev,check,state})=>{
 const snapshot=()=>ev(()=>JSON.parse(JSON.stringify(view)));
 const original=await snapshot(), originalPuts=state.puts.filter(x=>x.a.path==='/naehrwerte.json').length;
 await go('lebensmittel');
 await p.getByRole('link',{name:'Mehrere Lebensmittel importieren'}).click();
 await p.locator('#batchText').fill(bulk);
 await p.locator('[data-act=batchPreview]').click();
 check('27 Gerichte in Vorschau',await p.locator('#batchPreview').innerText().then(s=>s.includes('27 erkannt · 27 neu')));
 check('Kein Schreiben in Vorschau',await snapshot(),original);
 check('Kein Dropbox-Schreiben vor Bestätigung',state.puts.filter(x=>x.a.path==='/naehrwerte.json').length,originalPuts);
 await p.getByRole('link',{name:'Abbrechen'}).click();
 check('Abbrechen unverändert',await snapshot(),original);
 await p.getByRole('link',{name:'Mehrere Lebensmittel importieren'}).click();
 await p.locator('#batchFile').setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from(bulk)});
 await p.waitForFunction(()=>document.querySelector('#batchPreview')?.textContent.includes('27 erkannt'));
 check('Datei geladen',await p.locator('[data-act=batchSave]').isEnabled());
 await p.locator('#batchText').fill(item().replace('100 g','200 g'));
 await p.locator('[data-act=batchPreview]').click();
 check('Fehler blockiert gesamten Import',await p.locator('[data-act=batchSave]').isDisabled());
 await p.locator('#batchText').fill(bulk);
 await p.locator('[data-act=batchPreview]').click();
 // Lokale atomare Speicherung absichtlich fehlschlagen lassen.
 await ev(()=>{window.originalSetItem=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k===LS+'journal')throw Error('quota'); return window.originalSetItem.call(this,k,v)}});
 await p.locator('[data-act=batchSave]').click();
 check('Schreibfehler ohne Teilimport',await snapshot(),original);
 check('Kein neuer offener Auftrag',await ev(()=>store.pending.length),0);
 await ev(()=>{Storage.prototype.setItem=window.originalSetItem});
 // Remote gleichnamiges Lebensmittel vor CAS erzeugen: keine Dublette, keine Überschreibung.
 const remote={...result.additions[0],id:'andere-anlage',n:[101,5,4,10,2,2,null,79]};
 state.doc.foods[remote.id]=remote; state.rev++;
 await p.locator('[data-act=batchSave]').click();
 await p.waitForURL('**/#/lebensmittel');
 await ev(async()=>{clearTimeout(syncTimer);await sync()});
 check('Synchronisiert ohne Konflikt',await ev(()=>store.status),'ok');
 const after=await snapshot(),newFoods=Object.values(after.foods).filter(f=>!original.foods[f.id]);
 check('27 neue, keine Doppelanlage',newFoods.length,27);
 check('Remote-Datensatz unverändert',after.foods[remote.id],remote);
 check('27 Portionen und unbekanntes Salz',newFoods.every(f=>f.portions[0].g===355&&f.n[6]===null));
 const copy=JSON.parse(JSON.stringify(after));copy.foods=original.foods;
 check('Tagebücher, Profile, Mahlzeiten und sonstige Felder unverändert',copy,original);
 await p.reload();await p.waitForFunction(()=>writer&&!syncing&&store.status==='ok');
 check('Nach Neustart vorhanden',await snapshot(),after);
 await p.getByRole('link',{name:'Mehrere Lebensmittel importieren'}).click();
 await p.locator('#batchText').fill(bulk);await p.locator('[data-act=batchPreview]').click();
 check('Wiederholungsimport überspringt alle',await p.locator('#batchPreview').innerText().then(s=>s.includes('27 erkannt · 0 neu · 27 übersprungen')));
 check('Bestätigung deaktiviert',await p.locator('[data-act=batchSave]').isDisabled());
 check('Keine Änderung durch Wiederholung',await snapshot(),after);
}).catch(e=>{console.error(e);process.exit(1)});
