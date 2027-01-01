'use strict';
// Synthetic fixtures, no account connection or private data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {decimal}=require('../nutrition.js');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const part=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a);return src.slice(a,b);};
const r={v:'rezept',d:'2027-01-01',ml:'abend',id:'r'},p={kcal:400,e:20,f:10,kh:45,z:4,b:6,s:1,w:100};
const fake=(value='')=>({value,validation:'',setCustomValidity(v){this.validation=v;}});
let fields={},entries=[];
const box={r,rz:null,amtMeal:'abend',topBar:()=>'',miniBar:()=>'',mealSelect:()=>'',esc:String,editNumber:x=>String(x).replace('.',','),fmtG:String,fmtK:Math.round,decimal,location:{hash:''},dayHref:()=> '#/',toast:()=>{},$:id=>fields[id]||null,uid:()=> 'new',who:()=> 'p',commit:op=>entries.push([op.day,op.e.meal,op.e.name,op.e.n])};
vm.createContext(box);
vm.runInContext(part('function recipePortion(', '\nfunction rzSelect(')+'function clickPort(){switch("rzPortEnter"){'+part("case 'rzPortEnter': {","    case 'rzEnter': {")+'}}',box);
let checks=0;
const eq=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b);checks++};
const ok=x=>{assert.ok(x);checks++};
const recipe={id:'r',name:'Test',nutrition:{port:p,gPort:200}};
function setup(rec,dual=true,port='1',grams='200'){
  box.rz={recipe:rec,key:r.d+'/'+r.ml+'/'+r.id,name:rec.name};
  fields={'#rzPortions':fake(port),'#rzPortGrid':{innerHTML:''},'[data-act="rzPortEnter"]':{disabled:false}};
  if(dual)fields['#rzGrams']=fake(grams);
  return box.recipePortionView(rec,r.d,r.ml);
}
let html=setup(recipe);ok(html.includes('id="rzGrams"'));ok(html.includes('à 200 g'));ok(html.includes('value="200"'));
fields['#rzGrams'].value='80';box.rzPortRefresh('gram');eq(fields['#rzPortions'].value,'0,4');eq(box.rz.directMode,'gram');eq(box.rz.directQuantity,80);ok(fields['#rzPortGrid'].innerHTML.includes('<b>160</b>'));eq(fields['[data-act="rzPortEnter"]'].disabled,false);
html=box.recipePortionView(recipe,r.d,r.ml);ok(html.includes('value="80"'));ok(html.includes('value="0,4"'));
box.clickPort();eq(entries[0],[r.d,r.ml,'Test · 80 g',[160,8,4,18,1.6,2.4000000000000004,0.4,40]]);
setup(recipe);fields['#rzPortions'].value='0,25';box.rzPortRefresh('port');eq(fields['#rzGrams'].value,'50');eq(box.rz.directQuantity,0.25);box.clickPort();eq(entries[1],[r.d,r.ml,'Test · 0,25 Port.',[100,5,2.5,11.25,1,1.5,0.25,25]]);
const conflicting={...recipe,nutrition:{...recipe.nutrition,g100:{...p,kcal:999}}};
setup(conflicting);fields['#rzGrams'].value='100';box.rzPortRefresh('gram');eq(box.rzPortRead().n[0],200);
for(const invalid of ['','0','-1','abc']){
  fields['#rzGrams'].value=invalid;box.rzPortRefresh('gram');eq(fields['#rzPortions'].value,'');eq(fields['[data-act="rzPortEnter"]'].disabled,true);ok(fields['#rzGrams'].validation);box.clickPort();eq(entries.length,2);
}
const only100={...recipe,nutrition:{g100:p}};
html=setup(only100,false,'150');ok(html.includes('Menge in Gramm'));ok(!html.includes('id="rzGrams"'));box.rzPortRefresh('port');box.clickPort();eq(entries[2],[r.d,r.ml,'Test · 150 g',[600,30,15,67.5,6,9,1.5,150]]);
const both={...recipe,nutrition:{port:p,g100:{...p,kcal:300,b:null}}};
html=setup(both,true,'1','');ok(html.includes('id="rzGrams"'));fields['#rzGrams'].value='75';box.rzPortRefresh('gram');eq(fields['#rzPortions'].value,'');eq(box.rzPortRead().n,[225,15,7.5,33.75,3,null,0.75,75]);box.clickPort();eq(entries[3][2],'Test · 75 g');
const noMass={...recipe,nutrition:{port:p}};
html=setup(noMass,false);ok(!html.includes('id="rzGrams"'));ok(html.includes('Grammangabe erst mit'));eq(box.recipeGramBasis(noMass),null);
const nullWeight={...recipe,nutrition:{port:p,gPort:0}};
eq(box.recipeGramBasis(nullWeight),null);
eq(box.recipeGramBasis({...recipe,nutritionMethod:'filtrate'}),null);
eq(box.recipeGramBasis({...recipe,serves:1,ingredients:['x'],nutritionBasis:{serves:2,ingredients:['x']}}),null);
console.log(checks+' assertions passed, covering linked gram and portion fields, exact saved quantities, and missing reference weights.');
