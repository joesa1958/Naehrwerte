'use strict';
// Synthetic fixtures only. No private recipes or connected storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {entryVals,sumVals,decimal}=require('../nutrition.js'),Journal=require('../journal.js');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const part=(start,end)=>{let a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a);return src.slice(a,b)};
const r={v:'rezept',d:'2027-01-02',ml:'mittag',id:'r'},ingredients=['Testzutaten'];
const x={name:'Testflüssigkeit',nutritionMethod:'filtrate',ingredients,serves:1,nutritionBasis:{ingredients,serves:1},nutrition:{g100:{kcal:11,e:1,f:1,kh:1,z:0.1,b:0.5,s:0.2,w:96},port:{kcal:40,e:1,f:1,kh:1,z:0.1,b:0.5,s:0.5,w:270},gPort:300}};
let ops=[],fields={};
const doc={v:2,people:[{id:'p',name:'Test'}],log:{p:{[r.d]:[]}},foods:{},pause:{}};
const input=value=>({value,setCustomValidity(v){this.validity=v;}});
const box={r,rz:null,rzRead:null,amtMeal:r.ml,delAsk:false,clone:structuredClone,who:()=> 'p',uid:()=> 'id-'+(ops.length+1),topBar:()=>'',miniBar:()=>'',mealSelect:()=>'',dayHref:()=> '#/',esc:String,fmtG:n=>String(Number(n.toFixed(1))),fmtK:Math.round,editNumber:n=>String(n).replace('.',','),decimal,location:{hash:''},toast:()=>{},$:id=>fields[id]||null,dayEntries:d=>doc.log.p[d]||[],commit:op=>{ops.push(op);box.applyOp(doc,op)}};
vm.createContext(box);vm.runInContext(part('function recipePortion(', '\nfunction rzSelect(')+part('function applyOp(', '\nlet writer=')+'function clickPort(){switch("rzPortEnter"){'+part("case 'rzPortEnter': {","    case 'rzEnter': {")+'}}',box);
let checks=0;const eq=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b);checks++},ok=x=>{assert.ok(x);checks++};
const near=(a,b)=>{assert.ok(Math.abs(a-b)<1e-10);checks++};
const arr=(s,w)=>[null,null,null,null,null,null,s,w];
const g=box.recipeGramBasis(x),p=box.recipeTransferBasis(x);
eq(g.n,arr(0.2,96));eq(p.kind,'port');near(p.n[6],0.6);eq(p.n[7],288);eq(p.grams,300);
eq(box.recipeTransferValues(g,150),arr(0.30000000000000004,144));
for(const bad of [{...x,nutrition:null},{...x,nutritionBasis:null},{...x,serves:2},{...x,ingredients:['anderes']},{...x,nutrition:{g100:{kcal:10,e:2,f:0,kh:4}}},{...x,nutrition:{g100:{s:-0.1,w:101}}}]){
  eq(box.recipeTransferBasis(bad),null);eq(box.recipeGramBasis(bad),null);box.rz={recipe:bad};ok(box.recipePortionView(bad,r.d,r.ml).includes('kein Eintrag möglich'));ok(!box.recipePortionView(bad,r.d,r.ml).includes('Übernehmen'));
}
const waterOnly={...x,nutrition:{g100:{w:97}}};eq(box.recipeGramBasis(waterOnly).n,arr(null,97));
const saltOnly={...x,nutrition:{g100:{s:0}}};eq(box.recipeGramBasis(saltOnly).n,arr(0,null));
const portOnly={...x,nutrition:{port:{s:0.6,w:288},gPort:300}};eq(box.recipeGramBasis(portOnly).n,arr(0.2,96));
const noWeight={...x,nutrition:{port:{s:0.6,w:288}}};eq(box.recipeTransferBasis(noWeight).n,arr(0.6,288));eq(box.recipeGramBasis(noWeight),null);
box.rz={key:r.d+'/'+r.ml+'/'+r.id,recipe:x,name:x.name,rows:null};
let html=box.recipePortionView(x,r.d,r.ml);ok(html.includes('Teilübernahme'));ok(html.includes('Übernehmen'));ok(html.includes('rzGrams'));ok(!html.includes('Zutaten anpassen'));ok(!html.includes('rzIngredients'));ok((html.match(/<b>–<\/b>/g)||[]).length===6);
fields={'#rzPortions':input('1'),'#rzGrams':input('150'),'#rzPortGrid':{innerHTML:''},'[data-act="rzPortEnter"]':{disabled:false}};box.rzPortRefresh('gram');box.clickPort();
let e=doc.log.p[r.d][0];eq(e.n,arr(0.30000000000000004,144));eq(e.recipe.nutritionMethod,'filtrate');ok(box.recipeDiarySource(e));
const v=entryVals(e);eq(v.foodWater,144);eq(v.fluid,0.144);near(v.salt,0.3);ok(v.missing.kcal&&v.missing.p&&v.missing.sugar);ok(v.known.salt&&v.known.foodWater);eq(v.drink,0);
const total=sumVals([e]);ok(total.missing.kcal&&total.known.salt);near(total.salt,0.3);eq(total.foodWater,144);Journal.validate(doc);
r.v='entry';r.id=e.id;box.rz=null;html=box.recipeDiaryView(r,e,false);ok(html.includes('Speichern'));ok(!html.includes('Zutaten anpassen'));ok(html.includes('value="150"'));
fields['#rzGrams'].value='250';box.rzPortRefresh('gram');box.clickPort();eq(e.recipe.count,250);eq(e.n,arr(0.5,240));ok(box.recipeDiarySource(e));eq(doc.log.p[r.d].length,1);eq(ops.at(-1).t,'set');Journal.validate(doc);
ok(src.includes("if (!rz || rz.recipe?.nutritionMethod==='filtrate') break;"));
console.log(checks+' assertions passed, covering partial filtrate transfer, missing and stale values, canonical grams, editing and diary coverage.');
