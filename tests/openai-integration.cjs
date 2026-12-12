'use strict';
const fs=require('node:fs');
const path=require('node:path');

async function run(source) {
 const results=[];
 function check(name,condition){if(!condition)throw Error('FAIL '+name);results.push(name);}
 function block(a,b){const i=source.indexOf(a), j=source.indexOf(b,i);if(i<0||j<0)throw Error('Missing source: '+a);return source.slice(i,j);}
 function line(a){const l=source.split('\n').find(x=>x.startsWith(a));if(!l)throw Error('Missing '+a);return l;}
 new Function(source);
 check('JavaScript syntax',true);
 const base = [
 line('const norm ='),line('const num ='),line('const K ='),line('const nOf ='),
 block('function entryVals(e) {','/* ---------- Ziele ----------'),
 line('const nutGridInner ='),block('function photoEntryFields(entry,a) {','function vAmount('),
 block('async function analyseImage(kind, dataUrl','function vFoto(d, ml)')
 ].join('\n');
 const harness = new Function('asserts', base + '\n' + String.raw`
 let gutessenToken='a'.repeat(64), GUTESSEN_API='https://example.invalid/analyse';
 let foodList=[], foto={rows:[]}, requests=[], responseStatus=200,responseData={komponenten:[]};
 const searchMine=q=>foodList.filter(f=>f.src!=='bls');
 const searchBls=q=>foodList.filter(f=>f.src==='bls');
 const foodAny=id=>foodList.find(f=>f.id===id)||null;
 const ingCandidates=()=>foodList;
 const fmtG=n=>String(Math.round(n*10)/10),fmtK=n=>String(Math.round(n));
 const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 const setTimeout=()=>1,clearTimeout=()=>{};
 class AbortController{constructor(){this.signal={};}abort(){}}
 async function fetch(url,opts){requests.push({url,opts});return {status:responseStatus,ok:responseStatus===200,json:async()=>responseData};}
 return {fotoRows,fotoRowVals,fotoSum,fotoExact,photoEntryFields,fotoRowHtml,fotoNutSummary,entryVals,sumVals,askMeal,askLabel,setFoods:x=>foodList=x,setRows:x=>foto.rows=x,setToken:x=>gutessenToken=x,setResponse:(status,data)=>{responseStatus=status;responseData=data;},requests};
`)(results);
 const h=harness, near=(a,b)=>Math.abs(a-b)<0.00001;
 const item={name:'Testreis',suchwort:'Testreis',gramm:125,kcal:150,fett:1,kh:32,zucker:2,ballaststoffe:1,eiweiss:4,salz:0.5,wasser:80};
 let rows=h.fotoRows({komponenten:[item]});
 check('8 nutrient values converted to per 100 g',rows[0].cn.length===8 && near(rows[0].cn[0],120)&&near(rows[0].cn[7],64)&&near(rows[0].cn[6],0.4));
 h.setRows(rows);let v=h.fotoSum();
 check('Meal totals match original AI portion',near(v.kcal,150)&&near(v.foodWater,80)&&near(v.salt,0.5)&&near(v.p,4)&&near(v.sugarAll,2));
 rows[0].g=250;v=h.fotoSum();
 check('Quantity change scales all nutrients',near(v.kcal,300)&&near(v.foodWater,160)&&near(v.salt,1)&&near(v.p,8)&&near(v.c,64)&&near(v.f,2)&&near(v.fiber,2)&&near(v.sugarAll,4));
 check('Zero amount ignored',h.fotoRows({komponenten:[{...item,gramm:0}]}).length===0);
 h.setFoods([{id:'bls-X',name:'Testreis gekocht',n:[100,2,0,20,1,1,0,75],src:'bls',unit:'g'}]);
 check('Similar name does not override AI estimate',!h.fotoExact('Testreis','Testreis'));
 h.setFoods([{id:'bls-X',name:'Testreis',n:[100,2,0,20,1,1,0,75],src:'bls',unit:'g'}]);
 rows=h.fotoRows({komponenten:[item]});h.setRows(rows);
 check('Unique exact database match takes precedence',rows[0].food==='bls-X' && near(h.fotoSum().kcal,125)&&near(h.fotoSum().foodWater,93.75));
 rows[0].override=[200,3,1,30,2,4,0.3,50];
 check('Manual correction overrides database without modifying it',near(h.fotoSum().kcal,250)&&near(h.fotoSum().foodWater,62.5)&&near(h.fotoRowVals({...rows[0],override:null}).n[0],100));
 h.setFoods([{id:'bls-X',name:'Testreis',n:[100,2,0,20,1,1,0,75],src:'bls',unit:'g'},{id:'bls-Y',name:'Testreis',n:[200,2,0,20,1,1,0,75],src:'bls',unit:'g'}]);
 check('Ambiguous database match is not selected',!h.fotoExact('Testreis','Testreis'));
 h.setFoods([{id:'brand',name:'Testreis',brand:'Andere Marke',n:[100,2,0,20,1,1,0,75],src:'off',unit:'g'}]);
 check('Generic name does not select arbitrary branded product',!h.fotoExact('Testreis','Testreis'));
 h.setFoods([{id:'bls-F123',name:'Testobst roh',src:'bls',unit:'g',n:[60,1,0,12,10,3,0,80]}]);
 rows=h.fotoRows({komponenten:[{...item,name:'Testobst roh',suchwort:'Testobst roh',gramm:100}]});h.setRows(rows);v=h.fotoSum();
 check('BLS fruit sugar rule matches daily entry calculation',near(v.sugar,5)&&near(v.sugarAll,10)&&near(v.fluid,0.08));
 check('Summary includes actual and counted sugar, salt, water',h.fotoNutSummary(v).includes('Zucker angerechnet')&&h.fotoNutSummary(v).includes('Wasser g')&&h.fotoNutSummary(v).includes('Salz g'));
 const form=h.photoEntryFields({name:'Test',n:[1,2,3,4,5,6,7,8]},{photoName:'Test',photoN:[1,2,3,4,5,6,7,8]});
 check('Existing photo entry exposes 8 editable nutrient fields',(form.match(/class="photoEntryN"/g)||[]).length===8);
 check('Photo preview exposes 8 editable nutrient fields',(h.fotoRowHtml({...rows[0],edit:true},0).match(/class="fotoN"/g)||[]).length===8);
 h.setResponse(200,{komponenten:[item]});await h.askMeal('data:image/jpeg;base64,AAAA','Test');
 let req=h.requests.at(-1), body=JSON.parse(req.opts.body);
 check('Meal request uses separate Bearer token and correct data contract',req.opts.headers.Authorization==='Bearer '+'a'.repeat(64)&&body.kind==='meal'&&body.note==='Test'&&body.image.includes('base64'));
 h.setResponse(200,{lesbar:true,kcal:120});await h.askLabel('data:image/jpeg;base64,AAAA');
 check('Label request uses separate analysis kind',JSON.parse(h.requests.at(-1).opts.body).kind==='label');
 h.setResponse(401,{error:'Zugang nicht erlaubt.'});let rejected=false;try{await h.askMeal('x','');}catch(e){rejected=e.message.includes('Zugangsschlüssel');}
 check('401 provides a useful authentication error',rejected);
 h.setToken('bad');const before=h.requests.length;rejected=false;try{await h.askMeal('x','');}catch(e){rejected=true;}
 check('Invalid token rejected before external request',rejected&&h.requests.length===before);
 check('No direct Anthropic requests or old Dropbox credential loading',!source.includes('api.anthropic.com')&&!source.includes('naehrwerte-claude.json'));
 check('Amount unit change preserves edited nutrient draft',source.includes("amt = { ...amt, u: 'g'")&&source.includes("amt = { ...amt, u: b.dataset.u"));
 return results;
}

run(fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8')).then(results=>{for(const r of results) console.log('PASS '+r); console.log(results.length+' passed');}).catch(e=>{console.error(e);process.exitCode=1;});
