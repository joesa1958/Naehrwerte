// Grundrezepte mit Varianten ausblenden (V81). Nur synthetische Rezepte, Aufbau wie GutKochen V80 (varianten.js): Grundrezept mit
// recipe.varianten und je Variante ein fertiges Rezept „<id>~<Variante>“ mit varVon.
const run=require('./browser.cjs');
const K=['kcal','e','f','kh','z','b','s','w'],port=a=>({port:Object.fromEntries(K.map((k,i)=>[k,a[i]])),gPort:200});
const A=[400,22,14,46,8,7,1.2,120],B=[300,30,9,20,6,5,1.6,150],G=[250,10,8,30,4,6,.4,110],day='2024-01-03';
const gem=['100 g Linsen','100 g Kichererbsen'];
function datei({varianten=true,abgeleitet=varianten}={}) {
  const v=[{id:'a',name:'Feta',ingredients:['50 g Feta'],nutrition:port(A)},{id:'b',name:'Tofu',ingredients:['80 g Tofu']}];
  const ab=(x,n)=>({id:'bowl~'+x.id,varVon:'bowl',varF:1,name:'Linsen-Bowl – Var. '+x.id.toUpperCase()+' – '+x.name,kind:'',serves:2,ingredients:[...gem,'Zutaten Var. '+x.id.toUpperCase()+':',...x.ingredients],steps:[],
    ...(n?{nutrition:port(n),nutritionBasis:{serves:2,ingredients:[...gem,'Zutaten Var. '+x.id.toUpperCase()+':',...x.ingredients]}}:{})});
  const r={
    bowl:{id:'bowl',name:'Linsen-Bowl',serves:2,ingredients:gem,steps:[],...(varianten?{varianten:v,nutrition:null,nutritionBasis:null}:{varianten:null,vorVarianten:null,nutrition:port(G),nutritionBasis:{serves:2,ingredients:gem}})},
    salat:{id:'salat',name:'Bowl-Salat',serves:1,ingredients:['1 Gurke'],steps:[],nutrition:port(B)},
    ohne:{id:'ohne',name:'Bowl ohne Werte',serves:1,ingredients:['1 Apfel'],steps:[]},
    leer:{id:'leer',name:'Bowl leere Liste',serves:1,ingredients:['1 Birne'],steps:[],varianten:[]},
    name:{id:'name',name:'Linsen-Bowl – Var. C',serves:1,ingredients:['1 Kiwi'],steps:[]},
    notiz:{id:'notiz',name:'Bowl-Notiz',kind:'notiz',ingredients:['x'],steps:[]}};
  if(abgeleitet){r['bowl~a']=ab(v[0],A);r['bowl~b']=ab(v[1],B);}
  return JSON.stringify({v:1,recipes:r});
}
const ROT={id:'altgrund',meal:'abend',food:null,g:null,est:true,name:'Linsen-Bowl · 1 Port.',n:G};
run('Rezeptvarianten',async({state,go,ev,check,p})=>{
  const IDS=['leer','ohne','salat','name'],mitVar=['bowl~a','bowl~b',...IDS].sort();
  state.health['/rezepte.json']=datei();
  await ev(([d,e])=>commit({t:'add',p:'alpha',day:d,e}),[day,ROT]);await ev(()=>sync());
  const alt=()=>JSON.stringify(state.doc.log.alpha[day].filter(e=>e.id==='altgrund')),alt0=alt();
  const liste=sel=>ev(s=>[...document.querySelectorAll(s+' a[href^="#/rezept/"]')].map(a=>decodeURIComponent(a.getAttribute('href').split('/').pop())).sort(),sel);
  const oeffnen=async()=>{await go('tag/'+day);await go('rezepte/'+day+'/mittag');await p.locator('#rq').fill('');await p.locator('#rzlist a').first().waitFor();};
  const suche=async t=>{await go('tag/'+day);await go('neu/'+day+'/mittag');await p.locator('#q').fill(t);await p.waitForTimeout(400);await p.waitForFunction(()=>rezepte&&document.querySelector('a[href^="#/rezept/"]'));};
  await oeffnen();
  check('Liste: nur Varianten und Rezepte ohne Varianten',await liste('#rzlist'),mitVar);
  await p.locator('#rq').fill('Linsen');await p.waitForTimeout(80);
  check('Suche in GutKochen ohne Grundrezept',await liste('#rzlist'),['bowl~a','bowl~b','name'].sort());
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/v81-gutkochen.png'});
  await suche('Bowl');
  check('Gemeinsame Suche ohne Grundrezept',await liste('#app'),mitVar);
  if(process.env.SHOTS){await p.evaluate(()=>document.activeElement.blur());await p.screenshot({path:process.env.SHOTS+'/v81-suche.png'});}
  await go('rezept/'+day+'/mittag/bowl');await p.getByText('Nicht gefunden').waitFor();
  check('Grundrezept auch über alten Link nicht einzutragen',await p.locator('[data-act=rzPortEnter],[data-act=rzIngredients],[data-act=rzEnter]').count(),0);

  const vorher=await ev(d=>sumVals(dayEntries(d)),day),eintragen=async(id,menge)=>{
    await oeffnen();await p.locator('#rzlist a[href$="/'+encodeURIComponent(id)+'"]').click();await p.locator('#rzPortions').fill(menge);await p.locator('[data-act=rzPortEnter]').click();await ev(()=>sync());return state.doc.log.alpha[day].at(-1);};
  const a=await eintragen('bowl~a','1,5');
  check('Variante A: acht Nährwerte',a.n,A.map(x=>x*1.5));check('Variante A: Name',a.name,'Linsen-Bowl – Var. A – Feta · 1,5 Port.');
  const b=await eintragen('bowl~b','0,5');check('Variante B: acht Nährwerte',b.n,B.map(x=>x*.5));
  const s=await eintragen('salat','2');check('Rezept ohne Varianten: acht Nährwerte',s.n,B.map(x=>x*2));
  const nachher=await ev(d=>sumVals(dayEntries(d)),day),F=['kcal','p','f','c','sugar','fiber','salt','foodWater'];
  check('Tagesbilanz: alle acht Werte',F.every((f,i)=>Math.abs(nachher[f]-vorher[f]-(A[i]*1.5+B[i]*.5+B[i]*2))<1e-9));

  // Alle Varianten in GutKochen gelöscht: varianten ist null, die fertigen Fassungen fehlen, das Rezept hat wieder eigene Werte.
  const log0=JSON.stringify(state.doc.log);
  state.health['/rezepte.json']=datei({varianten:false});await oeffnen();
  check('Nach dem Löschen aller Varianten: Grundrezept wieder da',await liste('#rzlist'),['bowl',...IDS].sort());
  await suche('Linsen');check('… auch in der Suche',await liste('#app'),['bowl','name']);
  check('Bisherige Einträge unverändert',JSON.stringify(state.doc.log),log0);
  const g=await eintragen('bowl','1');check('… und mit acht Nährwerten einzutragen',g.n,G);
  await go('eintrag/'+day+'/altgrund');await p.locator('#rzPortions').waitFor();check('Alter Eintrag wird weiter erkannt',await p.locator('#rzPortions').inputValue(),'1');

  // Eine Datei ohne die fertigen Fassungen: Das Rezept darf nicht ganz verschwinden.
  state.health['/rezepte.json']=datei({abgeleitet:false});await oeffnen();
  check('Ohne fertige Varianten bleibt das Rezept sichtbar',await liste('#rzlist'),['bowl',...IDS].sort());
  check('Alter Eintrag des Grundrezepts unverändert',alt(),alt0);
  check('Rezeptdatei nie geschrieben',state.puts.every(x=>x.a.path!=='/rezepte.json'));
}).catch(e=>{console.error(e);process.exitCode=1});
