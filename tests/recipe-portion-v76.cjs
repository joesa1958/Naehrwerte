'use strict';
// Run with node tests/recipe-portion-v76.cjs. Synthetic recipes and journal only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const {entryVals, sumVals, decimal} = require('../nutrition.js');
const Journal = require('../journal.js');
const part=(start,end)=>{
  const a=src.indexOf(start), b=src.indexOf(end,a+start.length);
  assert(a>=0 && b>a); return src.slice(a,b);
};
let checks=0;
function eq(actual,expected){assert.deepEqual(actual,expected);checks++;}
function ok(value){assert.ok(value);checks++;}
const d='2027-01-01', ml='mittag', r={v:'rezept',d,ml,id:'r'};
const recipe={id:'r',name:'Test',serves:2,ingredients:['100 g Test'],nutrition:{port:{kcal:400,e:22,f:14,kh:46,z:8,b:7,s:1.2,w:120}}};
const doc={v:2,people:[{id:'p',name:'Test'}],log:{p:{[d]:[{id:'old',meal:ml,name:'Alt',g:null,n:[100,2,3,4,null,null,null,null],est:true}]}},foods:{},pause:{}};
const old=JSON.stringify(doc.log.p[d][0]);
const ops=[];
const sandbox={r,rz:{recipe,name:recipe.name,key:d+'/'+ml+'/r'},amtMeal:ml,
  clone:structuredClone,who:()=> 'p',uid:()=> 'new-'+(ops.length+1),toast:()=>{},fmtK:Math.round,fmtG:n=>String(n),
  esc:s=>String(s),topBar:()=>'',mealSelect:()=>'',miniBar:()=>'',editNumber:String,decimal,location:{hash:''},dayHref:()=> '#/'+d,
  $:()=>({value:'0,5'}),commit:op=>{ops.push(op);sandbox.applyOp(doc,op);}};
vm.createContext(sandbox);
vm.runInContext(part('function recipePortion(', '\nfunction rzInit(')+
  part('function addEstimate(', '\n/* ---------- Foto-Schätzung')+
  part('function applyOp(', '\nlet writer=')+
  'function clickPort(){switch("rzPortEnter"){'+part("case 'rzPortEnter': {","    case 'rzEnter': {")+'}}',sandbox);
const get=(rec,count)=>JSON.parse(JSON.stringify(sandbox.recipePortion(rec,count)));
eq(get(recipe,1),[400,22,14,46,8,7,1.2,120]);
eq(get(recipe,0.5),[200,11,7,23,4,3.5,0.6,60]);
eq(get(recipe,2),[800,44,28,92,16,14,2.4,240]);
const missing=structuredClone(recipe);delete missing.nutrition.port.z;missing.nutrition.port.s=null;delete missing.nutrition.port.b;delete missing.nutrition.port.w;
eq(get(missing,1),[400,22,14,46,null,null,null,null]);
const zero=structuredClone(recipe);Object.assign(zero.nutrition.port,{z:0,s:0,b:0,w:0});
eq(get(zero,1),[400,22,14,46,0,0,0,0]);
const malformed=structuredClone(recipe);Object.assign(malformed.nutrition.port,{z:'0',s:-1,b:NaN,w:Infinity});
eq(get(malformed,1),[400,22,14,46,null,null,null,null]);
for(const count of [0,-1,NaN,Infinity,'1',Number.MAX_VALUE])eq(get(recipe,count),null);
eq(get({...recipe,nutrition:null},1),null);
eq(get({...recipe,nutritionMethod:'filtrate'},1),null);
eq(get({...recipe,nutritionBasis:{serves:3,ingredients:recipe.ingredients}},1),null);
eq(get({...recipe,nutritionBasis:{serves:2,ingredients:['other']}},1),null);
eq(get({...recipe,nutritionBasis:{serves:2,ingredients:recipe.ingredients}},1),get(recipe,1));
const incomplete=structuredClone(recipe);delete incomplete.nutrition.port.e;eq(get(incomplete,1),null);
const html=sandbox.recipePortionView(recipe,d,ml);
for(const label of ['Eiweiß','Fett','KH','Zucker','Ballast.','Salz','Wasser'])ok(html.includes(label));
ok(html.includes('<b>400</b>'));ok(!html.includes('nicht vorhanden'));
ok(sandbox.recipePortionView(missing,d,ml).includes('– = in GutKochen nicht vorhanden'));
sandbox.rz.fromIngredients=true;eq(sandbox.recipePortionView(recipe,d,ml),'');sandbox.rz.fromIngredients=false;
sandbox.clickPort();
eq(ops.length,1);eq(JSON.stringify(doc.log.p[d][0]),old);
const added=doc.log.p[d][1];eq(added.n,[200,11,7,23,4,3.5,0.6,60]);eq(added.g,null);
Journal.validate(doc);
const storage=new Map(), fake={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
Journal.write(fake,'test.',{base:doc,rev:'test',pending:[],lastSync:0});const read=Journal.read(fake,'test.').base;
eq(read,doc);
const v=entryVals(read.log.p[d][1]);eq([v.kcal,v.p,v.f,v.c,v.sugar,v.fiber,v.salt,v.foodWater,v.fluid],[200,11,7,23,4,3.5,0.6,60,0.06]);
const totals=sumVals(read.log.p[d]);eq([totals.kcal,totals.p,totals.f,totals.c,totals.sugar,totals.fiber,totals.salt,totals.foodWater,totals.fluid],[300,13,10,27,4,3.5,0.6,60,0.06]);
ok(totals.missing.sugar && totals.known.sugar);ok(totals.missing.fluid && totals.known.fluid);
const unknown=entryVals({...added,n:get(missing,1)});ok(unknown.missing.sugar && unknown.missing.salt && unknown.missing.foodWater && !unknown.known.fluid);
const knownZero=entryVals({...added,n:get(zero,1)});ok(knownZero.known.sugar && knownZero.known.salt && knownZero.known.foodWater && knownZero.known.fluid && !knownZero.missing.fluid);
eq(entryVals({g:150,n:[1,2,3,4,5,6,7,80]}).foodWater,120);
const drink=entryVals({g:200,unit:'ml',n:[0,0,0,0,0,0,0,100]});eq([drink.drink,drink.foodWater,drink.fluid],[200,0,0.2]);
console.log(checks+' assertions passed, including recipe selection, partial portions, write/read and day totals.');
