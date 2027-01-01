// V72: Kostenerfassung und Gesamtgrenze im Worker. Echter Worker-Code, echtes SQLite, OpenAI nachgestellt.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),D1=require('./d1.cjs');
const src=fs.readFileSync(path.join(__dirname,'../gutessen-worker.js'),'utf8'),T='a'.repeat(64);
let n=0;const ok=(name,v)=>{assert.ok(v,name);n++;};
const meal={gericht:'x',komponenten:[],sicherheit:'hoch',hinweis:''};
const antwort=(usage,x={})=>({ok:true,status:200,json:async()=>({status:'completed',service_tier:'default',usage,output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(meal)}]}],...x})});
const U=(i,o,c=0,w=0)=>({input_tokens:i,output_tokens:o,input_tokens_details:{cached_tokens:c,cache_write_tokens:w}});
function dienst(openai,{limit='15',db=D1(),env={}}={}){
 const calls=[],w=Function('fetch',src.replace('export default','return '))(async(u,o)=>{calls.push({u,body:JSON.parse(o.body)});return openai(calls.length);});
 const e={OPENAI_API_KEY:'geheim-openai',GUTESSEN_ACCESS_TOKEN:T,GESAMTLIMIT_USD:limit,API_USAGE_DB:db,...env};
 const ruf=(p,o={},ctx)=>w.fetch(new Request('https://w.invalid'+p,{...o,headers:{Authorization:'Bearer '+T,...o.headers}}),e,ctx);
 return {db,e,calls,ruf,foto:ctx=>ruf('/analyse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'meal',image:'data:image/jpeg;base64,AAAA'})},ctx),stand:async()=>(await ruf('/kosten')).json()};
}
(async()=>{
 // Berechnung und Anzeige
 let d=dienst(()=>antwort(U(3000,1000)));
 let s=await d.stand();
 ok('Start bei 0, ohne letzten Auftrag',s.gesamtUsd===0&&s.letzterUsd===null&&s.gesamtlimitUsd===15&&!s.voll&&Date.now()-Date.parse(s.seit)<60000);
 ok('Foto geht durch',(await d.foto()).status===200);
 s=await d.stand();ok('3.000 ein, 1.000 aus = 0,008 $',s.gesamtUsd===.008&&s.letzterUsd===.008&&s.ungeklaertUsd===0);
 ok('Modell und Anbieter unverändert, Standardtarif',d.calls[0].u==='https://api.openai.com/v1/responses'&&d.calls[0].body.model==='gpt-6.1-terra'&&d.calls[0].body.service_tier==='default'&&d.calls[0].body.store===false&&d.calls[0].body.max_output_tokens===5000);
 d=dienst(()=>antwort(U(10000,0,4000,2000)));await d.foto();
 ok('Zwischenspeicher: 4.000×1 + 4.000×0,05 + 2.000×1,25',(await d.stand()).gesamtUsd===.0067);
 d.db.sql.exec(d.db.ddl);ok('Erneutes Einrichten setzt nichts zurück',(await d.stand()).gesamtUsd===.0067&&d.db.sql.prepare("SELECT COUNT(*) n FROM gutessen_kosten WHERE art='start'").get().n===1);
 // Grenze
 d=dienst(()=>antwort(U(20000,4000)),{limit:'0.10'}); // je 0,04 $
 ok('Erster Auftrag unter 0,10 $',(await d.foto()).status===200);ok('Zweiter: 0,04 + 0,05 passt',(await d.foto()).status===200);
 let r=await d.foto(),j=await r.json();
 ok('Dritter wird abgelehnt, ohne OpenAI',r.status===402&&j.code==='kostengrenze'&&d.calls.length===2);
 s=await d.stand();ok('Stand meldet voll, Verbrauch bleibt',s.voll&&s.gesamtUsd===.08);
 d.e.GESAMTLIMIT_USD='0,20';ok('Höhere Grenze (mit Komma) gilt sofort',(await d.foto()).status===200&&(await d.stand()).gesamtUsd===.12);
 d=dienst(async()=>{await new Promise(r=>setTimeout(r,20));return antwort(U(20000,4000));},{limit:'0.10'});
 const viele=await Promise.all(Array.from({length:8},()=>d.foto()));
 ok('Acht gleichzeitige Aufträge: höchstens zwei gehen durch',viele.filter(x=>x.status===200).length===2&&d.calls.length===2&&(await d.stand()).gesamtUsd===.08);
 d=dienst(()=>antwort(U(1,1)),{limit:'0'});ok('Grenze 0 sperrt',(await d.foto()).status===402&&!d.calls.length);
 for(const limit of [undefined,'','abc','-5','15.123','1e9']){d=dienst(()=>antwort(U(1,1)),{env:{GESAMTLIMIT_USD:limit}});r=await d.foto();s=await d.stand();ok('Ungültige Grenze '+limit,r.status===503&&!d.calls.length&&s.gesamtlimitUsd===null&&s.gesamtUsd===0);}
 // Kein Tages- oder Monatslimit: alter Verbrauch zählt weiter
 d=dienst(()=>antwort(U(1000,0)));await d.foto();d.db.sql.exec("UPDATE gutessen_kosten SET zeit=zeit-86400000*70 WHERE art='meal'");await d.foto();
 ok('Verbrauch über Monatswechsel hinweg',(await d.stand()).gesamtUsd===.002);
 // Ausfall der Kostenkontrolle: kein Auftrag
 for(const db of [undefined,D1({schema:false})]){d=dienst(()=>antwort(U(1,1)),{env:{API_USAGE_DB:db}});r=await d.foto();ok('Ohne Kostenbuch kein Auftrag',r.status===503&&(await r.json()).code==='kasse'&&!d.calls.length&&(await d.ruf('/kosten')).status===503);}
 d=dienst(()=>antwort(U(1,1)));d.db.sql.exec('DELETE FROM gutessen_kosten');ok('Geleertes Kostenbuch: gesperrt statt still bei 0',(await d.foto()).status===503&&(await d.ruf('/kosten')).status===503&&!d.calls.length);
 // Fehlerfälle
 d=dienst(()=>({ok:false,status:400}));await d.foto();s=await d.stand();ok('Von OpenAI abgelehnt: 0 $',s.gesamtUsd===0&&s.letzterUsd===null&&!d.db.sql.prepare('SELECT 1 FROM gutessen_kosten WHERE kosten IS NULL').get());
 for(const [name,f] of [['Serverfehler',()=>({ok:false,status:500})],['Abbruch',()=>{throw Error('Netz')}],['Verbrauch fehlt',()=>antwort(undefined)],['Anderer Tarif',()=>antwort(U(1,1),{service_tier:'priority'})],['Unsinnige Werte',()=>antwort(U(10,1,20))]]){
  d=dienst(f);await d.foto();d.db.sql.exec("UPDATE gutessen_kosten SET zeit=zeit-200000 WHERE art='meal'");s=await d.stand();ok(name+': als ungeklärt reserviert, nicht erfunden',s.gesamtUsd===0&&s.ungeklaertUsd===.05);}
 d=dienst(()=>antwort(U(2000,5000),{status:'incomplete'}));r=await d.foto();ok('Unvollständige Antwort wird trotzdem abgerechnet',r.status===502&&(await d.stand()).gesamtUsd===.027);
 d=dienst(()=>antwort(U(1000,0)));const warten=[];await d.foto({waitUntil:p=>warten.push(p)});ok('Auftrag läuft bei Verbindungsabbruch weiter',warten.length===1);
 // Zurücksetzen
 d=dienst(()=>antwort(U(20000,4000)),{limit:'0.10'});await d.foto();await d.foto();const null0=(o={})=>d.ruf('/kosten/zuruecksetzen',{method:'POST',...o});
 ok('Voll vor dem Zurücksetzen',(await d.stand()).voll&&(await d.foto()).status===402);
 d.db.sql.exec("UPDATE gutessen_kosten SET zeit=zeit-5000");const alterStart=(await d.stand()).seit;
 r=await null0();s=await r.json();ok('Zurückgesetzt: 0 $, neues Datum, kein letzter Auftrag',r.status===200&&s.gesamtUsd===0&&s.letzterUsd===null&&!s.voll&&s.gesamtlimitUsd===.1&&s.seit>alterStart);
 ok('Alte Aufträge bleiben im Kostenbuch',d.db.sql.prepare("SELECT SUM(kosten) k,COUNT(*) n FROM gutessen_kosten WHERE art='meal'").get().k===80000);
 ok('Danach gilt die Grenze neu',(await d.foto()).status===200&&(await d.foto()).status===200&&(await d.foto()).status===402&&(await d.stand()).gesamtUsd===.08);
 ok('Zurücksetzen nur mit Code und per POST',(await null0({headers:{Authorization:'Bearer falsch'}})).status===401&&(await d.ruf('/kosten/zuruecksetzen')).status===405&&(await d.stand()).gesamtUsd===.08);
 d.db.sql.exec(d.db.ddl);ok('Einrichtung erneut ausgeführt: Stand bleibt',(await d.stand()).gesamtUsd===.08);
 let frei;d=dienst(()=>new Promise(f=>{frei=()=>f(antwort(U(1000,0)))}));const offen=d.foto();while(!frei)await new Promise(f=>setTimeout(f,5));
 r=await d.ruf('/kosten/zuruecksetzen',{method:'POST'});ok('Während eines Auftrags gesperrt',r.status===409&&(await r.json()).code==='laeuft');frei();await offen;ok('Kosten des laufenden Auftrags gezählt',(await d.stand()).gesamtUsd===.001);
 d=dienst(()=>{throw Error('Netz')});await d.foto();d.db.sql.exec("UPDATE gutessen_kosten SET zeit=zeit-200000 WHERE art='meal'");await d.ruf('/kosten/zuruecksetzen',{method:'POST'});ok('Ungeklärtes wird mit zurückgesetzt',(await d.stand()).ungeklaertUsd===0);
 d=dienst(()=>antwort(U(1,1)));d.db.sql.exec('DELETE FROM gutessen_kosten');ok('Leeres Kostenbuch: Zurücksetzen richtet nichts ein',(await d.ruf('/kosten/zuruecksetzen',{method:'POST'})).status===503&&(await d.foto()).status===503);
 // Zugang
 d=dienst(()=>antwort(U(1,1)));
 ok('Falscher Code: kein Kostenstand, kein Auftrag',(await d.ruf('/kosten',{headers:{Authorization:'Bearer falsch'}})).status===401&&(await d.ruf('/analyse',{method:'POST',headers:{Authorization:'Bearer falsch'}})).status===401&&!d.calls.length);
 ok('Fremde Herkunft gesperrt',(await d.ruf('/kosten',{headers:{Origin:'https://fremd.invalid'}})).status===403);
 ok('POST auf Kostenstand gesperrt',(await d.ruf('/kosten',{method:'POST'})).status===405);
 r=await d.ruf('/kosten',{method:'OPTIONS',headers:{Origin:'https://joesa1958.github.io'}});ok('Voranfrage erlaubt GET',r.status===204&&r.headers.get('Access-Control-Allow-Methods')==='GET, OPTIONS');
 r=await d.ruf('/kosten');const text=await r.text();ok('Keine Schlüssel in der Antwort',!text.includes('geheim')&&!text.includes(T)&&r.headers.get('Cache-Control')==='no-store');
 // Zusammengesetzter Worker: Teil der Wohnmobil-App bleibt zeichengleich und läuft
 const alt="// GutEssen alt\n\n// WoMo-Reisen V2.2: Probe\nasync function womoFetch(request,env,path,origin){return json({womo:path},200,origin);}\n",neu=require('../tools/worker-bauen.cjs')(alt);
 ok('WoMo-Teil unverändert angehängt',neu.endsWith(alt.slice(alt.indexOf('// WoMo'))));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'worker-')),f=path.join(dir,'w.mjs');fs.writeFileSync(f,neu);
 const w=(await import('file://'+f)).default;ok('WoMo-Wege erreichbar',(await (await w.fetch(new Request('https://w.invalid/womo-usage'),{})).json()).womo==='/womo-usage');
 fs.rmSync(dir,{recursive:true});assert.throws(()=>require('../tools/worker-bauen.cjs')('ohne'));n++;
 // Nachbau auf der Testseite rechnet wie SQLite
 const ls={d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=v}},win={};
 Function('window','localStorage','document','navigator','setTimeout',fs.readFileSync(path.join(__dirname,'ki-testdienst.js'),'utf8').replace('/*WORKER*/',()=>src.replace('export default','return ')))(win,ls,{addEventListener(){}},{onLine:true},f=>f());
 const H={Authorization:'Bearer '+'0'.repeat(64),'Content-Type':'application/json'},tf=()=>win.kiTestdienst(new URL('https://foto.invalid/analyse'),{method:'POST',headers:H,body:JSON.stringify({kind:'meal',image:'data:image/jpeg;base64,AAAA'})});
 const b=JSON.parse(ls.d['integration58.kiBuch']);b.limit='0.10';ls.setItem('integration58.kiBuch',JSON.stringify(b));
 const st=[];for(let i=0;i<5;i++)st.push((await tf()).status);s=await (await win.kiTestdienst(new URL('https://foto.invalid/kosten'),{headers:H})).json();
 ok('Testdienst '+st,st.join()==='200,200,200,402,402'&&s.gesamtUsd===.0606&&s.letzterUsd===.0202&&s.voll);
 s=await (await win.kiTestdienst(new URL('https://foto.invalid/kosten/zuruecksetzen'),{method:'POST',headers:H})).json();ok('Testdienst setzt zurück',s.gesamtUsd===0&&!s.voll&&(await tf()).status===200);
 console.log('KI-Kosten',n,'bestanden');
})().catch(e=>{console.error(e);process.exitCode=1});
