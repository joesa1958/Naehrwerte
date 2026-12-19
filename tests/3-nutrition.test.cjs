const N=require('../nutrition.js');
require('./browser.cjs')('Nährwerte',async({ev,p,state,go,check,entry})=>{
 const d='2024-01-03',click=a=>p.locator('[data-act="'+a+'"]').first().click();
 check('K6 exakte Werte',[N.decimal('0,04'),N.decimal('0.04'),N.decimal(''),N.decimal(0)],[.04,.04,null,0]);
 check('K6 ungültige Zahlen',['-2','abc','5g','1.2.3','Infinity'].every(x=>Number.isNaN(N.decimal(x))));
 check('K6 Zucker über KH',!N.per100([200,0,0,10,12,0,0,0]));
 const n=[200,10,8,22,6,3,.4,50],v=N.entryVals({n,g:125});
 check('Kontrollrechnung',[v.kcal,v.p,v.f,v.c,v.sugar,v.fiber,v.salt,v.foodWater],[250,12.5,10,27.5,7.5,3.75,.5,62.5]);
 check('V2 Untergrenze',N.calculateGoals({profile:{born:new Date().getFullYear()-40,cm:180,pal:1.2,deficit:20,sex:'m'}},70.3).kcal,1640);
 check('W5 GTIN',!!N.gtin('4006381333931')&&!N.gtin('4006381333932')&&N.gtin('04006381333931')===N.gtin('4006381333931'));
 check('W12 Endgewicht',N.portionFraction(200,800,1000),.25);
 check('Z1 Bezugsgröße',N.productRecord({id:'local',n,unit:'ml'}).reference,{amount:100,unit:'ml'});
 await go('schaetzen/'+d+'/mittag');await click('estPick');await click('estEnter');await p.waitForTimeout(100);
 const last=()=>ev(d=>dayEntries(d).at(-1),d),e=await last();
 check('K5 Gericht ohne Wasserangabe',e.n,[850,34,30,110,8,6,4.5,null]);
 await go('eintrag/'+d+'/'+e.id);await p.fill('#qn','Testpizza');await click('quickUpdate');
 check('K5 Änderung erhält acht Werte',(await last()).n,e.n);
 await ev(()=>sync());check('K5 Upload vollständig',state.doc.log.alpha[d].at(-1).n,e.n);
 await go('lebensmittel/neu');const save=()=>p.locator('button[data-act=foodSave]').last().click();
 for(const [id,value] of Object.entries({fn:'Testprodukt',fe:'4006381333931',fkcal:'abc',fsugar:'-5',fsalt:'0,04'}))await p.fill('#'+id,value);
 await save();check('K6 fehlerhafte Eingabe wird abgelehnt',await p.locator('#foodform').isVisible());
 await p.fill('#fkcal','230');await p.fill('#fsugar','2');await save();
 const food=()=>ev(()=>Object.values(view.foods).find(f=>f.name==='Testprodukt'));
 const f=await food();check('K6 unbekannt und Null unterschieden',f.n,[230,null,null,null,2,null,.04,null]);
 await go('lebensmittel/neu');await p.fill('#fn','Duplikat');await p.fill('#fkcal','10');await p.fill('#fe',f.ean);await save();
 check('W5 gleiche EAN blockiert',await p.locator('#foodform').isVisible());
 await go('lebensmittel/'+f.id);await p.fill('#fe','');await save();
 check('W5 Nummer entfernt',(await food()).ean,'');check('K6 Salz erhalten',(await food()).n[6],.04);
 check('K7 Honig, Knäckebrot und Mayonnaise',await ev(async()=>{
   await loadBls();return ['Blütenhonig (Nektarhonig)','Roggenvollkornknäckebrot mit Milch','Mayonnaise mit Zitronensaft'].map(name=>{
     const x=BLS.find(x=>x.name===name),f=blsFood('bls-'+x.code);return [f.unit,entryVals({...f,g:100}).foodWater]
   })
 }),[['g',18.6],['g',6],['g',16.5]]);
 check('K7 Getränkemenge',N.entryVals({unit:'ml',g:250,n}).fluid,.25);
 check('W4 Vorschau Apfel',await ev(()=>{const f=foodAny('bls-F110100');return previewRows('2022-01-01',f,100,null).includes('→ <b style="color:'+textColor(barColor('sugar',5.25,goalsOf().sugar))+'">5</b>')}));
 check('W6 OFF kleine Werte und Leerfelder',await ev(()=>offToFood({code:'4006381333931',quantity:'200 ml',nutriments:{'energy-kcal_100g':42,salt_100g:.04}}).n),[42,null,null,null,null,null,.04,null]);
 check('W6 fehlende Energie',await ev(()=>offToFood({code:'4006381333931',nutriments:{}})),null);
 check('W5 falsches Produkt abgelehnt',await ev(async()=>{
   const save=fetch;window.fetch=async()=>Response.json({status:1,product:{code:'12345670'}});
   try{await offProduct('4006381333931');return false}catch{return true}finally{window.fetch=save}
 }));
 check('W12 Viertelstück ohne Rundung',await ev(e=>{const x=comboEntries({items:[{...e,g:45.5,u:'Stück',q:1}]},'abend',.25)[0];return [x.q,x.g,fmtQ(x.q)]},entry()),[.25,11.375,'0,25']);
}).catch(e=>{console.error(e);process.exitCode=1});
