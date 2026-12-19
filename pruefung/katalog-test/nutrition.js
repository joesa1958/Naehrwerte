'use strict';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const K = { kcal: 0, p: 1, f: 2, c: 3, sugar: 4, fiber: 5, salt: 6, water: 7 };
const nOf = e => Array.from({length:8},(_,i)=>e.n?.[i]??null);
// Nur im Rechenergebnis. Keine neuen Felder in den gespeicherten Einträgen.
function coverage(values){
  const missing={},known={};
  for(const v of values){
    for(const k of Object.keys(v.missing||{}))missing[k]=true;
    for(const k of Object.keys(v.known||{}))known[k]=true;
  }
  return {missing,known};
}
function nutrientText(v,k,format){
  if(!v.missing?.[k])return format(v[k]);
  return v.known?.[k]?format(v[k])+'*':'–';
}
function incomplete(v){
  const labels={kcal:'Kalorien',p:'Eiweiß',f:'Fett',c:'KH',sugar:'Zucker',fiber:'Ballaststoffe',salt:'Salz',fluid:'Flüssigkeit'};
  const names=Object.keys(labels).filter(k=>v.missing?.[k]).map(k=>labels[k]);
  return names.length?'<span class="incomplete">Unvollständig · '+names.join(', ')+'<br>– unbekannt · * nur bekannte Anteile</span>':'';
}
/* Werte eines Eintrags als Objekt mit kcal, p, f, c, sugar, fiber, salt, fluid (l), drink (ml) */
function entryVals(e) {
  const n = nOf(e), m = e.g == null ? 1 : e.g / 100;
  const o = {}; Object.entries(K).forEach(([k, i]) => { if (k !== 'water') o[k] = n[i] * m; });
  const ml = e.g != null && e.unit === 'ml' ? e.g : 0;
  o.drink = ml; o.foodWater = e.g != null && e.unit !== 'ml' ? n[7] * m : 0;
  o.fluid = (ml + o.foodWater) / 1000;
  o.sugarAll = o.sugar; if (halfSugar(e)) o.sugar *= 0.5; // Zucker aus frischem Obst/Gemüse zählt nur halb
  o.missing={};o.known={};
  for(const [k,i] of Object.entries(K)){
    if(k==='water')continue;
    (n[i]==null?o.missing:o.known)[k]=true;
  }
  if(ml>0)o.known.fluid=true;
  else if(n[7]==null){o.missing.foodWater=true;o.missing.fluid=true;}
  else {o.known.foodWater=true;o.known.fluid=true;}
  return o;
}
/* Frisches (unverarbeitetes) Obst und Gemüse aus dem BLS (Code F… / G…): Zucker zählt halb gegen das Limit.
   Trockenobst, Saft, Nektar, gezuckerte Konserven, Konfitüre usw. zählen voll. */
const PROCESSED = /getrocknet|saft\b|nektar\b|gezuckert|gesusst|konfiture|marmelade|gelee|smoothie|kandiert|sirup|chips|fruchtzubereitung|kaltschale|rumtopf/;
const halfSugar = e => !!e && /^bls-[FG]/.test(String(e.food || '')) && !PROCESSED.test(norm(e.name || ''));
function sumVals(list) {
  const s = { kcal: 0, p: 0, f: 0, c: 0, sugar: 0, sugarAll: 0, fiber: 0, salt: 0, fluid: 0, drink: 0, foodWater: 0 };
  const values=list.map(entryVals);
  values.forEach(v => { Object.keys(s).forEach(k => { s[k] += v[k] || 0; }); });
  return Object.assign(s,coverage(values));
}

/* Deutsche Dezimalzahlen ohne Tausendertrennzeichen. Nur Anzeigeformatierung rundet. */
function decimal(value){
  if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:NaN;
  const s=String(value??'').trim();
  if(!s)return null;
  if(!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s))return NaN;
  const n=Number(s.replace(',','.'));return Number.isFinite(n)?n:NaN;
}
const editNumber=x=>x==null?'':String(x).replace('.',',');
function per100(n){
  return n.length===8 && n[0]!=null && n.every((x,i)=>x===null||(Number.isFinite(x)&&x>=0&&x<=(i?100:1000))) &&
    (n[3]==null||n[4]==null||n[4]<=n[3]+1e-8);
}
function gtin(value){
  const s=String(value??'').trim();
  if(!/^(?:\d{8}|\d{12,14})$/.test(s))return '';
  const sum=[...s].reverse().reduce((n,c,i)=>n+Number(c)*(i%2?3:1),0);
  return sum%10===0?s.padStart(14,'0'):'';
}
// UPC-E mit Nummernsystem und Prüfziffer wird als UPC-A abgefragt.
function expandUPC(s){
  if(!/^[01]\d{7}$/.test(s))return '';
  const [z,a,b,c,d,e,f,x]=s;
  return z+a+b+(f<='2'?f+'0000'+c+d+e:f==='3'?c+'00000'+d+e:f==='4'?c+d+'00000'+e:c+d+e+'0000'+f)+x;
}
const kcalCalc=v=>['f','c','p','fiber'].every(k=>Number.isFinite(decimal(v[k])))?
  num(v.f)*9+num(v.c)*4+num(v.p)*4+num(v.fiber)*2:null;
function portionFraction(eaten,finished,ingredients){
  const total=finished||ingredients;
  return total>0?eaten/total:0;
}
function productRecord(f){
  return {source:f.src,sourceId:f.id,gtin:gtin(f.ean)||null,name:f.name,brand:f.brand||'',
    asOf:f.asOf||null,reference:{amount:100,unit:f.unit||'g'},
    values:Object.fromEntries(Object.entries(K).map(([k,i])=>[k,f.n[i]??null]))};
}
function bmrOf(pr, kg) { const age = new Date().getFullYear() - num(pr.born); return 10 * kg + 6.25 * num(pr.cm) - 5 * age + (pr.sex === 'w' ? -161 : 5); }
function calculateGoals(p,kg){
  const pr = p.profile, bmr = bmrOf(pr, kg), tdee = bmr * num(pr.pal || 1.4);
  const floor = Math.max(bmr, pr.sex === 'w' ? 1200 : 1500);
  const kcal = Math.max(Math.ceil(floor/10),Math.round(tdee*(1-num(pr.deficit)/100)/10))*10;
  const auto = { kcal, p: Math.round(1.6 * kg), f: Math.round(kcal * 0.3 / 9), sugar: 50, fiber: 30, salt: 6, fluid: Math.round(35 * kg / 100) / 10 };
  auto.c = Math.max(0, Math.round((kcal - auto.p * 4 - auto.f * 9) / 4));
  const g = { ...auto };
  Object.entries(p.custom || {}).forEach(([k, v]) => { if (v != null && v !== '' && num(v) > 0) g[k] = num(v); });
  if (!(p.custom || {}).c && ((p.custom || {}).kcal || (p.custom || {}).p || (p.custom || {}).f)) g.c = Math.max(0, Math.round((g.kcal - g.p * 4 - g.f * 9) / 4));
  return { ...g, auto, bmr, tdee, kg, floor };
}
if(typeof module!=='undefined')module.exports={entryVals,sumVals,calculateGoals,halfSugar,decimal,per100,gtin,expandUPC,kcalCalc,portionFraction,productRecord};
