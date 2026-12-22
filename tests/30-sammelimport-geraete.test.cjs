// V71 – Sammelimport: Einzelwerte, Zwischenablage, zwei Geräte, Verbindungsabbruch, Wechsel von und zu V70. Nur synthetische Daten.
const {execFileSync}=require('node:child_process');
const V70='16376facd3132c5ceb1323279333e1f839fddf53';
const v70=()=>Object.fromEntries(['app.js','textimport.js','version.json'].map(f=>[f,execFileSync('git',['show',V70+':'+f],{maxBuffer:1e8}).toString()]));
const LABEL=['Energie','Eiweiß','Fett','Kohlenhydrate','davon Zucker','Ballaststoffe','Salz','Wasser'];
const comma=x=>String(x).replace('.',',');
// 27 verschiedene Lebensmittel: jeder Wert anders, 5 unbekannte Werte, g und ml, 1 bis 3 Portionen, teils geschätzt
const want=Array.from({length:27},(_,i)=>{
 const p=1+i/10,f=2+i/5,c=5+i/2,fib=.5+i/20,r=x=>Math.round(x*100)/100;
 const n=[Math.round(p*4+f*9+c*4+fib*2),r(p),r(f),r(c),r(c/3),r(fib),r(.1+i/50),r(80-i)];
 if(i<5)n[[6,7,5,4,6][i]]=null;
 const ml=i%4===3,ca=i%3!==2;
 return {name:`Probe ${i+1} Käse & <b>Öl</b>`,brand:i%2?'Größe „Test“':'',unit:ml?'ml':'g',ca,n,portions:[{n:ml?'Glas':'Teller',g:200+i},{n:'Schälchen',g:90.5+i},{n:'Stück',g:30+i}].slice(0,1+i%3)};
});
const text=want.map((x,i)=>[`${String(i+1).padStart(2,'0')} · Überschrift ${i+1}`,'GutEssen-Import 1','Name: '+x.name,...(x.brand?['Marke: '+x.brand]:[]),'Bezug: 100 '+x.unit,
 ...LABEL.map((l,k)=>`${l}: ${x.n[k]===null?'unbekannt':(x.ca?'ca. ':'')+comma(x.n[k])+(k?' g':' kcal')}`),...x.portions.map(p=>`Portion: ${p.n} = ${comma(p.g)} ${x.unit}`)].join('\n')).join('\n\n----------------\n\n');
const expected=want.map(x=>[x.name+(x.ca?' (Schätzwert)':''),x.brand,x.unit,x.n,x.portions]);
require('./browser.cjs')('Sammelimport Geräte',async({p,ev,check,state,go,device,entry})=>{
 const imported=d=>Object.values(d.foods).filter(f=>f.name.startsWith('Probe ')&&f.name.includes('Käse')||f.id.startsWith('f-batch-'));
 const table=d=>imported(d).map(f=>[f.name,f.brand,f.unit,f.n,f.portions]);
 const snap=x=>x.ev(()=>JSON.parse(JSON.stringify(view)));
 const syncNow=x=>x.ev(async()=>{clearTimeout(syncTimer);await sync();if(syncing)await syncing;clearTimeout(syncTimer);return [store.status,store.pending.length,!!store.blocked]});
 const open=x=>x.p.goto('https://gutessen.invalid/#/lebensmittel/sammelimport').then(()=>x.p.locator('#batchText').waitFor());
 const save=async x=>{await x.p.locator('[data-act=batchSave]').click();await x.p.waitForURL('**/#/lebensmittel');};
 const typed=async(x,t)=>{await open(x);await x.p.locator('#batchText').fill(t);await x.p.locator('[data-act=batchPreview]').click();};
 const A={p,ev},B=await device(),before=await snap(A),rest=d=>({...d,foods:Object.fromEntries(Object.entries(d.foods).filter(([k])=>before.foods[k]))});

 // 1. Datei mit BOM und Windows-Zeilenenden, Gerät A; Anzeige und jeder Einzelwert
 await open(A);
 await p.locator('#batchFile').setInputFiles({name:'27.txt',mimeType:'text/plain',buffer:Buffer.from('\uFEFF'+text.replaceAll('\n','\r\n'))});
 await p.waitForFunction(()=>document.querySelector('#batchPreview')?.textContent.includes('27 erkannt · 27 neu'));
 const shown=await p.locator('#batchPreview .listtext').allInnerTexts();
 check('Vorschau zeigt je Lebensmittel alle acht Werte und Portionen',want.every((x,i)=>LABEL.length===8&&shown[i].includes(x.name)&&x.n.filter(v=>v===null).length===(shown[i].match(/unbekannt/g)||[]).length&&x.n.every(v=>v===null||shown[i].includes(comma(v)))&&x.portions.every(q=>shown[i].includes(q.n+': '+comma(q.g)+' '+x.unit))));
 check('Name wird als Text gezeigt, nicht als HTML',await p.locator('#batchPreview .fname b').count(),0);
 check('Kein seitliches Verschieben',await ev(()=>document.documentElement.scrollWidth<=innerWidth));
 await ev(()=>{render();render()}); // Hintergrundabgleich zeichnet neu
 check('Neuzeichnen erhält Text und Vorschau',await p.locator('[data-act=batchSave]').innerText(),'27 Lebensmittel importieren');

 // 2. Zwischenablage (echtes Kopieren und Einsetzen), Gerät B ohne Netz
 B.net.offline=true;await open(B);
 await B.p.evaluate(t=>{const a=document.createElement('textarea');a.id='quelle';a.value=t;document.body.append(a);a.focus();a.select()},text);
 await B.p.keyboard.press('ControlOrMeta+c');await B.p.locator('#batchText').focus();await B.p.keyboard.press('ControlOrMeta+v');
 check('Text vollständig aus der Zwischenablage',await B.p.locator('#batchText').inputValue(),text);
 await B.p.evaluate(()=>document.querySelector('#quelle').remove());
 await B.p.locator('[data-act=batchPreview]').click();await save(B);
 check('Ohne Netz: 27 lokal gesichert und offen',[(await syncNow(B)).slice(1),table(await snap(B)).length],[[27,false],27]);
 await B.p.reload();await B.p.waitForFunction(()=>typeof writer!=='undefined'&&writer&&!syncing&&store.status!=='idle');
 check('Ohne Netz nach Neustart unverändert',[await B.ev(()=>store.pending.length),table(await snap(B))],[27,expected]);

 // 3. Gerät A speichert, Antwort geht verloren; danach Umbenennung und Favorit
 state.drop=true;await p.locator('[data-act=batchSave]').dblclick();await p.waitForURL('**/#/lebensmittel');
 await syncNow(A);check('Verlorene Antwort: beim nächsten Abgleich fertig',await syncNow(A),['ok',0,false]);
 check('216 Nährwerte, Einheiten, Marken, Portionen, Schätzkennzeichen exakt',table(state.doc),expected);
 check('Alles Übrige unverändert',rest(state.doc),before);
 const ids=imported(state.doc).map(f=>f.id);
 await ev(id=>{commit({t:'food',f:{...view.foods[id],name:'Umbenannt',n:[99,...view.foods[id].n.slice(1)]}});commit({t:'fav',id,on:true})},ids[0]);
 check('Umbenennung abgeglichen',await syncNow(A),['ok',0,false]);
 // 4. Gerät B kommt wieder ins Netz: gleiche Datei auf zwei Geräten
 B.net.offline=false;const puts=state.puts.length;
 check('Gerät B gleicht ohne Konflikt ab',await syncNow(B),['ok',0,false]);
 check('Keine Dubletten, Umbenennung, Wert und Favorit bleiben',[imported(state.doc).length,state.doc.foods[ids[0]].name,state.doc.foods[ids[0]].n[0],state.doc.foods[ids[0]].fav],[27,'Umbenannt',99,true]);
 check('Beide Geräte gleich',(await syncNow(A),await snap(A)),await snap(B));
 await typed(B,text);
 check('Erneuter Import nach Umbenennung: alle vorhanden, Hinweis auf neuen Namen',[await B.p.locator('#batchPreview').innerText().then(s=>[s.includes('27 erkannt · 0 neu · 27 übersprungen'),s.includes('jetzt „Umbenannt“')]),await B.p.locator('[data-act=batchSave]').isDisabled()],[[true,true],true]);

 // 5. Stand ändert sich zwischen Vorschau und Bestätigung
 const one=n=>text.split('\n\n----------------\n\n')[10].replace(/Name: .*/,'Name: '+n);
 await typed(A,one('Zwischenzeit'));
 await ev(()=>{const f=Object.values(view.foods)[0];commit({t:'food',f:{...f,id:'f-zwischen',name:'Zwischenzeit (Schätzwert)',brand:'',portions:[]}})});
 await p.locator('[data-act=batchSave]').click();
 check('Geänderter Stand: keine Doppelanlage',[await p.locator('[data-act=batchSave]').isDisabled(),await ev(()=>Object.values(view.foods).filter(f=>f.name.startsWith('Zwischenzeit')).length)],[true,1]);
 await syncNow(A);

 // 6. Dropbox lehnt dauerhaft ab (409): nichts verloren, danach fertig
 await typed(A,one('Ablehnung'));state.conflict=true;await save(A);
 const r=await syncNow(A);check('Dauerhafte Ablehnung: Auftrag bleibt offen, kein Sperrzustand',[r[1],r[2],Object.values(state.doc.foods).some(f=>f.name.startsWith('Ablehnung'))],[1,false,false]);
 state.conflict=false;check('Danach abgeglichen',await syncNow(A),['ok',0,false]);

 // 7. V70 auf einem anderen Gerät liest und nutzt die importierten Lebensmittel; offene V70-Änderung überlebt den Wechsel auf V71
 const files=v70(),C=await device({files});
 check('Gerät C läuft mit V70',await C.ev(()=>APP_VERSION),70);
 await syncNow(A);check('V70 liest den Stand unverändert',await snap(C),await snap(A));
 const use=ids[7];
 await C.ev(({e,id})=>{clearTimeout(syncTimer);const f=view.foods[id];commit({t:'add',day:'2024-03-04',p:'alpha',e:{...e,food:id,name:f.name,unit:f.unit,g:f.portions[0].g,n:f.n}})},{e:entry('v70eintrag'),id:use});
 check('V70 speichert Eintrag mit importiertem Lebensmittel',await syncNow(C),['ok',0,false]);
 C.net.offline=true;await C.ev(e=>commit({t:'add',day:'2024-03-05',p:'alpha',e}),entry('v70offen'));
 await syncNow(C);Object.keys(files).forEach(k=>delete files[k]);await C.p.reload();await C.p.waitForFunction(()=>typeof writer!=='undefined'&&writer&&!syncing&&store.status!=='idle');
 check('Wechsel auf V71 behält offene Änderung',await C.ev(()=>[APP_VERSION,store.pending.length,dayEntries('2024-03-05','alpha').length]),[71,1,1]);
 await typed(C,one('Nach Wechsel'));await save(C);C.net.offline=false;
 check('Tagebuch und Sammelimport zusammen abgeglichen',await syncNow(C),['ok',0,false]);
 check('Eintrag und Lebensmittel in Dropbox',[state.doc.log.alpha['2024-03-04'].length,state.doc.log.alpha['2024-03-05'].length,Object.values(state.doc.foods).filter(f=>f.name.startsWith('Nach Wechsel')).length],[1,1,1]);

 // 8. Obergrenze: 250 Lebensmittel
 await syncNow(A);const n0=Object.keys(state.doc.foods).length;
 await open(A);
 await p.locator('#batchFile').setInputFiles({name:'250.txt',mimeType:'text/plain',buffer:Buffer.from(Array.from({length:250},(_,i)=>one('Menge '+i)).join('\n'))});
 await p.waitForFunction(()=>document.querySelector('#batchPreview')?.textContent.includes('250 erkannt · 250 neu'));await save(A);
 check('250 Lebensmittel abgeglichen',[await syncNow(A),Object.keys(state.doc.foods).length-n0],[['ok',0,false],250]);
 const end=JSON.parse(JSON.stringify(state.doc));delete end.log.alpha['2024-03-04'];delete end.log.alpha['2024-03-05'];
 check('Bestandsdaten am Ende unverändert (Tagebücher, Profile, Mahlzeiten, Gewicht)',rest(end),before);
}).catch(e=>{console.error(e);process.exit(1)});
