// V62: „Wie gestern“ mit Auswahl einzelner Lebensmittel. Nur synthetische Testdaten aus tests/data.
require('./browser.cjs')('Wie gestern',async({p,go,ev,check,state})=>{
 const Y='2026-12-11',D='2026-12-12';
 const log=(day,pp='alpha')=>(state.doc.log[pp]||{})[day]||[];
 const flush=()=>ev(async()=>{clearTimeout(syncTimer);await sync()});
 const settle=()=>p.waitForFunction(()=>!syncing&&!store.pending.length&&store.status==='ok');
 const original=JSON.parse(JSON.stringify(state.doc));
 const strip=e=>{const x={...e};delete x.id;return x};
 const box=()=>p.locator('.likey');
 const sum=()=>p.locator('.likeysum').innerText();
 const go1=()=>p.locator('[data-act=likeYGo]').innerText();
 const kc=ids=>ev(([Y,ids])=>Math.round(sumVals(dayEntries(Y).filter(e=>ids.includes(e.id))).kcal),[Y,ids]);

 await go('tag/'+D);
 const btn=p.locator('.mealcard:has(.mname:text("Mittag")) [data-act=likeYesterday]');
 check('Taste „Wie gestern“ wie bisher',(await btn.innerText()).startsWith('Wie gestern: Roggenmischbrot, Gouda'));
 await btn.click();
 check('Auswahl öffnet sich, nichts gespeichert',[await box().count(),JSON.stringify(state.doc)===JSON.stringify(original),await ev(d=>dayEntries(d).length,D)],[1,true,0]);
 check('Alle Lebensmittel der Mahlzeit',await p.locator('.likeyrow .fname').allInnerTexts(),['Roggenmischbrot','Gouda 48 % Fett i. Tr.','Tomate roh']);
 check('Menge und Einheit',await p.locator('.likeyrow .liststat').allInnerTexts(),['2 Scheibe · 90 g','2 Scheibe · 40 g','1 Stück · 80 g']);
 check('Kalorien je Lebensmittel',await p.locator('.likeyrow .kcal').allInnerTexts(),['196','152','18']);
 check('Standardmäßig alle ausgewählt',await p.locator('.likeyrow input').evaluateAll(x=>x.map(i=>i.checked)),[true,true,true]);
 const all=await kc(['b4','b5','b6']);
 check('Anzahl und Summe',await sum(),`3 von 3 ausgewählt · ${all} kcal`);
 await p.locator('.likeyrow input[data-id=b5]').click();
 const two=await kc(['b4','b6']);
 check('Abwählen aktualisiert sofort',[await sum(),await go1()],[`2 von 3 ausgewählt · ${two} kcal`,`2 übernehmen`]);
 await p.locator('[data-act=likeYNone]').click();
 check('Alle abwählen',[await sum(),await p.locator('[data-act=likeYGo]').isDisabled()],['0 von 3 ausgewählt · 0 kcal',true]);
 await p.locator('[data-act=likeYAll]').click();
 check('Alle auswählen',await sum(),`3 von 3 ausgewählt · ${all} kcal`);
 await p.locator('.likeyrow:has(input[data-id=b5]) .fname').click(); // Tipp auf den Namen schaltet ebenfalls um
 check('Tipp auf Zeile wählt ab',await sum(),`2 von 3 ausgewählt · ${two} kcal`);
 await ev(()=>{const b=document.querySelector('[data-act=likeYGo]');b.click();b.click();});
 await flush();await settle();
 const got=log(D);
 check('Genau die zwei gewählten, auch bei Doppeltipp',got.map(e=>e.name),['Roggenmischbrot','Tomate roh']);
 check('Vollständige Kopie (Werte, Einheit, Teilmenge, Quelle)',got.map(strip),original.log.alpha[Y].filter(e=>['b4','b6'].includes(e.id)).map(strip));
 check('Eigene neue Kennungen',got.every(e=>!['b4','b6'].includes(e.id))&&got[0].id!==got[1].id);
 check('Vortag unverändert',JSON.stringify(state.doc.log.alpha[Y]),JSON.stringify(original.log.alpha[Y]));
 check('Andere Person unverändert',JSON.stringify(state.doc.log.beta),JSON.stringify(original.log.beta));
 check('Tagesbilanz',await ev(d=>Math.round(sumVals(dayEntries(d)).kcal),D),two);
 check('Mahlzeit belegt: keine zweite Übernahme angeboten',await btn.count(),0);
 check('Mehrfachaufruf ohne Auswahl wirkungslos',await ev(()=>{document.body.insertAdjacentHTML('beforeend','<button id=x data-act=likeYGo></button>');document.getElementById('x').click();document.getElementById('x').remove();return dayEntries('2026-12-12').length}),2);

 // Abbrechen
 const ab=p.locator('.mealcard:has(.mname:text("Abend")) [data-act=likeYesterday]');
 await ab.click();
 check('Gericht-Bestandteile einzeln aufgeführt',await p.locator('.likeyrow .liststat').allInnerTexts().then(x=>x.filter(t=>t.startsWith('Joghurt mit Apfel')).length),2);
 await p.locator('[data-act=likeYNo]').click();
 check('Abbrechen speichert nichts',[await box().count(),await ev(d=>dayEntries(d).length,D)],[0,2]);
 // Personenwechsel schließt die Auswahl
 await ab.click();
 await ev(()=>chooseProfile('beta'));await ev(()=>render());
 check('Personenwechsel schließt Auswahl',await box().count(),0);
 await ev(()=>chooseProfile('alpha'));await ev(()=>render());
 // Ganzes Gericht übernehmen
 await p.waitForTimeout(500);await ab.click();await p.locator('[data-act=likeYGo]').click();
 await flush();await settle();
 check('Abend mit Gericht übernommen, Gerichtsangaben erhalten',log(D).filter(e=>e.meal==='abend').map(strip),original.log.alpha[Y].filter(e=>e.meal==='abend').map(strip));
 check('Gericht erscheint wieder als ein Gericht',await ev(d=>groupItems(dayEntries(d).filter(e=>e.meal==='abend')).filter(x=>x.items).length,D),1);
});
