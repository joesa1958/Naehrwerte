// V61: Gelöschte Einträge wiederherstellen („Rückgängig“ und „Zuletzt gelöscht“). Nur synthetische Testdaten aus tests/data.
require('./browser.cjs')('Wiederherstellen',async({p,go,ev,check,state,url,ready})=>{
 const D='2026-12-11',D0='2026-12-10';
 const log=(day,pp='alpha')=>(state.doc.log[pp]||{})[day]||[];
 const ids=(day,pp='alpha')=>log(day,pp).map(e=>e.id);
 const find=(day,id,pp='alpha')=>log(day,pp).find(e=>e.id===id);
 const trash=(pp='alpha')=>(state.doc.trash?.[pp]||[]).map(x=>x.e.id);
 const flush=()=>ev(async()=>{clearTimeout(syncTimer);await sync()});
 const settle=()=>p.waitForFunction(()=>!syncing&&!store.pending.length&&store.status==='ok');
 const snapshot=()=>JSON.parse(JSON.stringify(state.doc));
 const original=snapshot(),beta=JSON.stringify(original.log.beta);
 const kcal=d=>ev(d=>Math.round(sumVals(dayEntries(d)).kcal*10)/10,d);
 const clickAct=(act,id)=>ev(([act,id])=>document.querySelector(`.swipe[data-id="${CSS.escape(id)}"] [data-act="${act}"]`).click(),[act,id]);
 const toastText=()=>ev(()=>document.querySelector('#toast.show')?.textContent.trim()||'');
 const undo=()=>ev(()=>document.querySelector('#toast [data-act=undoDel]').click());
 const kcal0=await kcal(D);

 // 1. Rückgängig direkt nach dem Löschen (Wischen)
 await go('tag/'+D);
 await clickAct('swDel','b4');
 check('Eintrag gelöscht',await ev(d=>dayEntries(d).some(e=>e.id==='b4'),D),false);
 check('Meldung mit Rückgängig',await toastText(),'Gelöscht Rückgängig');
 check('Tagesbilanz ohne Eintrag',await kcal(D)<kcal0);
 await undo();
 check('Rückgängig stellt sofort wieder her',await ev(d=>dayEntries(d).map(e=>e.id),D),original.log.alpha[D].map(e=>e.id));
 check('Meldung Wiederhergestellt',await toastText(),'Wiederhergestellt');
 await flush();await settle();
 check('Dropbox: Tag wieder vollständig und gleich',JSON.stringify(state.doc.log.alpha[D]),JSON.stringify(original.log.alpha[D]));
 check('Nach Rückgängig nicht mehr in „Zuletzt gelöscht“',trash(),[]);
 check('Tagesbilanz wie vorher',await kcal(D),kcal0);
 check('Lebensmittel-Statistik unverändert',JSON.stringify(state.doc.foods),JSON.stringify(original.foods));

 // 2. Rückgängig ist zeitlich begrenzt
 await clickAct('swDel','b6');
 await ev(()=>{undoDel.until=Date.now()-1});
 await undo();
 check('Nach Ablauf kein Rückgängig',await ev(d=>dayEntries(d).some(e=>e.id==='b6'),D),false);
 check('Meldung verschwindet von selbst',await p.waitForFunction(()=>!document.querySelector('#toast.show'),null,{timeout:9000}).then(()=>true));
 await flush();await settle();
 check('Gelöschter Eintrag in „Zuletzt gelöscht“ (Dropbox)',trash(),['b6']);
 const t0=state.doc.trash.alpha[0];
 check('Löschhistorie: Datum, Position, Zeitpunkt, vollständiger Eintrag',{day:t0.day,i:t0.i,at:typeof t0.at,e:t0.e},{day:D,i:5,at:'string',e:original.log.alpha[D].find(e=>e.id==='b6')});

 // 3. Wiederherstellen aus den Einstellungen
 await go('einstellungen');
 check('Bereich „Zuletzt gelöscht“',await p.locator('#trash .grouptitle').innerText(),'ZULETZT GELÖSCHT · TEST A');
 check('Anzeige mit Datum, Mahlzeit, Menge',await p.locator('#trash .trashrow .liststat').first().innerText(),await ev(d=>dayShort(d),D)+' · Mittag · 1 Stück · 80 g');
 await ev(()=>{const b=document.querySelector('[data-act=trashRestore][data-id=b6]');b.click();b.click();});
 check('Liste danach leer',await p.locator('#trash .para').innerText(),'Keine gelöschten Einträge.');
 await flush();await settle();
 check('Wiederhergestellt am ursprünglichen Tag und an alter Stelle',ids(D),original.log.alpha[D].map(e=>e.id));
 check('Alle Felder gleich (Mahlzeit, Menge, Einheit, acht Werte, Quelle)',find(D,'b6'),original.log.alpha[D].find(e=>e.id==='b6'));
 check('Doppeltes Tippen ergibt keinen doppelten Eintrag',log(D).filter(e=>e.id==='b6').length,1);
 check('Aus Löschhistorie entfernt',trash(),[]);

 // 4. Ganzes Gericht löschen und rückgängig machen
 await go('tag/'+D);
 await clickAct('swDel','g:g1');
 check('Gericht gelöscht',await ev(d=>dayEntries(d).filter(e=>e.grp==='g1').length,D),0);
 await undo();
 await flush();await settle();
 check('Gericht mit beiden Bestandteilen zurück',JSON.stringify(state.doc.log.alpha[D]),JSON.stringify(original.log.alpha[D]));

 // 5. Tag leeren, rückgängig, erneut leeren: höchstens fünf je Person
 await p.locator('[data-act=dayDelAsk]').click();await p.locator('[data-act=dayDelYes]').click();
 check('Tag geleert, Meldung',await toastText(),'11 Einträge gelöscht Rückgängig');
 await undo();
 await flush();await settle();
 check('Alle 11 in alter Reihenfolge zurück',JSON.stringify(state.doc.log.alpha[D]),JSON.stringify(original.log.alpha[D]));
 check('Löschhistorie leer',trash(),[]);
 await p.locator('[data-act=dayDelAsk]').click();await p.locator('[data-act=dayDelYes]').click();
 await flush();await settle();
 check('Tag leer',log(D),[]);
 check('Nur die letzten fünf, neueste zuerst',trash(),['b11','b10','b9','b8','b7']);
 check('Profil Beta unberührt',JSON.stringify(state.doc.log.beta),beta);
 check('Beta hat keine Löschhistorie','beta' in state.doc.trash,false);

 // 6. Dauerhaft: nach Neustart und von Dropbox gelesen
 await p.evaluate(()=>localStorage.clear());
 await p.goto(url);await ready();
 await go('einstellungen');
 check('Nach Neustart aus Dropbox vorhanden',await p.locator('#trash [data-act=trashRestore]').evaluateAll(b=>b.map(x=>x.dataset.id)),['b11','b10','b9','b8','b7']);

 // 7. Personentrennung
 await ev(()=>document.querySelector('[data-act=who][data-id=beta]').click());
 check('Beta sieht nichts von Alpha',await p.locator('#trash .para').innerText(),'Keine gelöschten Einträge.');
 check('Wiederherstellen für andere Person abgelehnt',await ev(d=>{const x=view.trash.alpha[0];return restoreEntries('alpha',d,[x])},D),0);
 await go('tag/'+D);
 await clickAct('swDel','a1');
 await flush();await settle();
 check('Beta: eigene Löschhistorie',trash('beta'),['a1']);
 check('Alpha unverändert',trash(),['b11','b10','b9','b8','b7']);
 await undo().catch(()=>{});
 await ev(()=>document.querySelector('[data-act=who][data-id=alpha]')?.click());
 await ev(()=>chooseProfile('alpha'));

 // 8. Zwei Geräte: anderswo bereits wiederhergestellt → kein Doppel
 await go('einstellungen');
 const remote=snapshot(),b7=remote.trash.alpha.find(x=>x.e.id==='b7');
 remote.log.alpha[D]=[b7.e];remote.trash.alpha=remote.trash.alpha.filter(x=>x.e.id!=='b7');
 state.doc=remote;state.rev++;
 await ev(()=>document.querySelector('[data-act=trashRestore][data-id=b7]').click());
 await flush();await settle();
 check('Gleichzeitige Wiederherstellung: genau einmal',log(D).filter(e=>e.id==='b7').length,1);
 check('Kein Konflikt, kein Fehler',await ev(()=>[store.status,!!store.blocked]),['ok',false]);
 check('b7 nicht mehr in der Löschhistorie',trash().includes('b7'),false);

 // 9. Datensicherung enthält die Löschhistorie
 check('Verschlüsselte Sicherung enthält „Zuletzt gelöscht“',await ev(async()=>{const s=await Journal.seal(view,'pruefpasswort-61',store.owner);return (await Journal.open(s,'pruefpasswort-61',store.owner)).trash.alpha.map(x=>x.e.id)}),['b11','b10','b9','b8']);
 check('Datenprüfung lehnt fremde Person ab',await ev(()=>{try{Journal.validate({...view,trash:{gamma:[]}});return 'ok'}catch(e){return 'abgelehnt'}}),'abgelehnt');

 // 10. Zeitraum aktualisiert sich
 await go('tag/'+D);
 await ev(()=>{location.hash='#/einstellungen'});await p.waitForSelector('#trash');
 for(const id of ['b11','b10','b9','b8'])await ev(id=>document.querySelector(`[data-act=trashRestore][data-id="${id}"]`).click(),id);
 await flush();await settle();
 check('Alle zurück, Tag vollständig sortiert',[...ids(D)].sort(),['b10','b11','b7','b8','b9']);
 check('Werte unverändert',['b7','b8','b9','b10','b11'].every(id=>JSON.stringify(find(D,id))===JSON.stringify(original.log.alpha[D].find(e=>e.id===id))));
 check('Zeitraum D0–D enthält wiederhergestellte Einträge',await ev(([a,b])=>{let s=0;for(let d=a;d<=b;d=dadd(d,1))s+=dayEntries(d).length;return s},[D0,D]),7);
});
