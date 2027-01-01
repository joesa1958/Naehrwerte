'use strict';
// Synthetic fixture; no real user data and no connections.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {entryVals,decimal}=require('../nutrition.js'),Journal=require('../journal.js');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const part=(start,end)=>{let a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a);return src.slice(a,b)};
const d='2027-01-01',ml='abend',r={v:'rezept',d,ml,id:'r'},p={kcal:360,e:22,f:13,kh:45,z:0.04,b:7,s:1,w:100};
const recipe={id:'r',name:'Test',nutrition:{port:p,gPort:190}};
const doc={v:2,people:[{id:'p',name:'Test'}],log:{p:{[d]:[]}},foods:{},pause:{}};
let ops=[],fields={},rendered=0;
const input=value=>({value,setCustomValidity(v){this.validity=v;}});
const box={r,rz:null,rzRead:null,rezepte:[recipe],session:1,amtMeal:ml,amtDay:d,delAsk:false,dupNew:'copy',clone:structuredClone,who:()=> 'p',uid:()=> 'id-'+(ops.length+1),topBar:()=>'',miniBar:()=>'',mealSelect:()=>'',dupTarget:()=>'',dayHref:()=> '#/',esc:String,fmtG:x=>String(Number(x.toFixed(1))),fmtK:Math.round,editNumber:x=>x==null?'':String(x).replace('.',','),decimal,location:{hash:''},toast:()=>{},render:()=>rendered++,$:id=>fields[id]||null,dayEntries:day=>doc.log.p[day]||[],loadRezepte:async()=>{},commit:op=>{ops.push(op);box.applyOp(doc,op)},dupEntry:(e,patch)=>({...e,...patch,id:'copy'}),dupCommit:(e,x)=>{ops.push({t:'add',p:'p',day:d,e:x});box.applyOp(doc,ops.at(-1));}};
vm.createContext(box);
vm.runInContext(part('function recipePortion(', '\nfunction rzSelect(')+part('function applyOp(', '\nlet writer=')+part('function quickNumber(', '\nfunction vQuick(')+'function clickPort(){switch("rzPortEnter"){'+part("case 'rzPortEnter': {","    case 'rzEnter': {")+'}}',box);
let checks=0;const eq=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b);checks++},ok=x=>{assert.ok(x);checks++};
function setFields(port,grams){fields={'#rzPortions':input(port),'#rzGrams':input(grams),'#rzPortGrid':{innerHTML:''},'[data-act="rzPortEnter"]':{disabled:false}};}
(async()=>{
 box.rz={recipe,key:d+'/'+ml+'/r',name:'Test'};setFields('1','190');
 let html=box.recipePortionView(recipe,d,ml);ok(html.includes('>Übernehmen<'));ok(html.includes('&lt; 0,1'));
 fields['#rzGrams'].value='80';box.rzPortRefresh('gram');box.clickPort();
 const e=doc.log.p[d][0];eq(e.est,false);eq(e.recipe.mode,'gram');eq(e.recipe.count,80);eq(e.name,'Test · 80 g');eq(e.n[0],360*80/190);eq(e.g,null);ok(box.recipeDiarySource(e));
 Journal.validate(doc);const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};Journal.write(storage,'t.',{base:doc,rev:'1',pending:[],lastSync:0});eq(Journal.read(storage,'t.').base,doc);
 r.v='entry';r.id=e.id;box.rz=null;
 html=box.recipeDiaryView(r,e,false);ok(html.includes('Rezept aus GutKochen'));ok(html.includes('>Speichern<'));ok(!html.includes('Schätzung'));ok(!html.includes('Zutaten anpassen'));ok(html.includes('value="80"'));eq(ops.length,1);
 setFields('0,421','95');box.rzPortRefresh('gram');box.clickPort();eq(doc.log.p[d].length,1);eq(e.id,'id-1');eq(e.n[0],180);eq(e.recipe.count,95);eq(e.name,'Test · 95 g');eq(ops.at(-1).t,'set');ok(box.recipeDiarySource(e));
 // Original unchanged if the GutKochen recipe changes after entry.
 box.rezepte=[{...recipe,nutrition:{port:{...p,kcal:900},gPort:190}}];box.rz=null;
 html=box.recipeDiaryView(r,e,false);ok(html.includes('<b>180</b>'));eq(e.n[0],180);
 // Duplicate has its own quantity and does not change the original.
 r.v='dup';box.rz=null;html=box.recipeDiaryView(r,e,true);ok(html.includes('Duplikat speichern'));setFields('1','190');box.rzPortRefresh('port');box.clickPort();eq(doc.log.p[d].length,2);eq(e.n[0],180);eq(doc.log.p[d][1].n[0],360);eq(doc.log.p[d][1].est,false);
 // V78 entry recognized only if every value agrees; no writes on opening.
 box.rezepte=[recipe];const legacy={id:'legacy',meal:ml,g:null,food:null,est:true,name:'Test · 80 g',n:box.recipeDiaryPatch(recipe,'gram',80).n};doc.log.p[d].push(legacy);
 eq(box.legacyRecipeSource({...legacy,n:legacy.n.map((v,i)=>i===1?v+1:v)},[recipe]),null);eq(box.legacyRecipeSource(legacy,[recipe,recipe]),null);ok(box.legacyRecipeSource(legacy,[recipe]));r.v='entry';r.id=legacy.id;box.rz=null;box.rzRead=null;const before=ops.length;
 ok(box.recipeDiaryView(r,legacy,false).includes('wird geprüft'));await new Promise(res=>setImmediate(res));ok(rendered>0);ok(box.recipeDiaryView(r,legacy,false).includes('>Speichern<'));eq(ops.length,before);setFields('0,421','80');box.rzPortRefresh('gram');box.clickPort();eq(legacy.est,false);ok(box.recipeDiarySource(legacy));eq(legacy.recipe.count,80);
 // Manual quick display rounds without requiring an edit to the underlying number.
 eq(box.quickNumber(175.070967,0),'175');eq(box.quickNumber(0.485161,4),'0,5');eq(box.quickNumber(5.53290,1),'5,5');eq(box.quickNumber(0.04,4),'< 0,1');eq(box.quickNumber(null,1),'');eq(box.quickNumber(0,1),'0');
 ok(src.includes('if(old&&quickNumber(n[K[field]],K[field])===v[field])continue;'));
 // Reject stale metadata after an older app modifies the nutrient totals.
 eq(box.recipeDiarySource({...legacy,n:legacy.n.map((v,i)=>i===0?v+1:v)}),null);
 Journal.validate(doc);
 console.log(checks+' assertions passed, covering GutKochen identity, editing, exact totals, duplication, legacy matching, storage and display rounding.');
})().catch(e=>{console.error(e);process.exitCode=1;});
