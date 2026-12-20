// V66: Lebensmittel aus Text. Lokale Auswertung, Übernahme in die bestehende Maske, keine Speicherung ohne Bestätigung. Nur synthetische Werte.
const T=require('../textimport.js'),fs=require('node:fs'),path=require('node:path');
const P=t=>T.parse(t);
const FORMAT=`GutEssen-Import 1
Name: Testflocken zart
Marke: Testmarke
Bezug: 100 g
Energie: 372 kcal
Fett: 6,7 g
Kohlenhydrate: 58,7 g
davon Zucker: 0,7 g
Ballaststoffe: 10,0 g
Eiweiß: 13,5 g
Salz: 0,02 g
Wasser: unbekannt
Portion: Portion = 40 g
Portion: Esslöffel = 10 g`;
require('./browser.cjs')('Text einfügen',async({p,go,ev,check,state})=>{
 /* ---------- Auswertung (ohne Browser) ---------- */
 let r=P(FORMAT);
 check('Format: Name, Marke, Bezug',[r.name,r.nameSure,r.brand,r.unit],['Testflocken zart',true,'Testmarke','g']);
 check('Format: acht Werte, Wasser unbekannt',r.n,[372,13.5,6.7,58.7,.7,10,.02,null]);
 check('Format: Einheiten',r.portions.map(x=>[x.n,x.g]),[['Portion',40],['Esslöffel',10]]);
 check('Format: keine Hinweise',[r.flags,r.notes],[{},[]]);
 r=P('Nährwerte je 100 g: Energie 1580 kJ / 377 kcal, Fett 6,8 g, davon gesättigte Fettsäuren 1,2 g, Kohlenhydrate 63 g, davon Zucker 1,1 g, Ballaststoffe 10 g, Eiweiß 13 g, Salz 0,02 g');
 check('Etikett in einer Zeile, gesättigte Fettsäuren nicht als Fett',[r.unit,r.n],['g',[377,13,6.8,63,1.1,10,.02,null]]);
 r=P('Nutrition facts per 100g: Energy 1580kJ/377kcal; Fat 6.8g; of which saturates 1.2g; Carbohydrate 63g; of which sugars 1.1g; Fibre 10g; Protein 13g; Salt 0.02g');
 check('Englisch mit Dezimalpunkt',r.n,[377,13,6.8,63,1.1,10,.02,null]);
 r=P(`| Nährwert | pro 100 ml | pro Glas (200 ml) | %RI* |
|---|---|---|---|
| Energie | 268 kJ / 64 kcal | 536 kJ / 128 kcal | 6 % |
| Fett | 3,5 g | 7,0 g | 10 % |
| davon gesättigte Fettsäuren | 2,3 g | 4,6 g | |
| Kohlenhydrate | 4,8 g | 9,6 g | |
| davon Zucker | 4,8 g | 9,6 g | |
| Eiweiß | 3,3 g | 6,6 g | |
| Salz | 0,13 g | 0,26 g | |`);
 check('Markdown-Tabelle: Spalte je 100 ml, nie Portionsspalte',[r.unit,r.n,r.portions],['ml',[64,3.3,3.5,4.8,4.8,null,.13,null],[{n:'Glas',g:200,u:'ml'}]]);
 r=P(`Nährwertangaben         pro 100 g     pro Portion (30 g)
Brennwert               1.580 kJ / 377 kcal     474 kJ / 113 kcal
Fett                    6,8 g          2,0 g
Kohlenhydrate           63 g           19 g
davon Zucker            1,1 g          0,3 g
Eiweiß                  13 g           3,9 g
Salz                    0,02 g         <0,01 g`);
 check('Zwei Spalten ohne Trennzeichen, Tausenderpunkt bei kJ',[r.n,r.portions.map(x=>x.g)],[[377,13,6.8,63,1.1,null,.02,null],[30]]);
 r=P(`# Testdrink – Nährwerte pro 100 ml

- **Energie:** 59 kcal (247 kJ)
- **Fett:** 3,0 g
  - davon gesättigte Fettsäuren: 0,3 g
- **Kohlenhydrate:** 6,6 g
  - davon Zucker: 3,4 g
- **Eiweiß:** 1,0 g`);
 check('KI-Antwort mit Überschrift und Aufzählung',[r.name,r.nameSure,r.unit,r.n],['Testdrink',false,'ml',[59,1,3,6.6,3.4,null,null,null]]);
 r=P('{"name":"Testapfel","bezug":"100 g","energie_kcal":52,"fett_g":0.2,"kohlenhydrate_g":11.4,"zucker_g":10.3,"ballaststoffe_g":2.4,"eiweiss_g":0.3,"salz_g":0,"wasser_g":85.3,"portionen":["1 Stück = 180 g"]}');
 check('JSON',[r.name,r.n,r.portions.map(x=>[x.n,x.g])],['Testapfel',[52,.3,.2,11.4,10.3,2.4,0,85.3],[['Stück',180]]]);
 // Datenqualität
 r=P('**Testriegel**\nNährwerte pro Portion (1 Riegel = 25 g):\n- Energie: 110 kcal\n- Fett: 4 g');
 check('Nur Portionswerte: nichts als 100-g-Wert',[r.basisOk,r.n.every(x=>x==null),r.notes.some(x=>/Nur Werte je Portion/.test(x))],[false,true,true]);
 r=P('Energie 377 kcal\nFett 6,8 g');
 check('Ohne Bezug: keine Nährwerte',[r.basisOk,r.n.every(x=>x==null),r.notes.some(x=>/Kein Bezug/.test(x))],[false,true,true]);
 r=P('Energie (pro 100 g): 377 kcal\nFett (pro 100 g): 6,8 g\nZucker pro Portion: 3 g');
 check('Bezug je Zeile, Portionszucker nicht übernommen',[r.n[0],r.n[2],r.n[4],r.notes.some(x=>/Zucker: nur je Portion/.test(x))],[377,6.8,null,true]);
 r=P('Pro 100 g:\nEnergie: 250 kcal\nFett: 10 g\nFett: 12 g\nZucker: 30 g\nKohlenhydrate: 20 g');
 check('Widersprüche gemeldet, Fett nicht geraten',[r.n[2],!!r.flags.f,!!r.flags.sugar,!!r.flags.c],[null,true,true,true]);
 r=P('Je 100 g:\nEnergie: 400 kcal / 1000 kJ\nFett: ca. 5 g\nZucker: Spuren\nSalz: < 0,01 g\nEiweiß: 3–4 g\nWassergehalt: 12 %');
 check('kJ/kcal-Widerspruch, Spanne, Spuren, Höchstwert',[r.n,!!r.flags.kcal,!!r.flags.p,r.notes.length],[[400,null,5,null,null,null,.01,12],true,true,3]);
 r=P('je 100 g\nEnergie 1500 kJ\nFett 10 g');
 check('Nur kJ: umgerechnet und gemeldet',[r.n[0],r.notes.some(x=>/aus 1500 kJ umgerechnet/.test(x))],[359,true]);
 r=P('je 100 g\nEnergie 150 kcal\nFett 10 g\nKohlenhydrate 30 g\nEiweiß 10 g');
 check('Bestehende Energieprüfung (FoodDB.energyCheck) meldet Abweichung',/Abweichung/.test(r.flags.kcal||''),true);
 r=P('Lebensmittel: Testbrot\nNährwerte je 100 g\nEnergie 220 kcal\n1 Scheibe = 45 g\nPackung: 500 g');
 check('Stückgewicht ja, Packungsinhalt nein',[r.portions.map(x=>[x.n,x.g]),r.notes.some(x=>/Packungsangabe/.test(x))],[[['Scheibe',45]],true]);
 r=P('Bezug: 100 g\nEnergie: 40 kcal\nPortion: Glas = 200 ml\nPortion: Scheibe = 20 g');
 check('Einheit in ml bei Bezug 100 g nicht übernommen',[r.portions.map(x=>x.n),r.notes.some(x=>/passt nicht zum Bezug/.test(x))],[['Scheibe'],true]);
 check('Unsinn: nichts erkannt',P('Hallo, das ist ein Text ohne Nährwerte.').recognized,false);
 check('Format-Dokument vorhanden und auswertbar',(()=>{const d=fs.readFileSync(path.join(__dirname,'..','TEXTIMPORT_FORMAT.md'),'utf8');const b=d.match(/```text\n([\s\S]*?)```/);return !!b&&P(b[1]).basisOk&&P(b[1]).values>=7})(),true);

 /* ---------- Bedienung in der App ---------- */
 const d='2024-06-11';
 const before=JSON.stringify(state.doc);
 await go('lebensmittel/neu/'+d+'/mittag');
 check('Taste „Text einfügen“ auch ohne Foto-Zugang',await p.locator('[data-act="txtOpen"]').count(),1);
 await ev(()=>{gutessenToken='0'.repeat(64);render()});
 const order=await ev(()=>{const b=document.querySelector('[data-act="txtOpen"]'),ph=document.querySelector('#labelbtn');return !!ph&&!!(ph.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)&&b.getBoundingClientRect().width>=ph.getBoundingClientRect().width-1});
 check('Unter „Foto machen“/„Aus Fotos wählen“, volle Breite',order,true);
 await p.click('[data-act="txtOpen"]');
 check('Textfeld öffnet sich',await p.locator('#ftxt').isVisible(),true);
 await p.fill('#fkcal','999');
 await p.fill('#ftxt','Hallo ohne Zahlen');await p.click('[data-act="txtApply"]');
 check('Unlesbarer Text überschreibt nichts',[await p.inputValue('#fkcal'),await p.locator('.txtstat.bad').count()],['999',1]);
 await p.fill('#ftxt',FORMAT);await p.click('[data-act="txtApply"]');
 const vals=await ev(()=>['fn','fb','fkcal','ff','fc','fsugar','ffiber','fp','fsalt','fwater','fpo'].map(id=>document.getElementById(id).value).concat(document.querySelector('input[name="unit"]').value));
 check('Felder gefüllt',vals,['Testflocken zart','Testmarke','372','6,7','58,7','0,7','10','13,5','0,02','','Portion 40\nEsslöffel 10','g']);
 check('Nicht gespeichert',[JSON.stringify(state.doc)===before,await ev(()=>Object.values(view.foods).some(f=>f.name==='Testflocken zart'))],[true,false]);
 check('Rückmeldung sichtbar',(await p.locator('.txtstat').innerText()).includes('Nicht im Text, bleibt unbekannt: Wasser'),true);
 // Korrigieren wie gewohnt, Neuzeichnen hält die Werte
 await p.fill('#fsalt','0,03');await ev(()=>render());
 check('Korrektur bleibt nach Neuzeichnen',await p.inputValue('#fsalt'),'0,03');
 // Zweiter Import mit Widerspruch: markiert, alte Importwerte nicht stehen gelassen
 await p.click('[data-act="txtOpen"]');await p.fill('#ftxt','Pro 100 ml:\nEnergie: 40 kcal\nFett: 1 g\nFett: 2 g');await p.click('[data-act="txtApply"]');
 const v2=await ev(()=>({u:document.querySelector('input[name="unit"]').value,f:document.getElementById('ff').value,c:document.getElementById('fc').value,k:document.getElementById('fkcal').value,mark:!!document.querySelector('.txtchk #ff'),name:document.getElementById('fn').value,po:document.getElementById('fpo').value}));
 check('Widerspruch markiert, Werte und Einheiten des vorigen Imports geleert',v2,{u:'ml',f:'',c:'',k:'40',mark:true,name:'Testflocken zart',po:''});
 // Eigene Einheit bleibt bei erneutem Import erhalten
 await p.fill('#fpo','Becher 150');await p.click('[data-act="txtOpen"]');await p.fill('#ftxt','je 100 ml\nEnergie 40 kcal\n1 Glas = 200 ml');await p.click('[data-act="txtApply"]');
 check('Eigene Einheit bleibt, neue kommt dazu',await p.inputValue('#fpo'),'Becher 150\nGlas 200');
 // Speichern erst nach Bestätigung, über die bestehende Prüfung
 await p.click('[data-act="txtOpen"]');await p.fill('#ftxt',FORMAT);await p.click('[data-act="txtApply"]');
 await p.locator('.bottom [data-act="foodSave"]').click();await p.waitForTimeout(150);
 const saved=await ev(()=>Object.values(view.foods).find(f=>f.name==='Testflocken zart'));
 check('Nach Bestätigung gespeichert (acht Werte, Wasser unbekannt)',[saved&&saved.n,saved&&saved.unit,saved&&saved.portions],[[372,13.5,6.7,58.7,.7,10,.02,null],'g',[{n:'Becher',g:150},{n:'Portion',g:40},{n:'Esslöffel',g:10}]]);
 check('Weiter zur Mengenseite wie bisher',await ev(()=>location.hash.startsWith('#/menge/2024-06-11/mittag/')),true);
 // Bestehende Plausibilitätsprüfung beim Speichern greift weiter
 await go('lebensmittel/neu');await p.click('[data-act="txtOpen"]');
 await p.fill('#ftxt','Name: Testwiderspruch\nje 100 g\nEnergie 100 kcal\nKohlenhydrate 10 g\nZucker 20 g');await p.click('[data-act="txtApply"]');
 await p.locator('.bottom [data-act="foodSave"]').click();await p.waitForTimeout(100);
 check('Zucker > KH wird beim Speichern abgelehnt',[await p.locator('#foodform').isVisible(),await ev(()=>Object.values(view.foods).some(f=>f.name==='Testwiderspruch'))],[true,false]);
 // Bearbeiten-Maske unverändert ohne Textimport
 await go('lebensmittel/'+encodeURIComponent(saved.id));
 check('„Werte ändern“ ohne Textimport',await p.locator('[data-act="txtOpen"]').count(),0);
});
