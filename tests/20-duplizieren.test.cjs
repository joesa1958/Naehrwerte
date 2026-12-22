// V60: Einträge duplizieren (Wischmenü, bestehende Eingabemaske). Nur synthetische Testdaten aus tests/data.
require('./browser.cjs')('Duplizieren',async({p,go,ev,check,state})=>{
 const D='2026-12-11',D0='2026-12-10';
 const today=await ev(()=>dkey()),yesterday=await ev(()=>dadd(dkey(),-1));
 const log=(day,pp='alpha')=>(state.doc.log[pp]||{})[day]||[];
 const find=(day,id,pp='alpha')=>log(day,pp).find(e=>e.id===id);
 const flush=()=>ev(async()=>{clearTimeout(syncTimer);await sync()});
 const settle=()=>p.waitForFunction(()=>!syncing&&!store.pending.length&&store.status==='ok');
 const snapshot=()=>JSON.parse(JSON.stringify(state.doc));
 const beta=JSON.stringify(state.doc.log.beta);
 const strip=e=>{const x={...e};delete x.id;return x};
 // Wischen wie auf dem iPhone: Touch-Ereignisse auf der Zeile
 const swipeOpen=id=>ev(async id=>{
  const s=document.querySelector(`.swipe[data-id="${CSS.escape(id)}"]`),row=s.lastElementChild,r=row.getBoundingClientRect(),y=r.top+r.height/2;
  // WebKit auf dem Rechner kann Touch nicht selbst erzeugen: gleiche Angaben an ein einfaches Ereignis hängen
  let real=true;try{new Touch({identifier:1,target:row})}catch{real=false}
  const t=(x)=>real?new Touch({identifier:1,target:row,clientX:x,clientY:y}):{identifier:1,target:row,clientX:x,clientY:y};
  const fire=(type,x)=>{const o={touches:type==='touchend'?[]:[t(x)],changedTouches:[t(x)]};return row.dispatchEvent(real?new TouchEvent(type,{bubbles:true,cancelable:true,...o}):Object.assign(new Event(type,{bubbles:true,cancelable:true}),o))};
  fire('touchstart',r.right-20);
  for(let i=1;i<=10;i++){fire('touchmove',r.right-20-i*25);await new Promise(f=>setTimeout(f,16));}
  fire('touchend',r.right-270);
  await new Promise(f=>setTimeout(f,250));
  return {open:s.classList.contains('open'),x:new DOMMatrix(getComputedStyle(row).transform).m41};
 },id);
 const swButtons=id=>ev(id=>[...document.querySelector(`.swipe[data-id="${CSS.escape(id)}"] .swact`).children].map(b=>(b.querySelector("span")||b).textContent.trim()),id);
 const clickAct=(act,id)=>ev(([act,id])=>document.querySelector(`.swipe[data-id="${CSS.escape(id)}"] [data-act="${act}"]`).click(),[act,id]);

 // 1. Wischmenü
 await go('tag/'+D);
 check('Einzelner Eintrag: vier Aktionen',await swButtons('b4'),['Mahlzeit','Tag','Duplizieren','Löschen']);
 check('Duplizieren mit Symbol',await ev(()=>!!document.querySelector('.swipe[data-id="b4"] [data-act=swDup] svg')));
 check('Ganzes Gericht: bisherige drei Aktionen',await swButtons('g:g1'),['Mahlzeit','Tag','Löschen']);
 const sw=await swipeOpen('b4');
 check('Wischen öffnet vier Tasten vollständig',sw,{open:true,x:-312});
 const sw3=await swipeOpen('g:g1');
 check('Wischen bei Gericht unverändert',sw3,{open:true,x:-232});

 // 2. Maske öffnen
 const before=snapshot();
 await swipeOpen('b4');await clickAct('swDup','b4');
 await p.waitForSelector('.duptarget');
 check('Adresse der Duplikatmaske',await ev(()=>location.hash),'#/duplikat/'+D+'/b4');
 check('Überschrift',await p.locator('header h1').innerText(),'Eintrag duplizieren');
 check('Lebensmittelname sichtbar',await p.locator('.dupname').innerText(),'Roggenmischbrot');
 check('Datum standardmäßig heute',await p.locator('.duptarget input[type=date]').inputValue(),today);
 check('Zielmahlzeit oben und vorbelegt mit Original',await ev(()=>document.querySelector('header .duptarget .wscroll').dataset.cur),'mittag');
 check('Keine zweite Mahlzeitwahl unten',await ev(()=>document.querySelectorAll('.wscroll').length),1);
 check('Ursprüngliche Einheit gewählt',await ev(()=>document.querySelector('.unitbtn.on')?.dataset.u),'Scheibe');
 check('Anzahl und Gramm übernommen',await p.locator('.cval').innerText(),'2\nScheibe · 90 g');
 check('Schaltfläche',await p.locator('.bottom .primary').innerText(),'Duplikat speichern · 196 kcal');
 check('Kein Löschen in der Duplikatmaske',await ev(()=>!document.querySelector('[data-act=delAsk]')));
 check('Nichts gespeichert ohne Bestätigung',JSON.stringify(state.doc),JSON.stringify(before));

 // 3. Speichern mit geänderter Mahlzeit und Menge
 await ev(()=>document.querySelector('.duptarget [data-act=wheelPick][data-meal=abend]').click());
 await p.locator('[data-act=step][data-dir="1"]').click();
 check('Menge in Portionen geändert',await p.locator('.cval').innerText(),'2½\nScheibe · 112,5 g');
 await p.locator('[data-act=dupSave]').click();
 await flush();await settle();
 check('Zurück zum Zieltag',await ev(t=>location.hash===dayHref(t),today));
 const d1=log(today).filter(e=>e.name==='Roggenmischbrot');
 check('Genau ein Duplikat',d1.length,1);
 check('Duplikat übernimmt alle Angaben, Mahlzeit und Menge wie gewählt',strip(d1[0]),{...strip(find(D,'b4')),meal:'abend',g:112.5,q:2.5});
 check('Eigene Kennung',d1[0].id!=='b4'&&typeof d1[0].id==='string');
 check('Original unverändert',JSON.stringify(state.doc.log.alpha[D]),JSON.stringify(before.log.alpha[D]));
 check('Profil B unverändert',JSON.stringify(state.doc.log.beta),beta);
 check('Tagesbilanz enthält das Duplikat',await ev(t=>Math.round(sumVals(dayEntries(t)).kcal*10)/10,today),Math.round(218*1.125*10)/10);

 // Vorschau „Danach“: beim Duplizieren eines heutigen Eintrags zählt das Original weiter mit, beim Bearbeiten nicht
 await go('duplikat/'+today+'/'+d1[0].id);
 const pv=()=>p.locator('.preview .prow .pval').first().innerText();
 check('Vorschau Duplikat: Original bleibt in der Summe',await pv(),'245 → 491');
 await go('eintrag/'+today+'/'+d1[0].id);
 check('Vorschau Bearbeiten unverändert',await pv(),'0 → 245');
 // 4. Ganzer Ablauf mit Datum gestern, doppeltes Tippen speichert nur einmal
 await go('duplikat/'+D+'/b1');
 await p.locator('.duptarget input[type=date]').fill(yesterday);
 await ev(()=>{const b=document.querySelector('[data-act=dupSave]');b.click();b.click();});
 await flush();await settle();
 check('Gestern genau einmal',log(yesterday).filter(e=>e.name==='Hafer Flocken').length,1);
 check('Duplikat mit Portion wie Original',strip(log(yesterday).find(e=>e.name==='Hafer Flocken')),strip(find(D,'b1')));
 check('Original b1 unverändert',find(D,'b1'),before.log.alpha[D].find(e=>e.id==='b1'));

 // 5. Werte ändern aus der Duplikatmaske
 const c2=JSON.stringify(find(D0,'c2'));
 await go('duplikat/'+D0+'/c2');
 await ev(()=>document.querySelector('.duptarget [data-act=wheelPick][data-meal=nachmittag]').click());
 await p.locator('[data-act=step][data-dir="1"]').click();
 check('Werte ändern verfügbar',await p.locator('a.textbtn',{hasText:'Werte ändern'}).count(),1);
 await p.locator('a.textbtn',{hasText:'Werte ändern'}).click();
 await p.waitForSelector('#fkcal');
 await p.locator('#fkcal').fill('400');
 await p.locator('.bottom [data-act=foodSave]').click();
 await p.waitForSelector('.duptarget');
 check('Zurück in der Duplikatmaske',await ev(()=>location.hash),'#/duplikat/'+D0+'/c2');
 check('Mahlzeit nach Werte ändern erhalten',await ev(()=>document.querySelector('.duptarget .wscroll').dataset.cur),'nachmittag');
 check('Menge nach Werte ändern erhalten',await p.locator('.cval').innerText(),'1½\nRiegel · 67,5 g');
 check('Korrigierte Werte in der Maske',await p.locator('.bottom .primary').innerText(),'Duplikat speichern · 270 kcal');
 await p.locator('[data-act=dupSave]').click();await flush();await settle();
 const d2=log(today).find(e=>e.name==='Müsliriegel (Beispiel)');
 check('Duplikat mit korrigierten Werten',[d2.meal,d2.u,d2.q,d2.g,d2.n[0]],['nachmittag','Riegel',1.5,67.5,400]);
 check('Original mit alten Werten unverändert',JSON.stringify(find(D0,'c2')),c2);
 check('Korrektur am Lebensmittel gespeichert',[state.doc.foods['f-beispiel1'].n[0],state.doc.foods['f-beispiel1'].corrected],[400,true]);

 // 6. Teil eines Gerichts: eigenständiger Eintrag, Gericht bleibt
 await go('duplikat/'+D+'/b10');
 check('Becher übernommen',await ev(()=>document.querySelector('.unitbtn.on')?.dataset.u),'Becher');
 await p.locator('[data-act=dupSave]').click();await flush();await settle();
 const d3=log(today).find(e=>e.name==='Naturjoghurt (Beispielprodukt)');
 check('Ohne Gerichtszuordnung',['grp','grpName','grpAmt','grpQ'].some(k=>k in d3),false);
 check('Gericht unverändert',log(D).filter(e=>e.grp==='g1').map(e=>e.id),['b10','b11']);

 // 7. Geschätzter Eintrag: Schätzmaske
 await go('duplikat/'+D+'/b9');
 check('Schätzmaske mit Überschrift',[await p.locator('header h1').innerText(),await p.locator('#qn').inputValue(),await p.locator('#qk').inputValue()],['Eintrag duplizieren','Pizza (geschätzt)','850']);
 check('Schaltfläche Schätzung',await p.locator('.bottom .primary').innerText(),'Duplikat speichern');
 await p.locator('#qk').fill('425');
 await p.locator('[data-act=quickDup]').click();await flush();await settle();
 const d4=log(today).find(e=>e.name==='Pizza (geschätzt)');
 check('Schätzung als eigener Eintrag, übrige Werte erhalten',strip(d4),{...strip(find(D,'b9')),n:[425,32,30,105,8,6,4.5,0]});
 check('Original-Schätzung unverändert',find(D,'b9').n[0],850);

 // 8. Foto-Eintrag: Name und acht Werte änderbar
 await ev(async d=>{commit({t:'add',p:'alpha',day:d,e:{id:'ph1',meal:'mittag',food:null,name:'Reis (Foto)',g:200,u:'g',q:null,unit:'g',n:[130,2.7,0.3,28,0.1,0.4,0,68],photo:true,grp:'f-x',grpName:'Teller'}},true);clearTimeout(syncTimer);await sync()},D);
 await go('duplikat/'+D+'/ph1');
 check('Foto-Felder vorhanden',await ev(()=>document.querySelectorAll('.photoEntryN').length),8);
 await p.locator('#photoEntryName').fill('Reis (Foto) Kopie');
 await p.locator('#grams').fill('100');
 await p.locator('[data-act=dupSave]').click();await flush();await settle();
 const d5=log(today).find(e=>e.name==='Reis (Foto) Kopie');
 check('Foto-Duplikat',[d5.photo,d5.g,d5.n[0],d5.food],[true,100,130,null]);
 check('Foto-Original unverändert',[find(D,'ph1').name,find(D,'ph1').g],['Reis (Foto)',200]);

 // 9. Abbrechen speichert nichts
 const n0=log(today).length;
 await go('duplikat/'+D+'/b2');await go('tag/'+today);await flush();
 check('Zurück ohne Speichern',log(today).length,n0);

 // 10. Bestehende Wischfunktionen und Bearbeiten unverändert
 await go('tag/'+D);
 await swipeOpen('b6');
 await ev(()=>{const s=document.querySelector('.swipe[data-id="b6"] [data-act=swMeal]');s.value='abend';s.dispatchEvent(new Event('change',{bubbles:true}))});
 await flush();await settle();
 check('Mahlzeit per Wischen',find(D,'b6').meal,'abend');
 await go('tag/'+D);await swipeOpen('b6');
 await ev(d=>{const s=document.querySelector('.swipe[data-id="b6"] [data-act=swDay]');s.value=d;s.dispatchEvent(new Event('change',{bubbles:true}))},D0);
 await flush();await settle();
 check('Tag per Wischen',[!!find(D,'b6'),!!find(D0,'b6')],[false,true]);
 await go('tag/'+D0);await swipeOpen('b6');await clickAct('swDel','b6');await flush();await settle();
 check('Löschen per Wischen',!!find(D0,'b6'),false);
 await go('eintrag/'+D+'/b5');
 check('Bearbeiten weiter mit Speichern',(await p.locator('.bottom .primary').innerText()).startsWith('Speichern · '));
 check('Bearbeiten ohne Duplikat-Titel',await p.locator('header h1').innerText(),'Gouda 48 % Fett i. Tr.');
 await p.locator('[data-act=step][data-dir="1"]').click();
 await p.locator('[data-act=saveEntry]').click();await flush();await settle();
 check('Bearbeiten ändert nur das Original',[find(D,'b5').q,find(D,'b5').id,log(today).filter(e=>e.name.startsWith('Gouda')).length],[2.5,'b5',0]);
 check('Profil B am Ende unverändert',JSON.stringify(state.doc.log.beta),beta);
},{seed:{refresh:'mock',who:'alpha'}}).catch(e=>{console.error(e);process.exitCode=1});
