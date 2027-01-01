'use strict';
// Synthetic fixture; no Dropbox requests or private data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {entryVals,decimal}=require('../nutrition.js');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../style.css'),'utf8');
const part=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a);return src.slice(a,b);};
const keys=['kcal','e','f','kh','z','b','s','w'],p={kcal:360,e:20,f:12,kh:45,z:4,b:6,s:1,w:100};
const r={v:'rezept',d:'2027-01-01',ml:'abend',id:'test'},recipe={id:'test',name:'Testrezept',serves:4,ingredients:['1 Testzutat'],nutrition:{port:p,gPort:190}};
const gram={...recipe,nutrition:{g100:p}},none={...recipe,nutrition:null};
let pending=[],renders=0,amount='1',saved=[],calls=0;
const box={r,amtMeal:'abend',session:1,rzRead:null,rz:null,rezepte:[{...recipe,nutrition:null}],rezErr:'',rezLoading:null,rezQ:'',
  BLS:null,miniBar:()=>'',topBar:()=>'',mealSelect:()=>'',esc:s=>String(s),editNumber:x=>String(x).replace('.',','),fmtG:x=>String(x),fmtK:Math.round,decimal,location:{hash:''},dayHref:()=> '#/',vMissing:()=> 'NOT FOUND',
  dbxDownload:p=>{calls++;assert.equal(p,'/rezepte.json');return new Promise((res,rej)=>pending.push({res,rej}));},
  render:()=>{renders++},toast:()=>{},$:(q)=>q==='#rzPortions'?{value:amount}:null,uid:()=> 'new',who:()=> 'p',commit:op=>saved.push([op.day,op.e.meal,op.e.name,op.e.n]),
  MEALS:[{id:'frueh',name:'Frühstück'},{id:'abend',name:'Abend'}],I:{search:'SEARCH',barcode:'BARCODE',book:'BOOK',dish:'DISH',own:'OWN',chev:'CHEV'},searchText:'',addResults:()=>'',loadBls:()=>{throw Error('Direct route must not load BLS')},
};
vm.createContext(box);
vm.runInContext(part('function loadRezepte(', '\nfunction startRecipeSearch(')+part('function recipePortion(', '\nfunction rzInit(')+part('function vRezept(', '\n/* ---------- Gericht-Schätzer')+part('function vAdd(', '\n/* ---------- Menge')+
 'function clickPort(){switch("rzPortEnter"){'+part("case 'rzPortEnter': {","    case 'rzEnter': {")+'}}',box);
let checks=0;const eq=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b);checks++},ok=x=>{assert.ok(x);checks++};
const wait=()=>new Promise(res=>setImmediate(res));
(async()=>{
let html=box.vRezept(r.d,r.ml,r.id);ok(html.includes('aktuell geladen'));eq(calls,1);
ok(box.vRezept(r.d,r.ml,r.id).includes('aktuell geladen'));eq(calls,1);
pending.shift().res({data:{recipes:{test:recipe}}});await wait();eq(renders,1);
html=box.vRezept(r.d,r.ml,r.id);ok(html.includes('Übernehmen'));ok(html.includes('Zutaten anpassen'));ok(html.includes('190 g'));ok(!html.includes('Zutaten werden'));eq(box.rz.rows,null);
ok(html.includes('<b>360</b>'));ok(html.includes('<b>100</b>'));eq(box.recipeTransferBasis(recipe).kind,'port');
amount='0,5';box.clickPort();eq(saved[0],[r.d,r.ml,'Testrezept · 0,5 Port.',[180,10,6,22.5,2,3,0.5,50]]);
eq(entryVals({g:null,n:saved[0][3]}).foodWater,50);
box.rzRead=null;box.vRezept(r.d,r.ml,r.id);eq(calls,2);pending.shift().res({data:{recipes:{test:gram}}});await wait();
html=box.vRezept(r.d,r.ml,r.id);ok(html.includes('Menge in Gramm'));ok(html.includes('<b>360</b>'));eq(box.recipeTransferBasis(gram).kind,'gram');
amount='150';box.clickPort();eq(saved[1],[r.d,r.ml,'Testrezept · 150 g',[540,30,18,67.5,6,9,1.5,150]]);
box.rzRead=null;box.vRezept(r.d,r.ml,r.id);pending.shift().res({data:{recipes:{test:none}}});await wait();
html=box.vRezept(r.d,r.ml,r.id);ok(html.includes('Es fehlen gültige Nährwerte'));ok(html.includes('Aus Zutaten berechnen'));ok(!html.includes('Übernehmen'));
box.rzRead=null;box.vRezept(r.d,r.ml,r.id);pending.shift().rej(Error('offline'));await wait();html=box.vRezept(r.d,r.ml,r.id);ok(html.includes('Erneut versuchen'));ok(!html.includes('Übernehmen'));
box.rzRead=null;box.vRezept(r.d,r.ml,r.id);pending.shift().res({data:{recipes:{test:recipe}}});await wait();box.vRezept(r.d,r.ml,r.id);amount='0';box.clickPort();eq(saved.length,2);
amount='-1';box.clickPort();eq(saved.length,2);
amount='x';box.clickPort();eq(saved.length,2);
box.rz.fromIngredients=true;eq(box.recipePortionView(recipe,r.d,r.ml),'');amount='1';box.clickPort();eq(saved.length,2);
eq(box.recipeTransferBasis({...recipe,nutritionMethod:'filtrate'}),null);
eq(box.recipeTransferBasis({...recipe,nutritionBasis:{serves:9,ingredients:recipe.ingredients}}),null);
const missing={...recipe,nutrition:{port:{...p,b:null,s:0,w:null}}};eq(box.recipeTransferValues(box.recipeTransferBasis(missing),2),[720,40,24,90,8,null,0,null]);
ok(box.recipeTransferGrid(box.recipeTransferBasis(missing),1).includes('– = in GutKochen nicht vorhanden'));
box.BLS={};html=box.vAdd(r.d,r.ml);
const labels=['Strichcode','GutKochen','Schätzen KI','Eigenes'];eq(labels.map(x=>html.indexOf('>'+x+'</span>')).slice().sort((a,b)=>a-b),labels.map(x=>html.indexOf('>'+x+'</span>')));ok(labels.every(x=>html.includes('>'+x+'</span>')));
ok(html.includes('placeholder="Lebensmittel, Rezepte suchen"'));ok(html.includes('data-act="addMeal"'));ok(html.includes('value="abend" selected'));ok(!html.includes('wscroll'));
ok(/\.entrylookup\s*\{[^}]*height:48px/.test(css));ok(/\.entrytools \.tool\s*\{[^}]*height:48px/.test(css));
ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));for(const link of ['scan','rezepte','schaetzen','lebensmittel/neu'])ok(html.includes('#/'+link+'/'+r.d+'/'+r.ml));
ok(src.includes("location.replace(\`#/neu/\${r.d}/\${t.value}\${r.grp ? '/' + encodeURIComponent(r.grp) : ''}\`)"));
console.log(checks+' assertions passed, covering current recipe reload, direct portion and gram transfer, missing data, and compact entry layout.');
})().catch(e=>{console.error(e);process.exitCode=1;});
