/* GutEssen – Tagebuch für Essen und Trinken. Daten in Dropbox (App-Ordner der Wohnmobil-Checkliste), Seite auf GitHub Pages.
   Aufbau wie Einkauf (Repo Einkaufsliste) und Rezepte (Repo Rezepte). Anforderungen: Lastenheft Version 2. */
'use strict';

const DROPBOX_APP_KEY = '9wwhq5jwa3tjcf4';
const DATA_PATH = '/naehrwerte.json';
const LS = 'naehrwerte.';
const APP_VERSION = 11;
/* App-Name: NUR hier ändern (dazu Titel in index.html und Name in manifest.webmanifest). */
const APP_NAME = 'GutEssen';
document.title = APP_NAME;

/* ---------- Hilfen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
function lsGet(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} }
function lsDel(k) { try { localStorage.removeItem(LS + k); } catch (e) {} }
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
const fmtTime = ts => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const r0 = n => Math.round(n);
const r1 = n => (Math.round(n * 10) / 10).toLocaleString('de-DE');
const fmtG = n => r1(n).replace(/,0$/, '');
const fmtK = n => Math.round(n).toLocaleString('de-DE');
const fmtQ = q => q === 0.5 ? '½' : q % 1 ? Math.floor(q) + '½' : String(q);

/* Datum als Text „2026-12-07“ in Ortszeit */
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k || '');
function dayLabel(k) {
  const t = dkey();
  if (k === t) return 'Heute';
  if (k === dadd(t, -1)) return 'Gestern';
  return dparse(k).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}
const dayLong = k => dparse(k).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const dayShort = k => dparse(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

/* ---------- Symbole ---------- */
const svg = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  back: '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fwd: '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M2 2l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: svg('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 20),
  plusBig: svg('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', 30),
  refresh: svg('<path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  pen: svg('<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 20),
  barcode: svg('<path d="M3 5v14M6 5v14M9.5 5v14M12 5v14M15.5 5v14M18 5v14M21 5v14" stroke="currentColor" stroke-width="1.8"/>'),
  bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  own: svg('<path d="M5 4h10l4 4v12H5z M14 4v5h5M9 13h6M12 10v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'),
  pause: svg('<path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', 18),
  trash: svg('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 17)
};
/* Nährwert-Symbole (Startseite, Analyse) */
const NI = {
  kcal: '<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  sugar: '<rect x="5" y="5" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 10h.01M15 14h.01M12 12h.01" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  fiber: '<path d="M12 21V8M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zm0 3c3 0 5-2 5-5-3 0-5 2-5 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  protein: '<ellipse cx="12" cy="13" rx="6" ry="8" fill="none" stroke="currentColor" stroke-width="2"/>',
  fat: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  salt: '<path d="M9 9h6l1 11H8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 9c0-3 1.5-5 3-5s3 2 3 5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 6.5h.01M13 6.5h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  carbs: '<path d="M12 21V7M12 7l-3-3M12 7l3-3M12 11l-3-2M12 11l3-2M12 15l-3-2M12 15l3-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  fluid: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="currentColor"/>'
};

/* ---------- Mahlzeiten ----------
   Anker: Frühstück, Mittag, Abend. Die übrigen erscheinen nur, wenn belegt. „snack“ (Version 1) gilt als Nachmittags. */
const MEALS = [
  { id: 'zeitig', name: 'Früh', c: 'violett', anchor: false },
  { id: 'frueh', name: 'Frühstück', c: 'orange', anchor: true },
  { id: 'vormittag', name: 'Vormittags', c: 'gelb', anchor: false },
  { id: 'mittag', name: 'Mittag', c: 'gruen', anchor: true },
  { id: 'nachmittag', name: 'Nachmittags', c: 'rosa', anchor: false },
  { id: 'abend', name: 'Abend', c: 'blau', anchor: true },
  { id: 'spaet', name: 'Spät', c: 'petrol', anchor: false }
];
const FARBEN = {
  gruen: ['#E4F2D8', '#2B6413'], orange: ['#FDEBDB', '#A65208'], blau: ['#E1ECFB', '#134E99'], rosa: ['#FCE5EE', '#9C2A5C'],
  violett: ['#ECE8FD', '#4A35A8'], gelb: ['#FBF1CF', '#7A5C00'], petrol: ['#DBF2EF', '#086159']
};
const mealId = id => id === 'snack' ? 'nachmittag' : id;
const meal = id => MEALS.find(m => m.id === mealId(id)) || MEALS[4];
function mealNow() { const h = new Date().getHours(); return h < 6 ? 'zeitig' : h < 10 ? 'frueh' : h < 12 ? 'vormittag' : h < 14 ? 'mittag' : h < 17 ? 'nachmittag' : h < 21 ? 'abend' : 'spaet'; }

/* ---------- Nährwerte ----------
   n = [kcal, Eiweiß, Fett, Kohlenhydrate, Zucker, Ballaststoffe, Salz, Wasser] je 100 g/ml.
   Flüssigkeit eines Eintrags: Getränke (ml) zählen ganz, Lebensmittel mit ihrem Wasseranteil. */
const K = { kcal: 0, p: 1, f: 2, c: 3, sugar: 4, fiber: 5, salt: 6, water: 7 };
/* Sollwerte: max = Obergrenze (Ampel), min = Mindestziel, rest = Richtwert */
const NUTS = [
  { k: 'kcal', name: 'Kalorien', ab: 'kcal', unit: 'kcal', kind: 'max', icon: 'kcal' },
  { k: 'f', name: 'Fett', ab: 'F', unit: 'g', kind: 'max', icon: 'fat' },
  { k: 'c', name: 'Kohlenhydrate', ab: 'KH', unit: 'g', kind: 'rest', icon: 'carbs' },
  { k: 'sugar', name: 'davon Zucker', ab: 'Zu', unit: 'g', kind: 'max', icon: 'sugar', sub: true },
  { k: 'fiber', name: 'Ballaststoffe', ab: 'Bal', unit: 'g', kind: 'min', icon: 'fiber' },
  { k: 'p', name: 'Eiweiß', ab: 'Ew', unit: 'g', kind: 'min', icon: 'protein' },
  { k: 'salt', name: 'Salz', ab: 'Sa', unit: 'g', kind: 'max', icon: 'salt' },
  { k: 'fluid', name: 'Flüssigkeit', ab: 'H₂O', unit: 'l', kind: 'min', icon: 'fluid' }
];
const nut = k => NUTS.find(x => x.k === k);
const ANALYSE_ORDER = ['kcal', 'f', 'c', 'sugar', 'fiber', 'p', 'salt', 'fluid']; // wie auf der Nährwerttabelle
const HOME_ORDER = ANALYSE_ORDER; // Startseite ebenfalls klassisch (Wunsch Jörg)
/* Ampel für Obergrenzen: bis 80 % grün, bis 90 gelb, bis 100 orange, bis 115 rot, darüber dunkelrot */
const AMPEL = [[80, 'ok', '#6FB26A'], [90, 'warn', '#E5C04B'], [100, 'near', '#F0A35E'], [115, 'over', '#E0675A'], [Infinity, 'way', '#9E2419']];
const AMPEL_STD = [80, 90, 100, 115];
function ampelOf() { const p = person(), a = p && p.profile && p.profile.amp; return Array.isArray(a) && a.length === 4 ? a : AMPEL_STD; }
function barColor(k, val, goal) {
  const n = nut(k), pct = goal > 0 ? val / goal * 100 : 0;
  if (n.kind === 'max') { const t = ampelOf(); return AMPEL[[0, 1, 2, 3].find(i => pct <= t[i]) ?? 4][2]; }
  if (n.kind === 'min') return pct >= 100 ? '#6FB26A' : k === 'fluid' ? '#8EC5E8' : '#A9B7B0';
  return '#A9B7B0';
}
const textColor = c => c === '#9E2419' ? '#9E2419' : c === '#E0675A' ? '#B3362A' : c === '#F0A35E' ? '#A65208' : c === '#E5C04B' ? '#7A5C00' : c === '#6FB26A' ? '#2B6413' : '#5E6863';

/* Eingebaute Portionen: Stichwort im Namen → Einheiten mit Gramm (die erste ist die Standard-Einheit) */
const PORTIONEN = [
  [/\bapfel\b(?!.*(saft|mus|kuchen|essig|wein|schorle))/, [['Stück', 150], ['klein', 110], ['groß', 200]]],
  [/\bbanane\b(?!.*(quark|nektar|saft))/, [['Stück', 120], ['klein', 90], ['groß', 150]]],
  [/\b(birne|orange|pfirsich|nektarine)\b(?!.*(saft|nektar))/, [['Stück', 150], ['klein', 110], ['groß', 200]]],
  [/\b(mandarine|clementine|kiwi|pflaume|aprikose)\b(?!.*(saft|nektar|mus))/, [['Stück', 70], ['groß', 100]]],
  [/\btomate\b(?!.*(mark|sosse|sauce|saft|ketchup|suppe))/, [['Stück', 80], ['klein', 50], ['groß', 120]]],
  [/\b(kartoffel)\b(?!.*(pures|brei|salat|chips|puffer|knodel|gratin))/, [['Stück', 90], ['klein', 60], ['groß', 140]]],
  [/\b(mohre|karotte)\b(?!.*saft)/, [['Stück', 80], ['klein', 50], ['groß', 120]]],
  [/\bpaprika\b/, [['Stück', 150], ['halbe', 75]]],
  [/\bgurke\b/, [['Scheibe', 10], ['halbe', 200]]],
  [/\b(huhnerei|ei)\b(?!.*(nudel|likor|salat|teigwar))/, [['Stück', 60], ['klein', 50], ['groß', 70]]],
  [/brotchen|semmel|croissant|brezel/, [['Stück', 60], ['klein', 45], ['groß', 80]]],
  [/\bbrot\b|vollkornbrot|mischbrot|roggenbrot|toast/, [['Scheibe', 45], ['dünn', 30], ['dick', 60]]],
  [/gouda|emmentaler|kase|kase\b|tilsiter|edamer|salami|schinken|wurst/, [['Scheibe', 20], ['dick', 30]]],
  [/joghurt|skyr|quark|pudding/, [['Becher', 150], ['Löffel', 20]]],
  [/butter|margarine/, [['TL', 5], ['EL', 12], ['aufs Brot', 8]]],
  [/\bol\b|olivenol|rapsol|sonnenblumenol/, [['TL', 4], ['EL', 10]]],
  [/marmelade|konfiture|honig|nuss-nougat|nougatcreme/, [['TL', 10], ['EL', 20]]],
  [/zucker\b/, [['TL', 5], ['Stück', 3]]],
  [/haferflocken|hafer flocken|musli|cornflakes/, [['Portion', 50], ['EL', 10]]],
  [/nudel|teigwaren|spaghetti|reis\b|reis,/, [['Teller', 250], ['Beilage', 150]]],
  [/schokolade/, [['Rippe', 10], ['Riegel', 25], ['Tafel', 100]]],
  [/kuchen|torte/, [['Stück', 100], ['klein', 70]]],
  [/nusse|mandel|walnuss|haselnuss|erdnuss/, [['Handvoll', 25]]],
  [/kaffee|tee\b|tee \(|kakao|cappuccino/, [['Tasse', 250], ['Becher', 300]]],
  [/milch|saft|nektar|schorle|limonade|cola|wasser/, [['Glas', 200], ['Flasche', 500]]],
  [/bier/, [['0,33 l', 330], ['0,5 l', 500]]],
  [/wein|sekt/, [['Glas', 150], ['0,2 l', 200]]]
];
function portionsOf(f) {
  if (f.portions && f.portions.length) return f.portions;
  const k = norm(f.name);
  const hit = PORTIONEN.find(([re]) => re.test(k));
  return hit ? hit[1].map(([n, g]) => ({ n, g })) : [{ n: 'Portion', g: 100 }];
}

/* Getränke ohne Suche */
const DRINKS = {
  'd-wasser': { id: 'd-wasser', name: 'Wasser', n: [0, 0, 0, 0, 0, 0, 0, 100], unit: 'ml', drink: true, portions: [] },
  'd-tee': { id: 'd-tee', name: 'Tee', n: [1, 0, 0, 0.2, 0, 0, 0, 99.6], unit: 'ml', drink: true, portions: [] },
  'd-kaffee': { id: 'd-kaffee', name: 'Kaffee', n: [2, 0.2, 0, 0.3, 0, 0, 0, 98.6], unit: 'ml', drink: true, portions: [] }
};
const DRINK_SIZES = [100, 150, 200, 250, 330, 500];
function drinkSizes() { const p = person(), a = p && p.profile && p.profile.drinks; return Array.isArray(a) && a.length ? a : DRINK_SIZES; }

/* ---------- Bundeslebensmittelschlüssel ----------
   bls.json (aus BLS 4.0, Max Rubner-Institut, CC BY 4.0): rows = [code, name, kcal, eiweiss, fett, kh, zucker, ballaststoffe, salz, wasser] je 100 g.
   Wird beim Start im Hintergrund geladen; der Browser hält die Datei danach im Zwischenspeicher. */
let BLS = null, blsLoading = null;
function loadBls() {
  if (BLS) return Promise.resolve(BLS);
  if (!blsLoading) blsLoading = fetch('bls.json?v=' + APP_VERSION).then(r => { if (!r.ok) throw new Error('BLS HTTP ' + r.status); return r.json(); })
    .then(j => { BLS = j.rows.map(r => ({ code: r[0], name: r[1], n: r.slice(2, 10), key: norm(r[1]), keyC: norm(r[1]).replace(/[^a-z0-9]+/g, '') }));
      BLS.byId = Object.fromEntries(BLS.map(b => ['bls-' + b.code, b])); return BLS; })
    .catch(e => { blsLoading = null; throw e; });
  return blsLoading;
}
const isDrinkName = name => /getrank|saft|nektar|schorle|limonade|\bcola\b|\bbier\b|\bwein\b|\bsekt\b|\bmilch\b(?!.*(pulver|schokolade|brot|reis|brei))|\btee\b|kaffee \(getrank|\bwasser\b/.test(norm(name));
const blsFood = id => { const b = BLS && BLS.byId[id]; return b ? { id, name: b.name, n: b.n, unit: isDrinkName(b.name) ? 'ml' : 'g', portions: [], src: 'bls' } : null; };

/* ---------- Daten ----------
   naehrwerte.json: { v:2, people: [{id, name, profile, custom}], foods: {id: food}, log: {person: {tag: [eintrag]}},
                      pause: {person: {tag: true}}, weight: {person: {tag: kg}} }
   profile: { sex: 'm'|'w', born, cm, kg, pal, deficit (%), targetKg }; custom: { kcal, p, f, c, sugar, fiber, salt, fluid } – eigene Werte statt berechneter
   food: { id, name, brand, ean, n:[8 Werte] je 100, unit:'g'|'ml', portions:[{n,g}], src, fav, used, last, lastG, lastU, byMeal:{meal:n}, hidden }
   eintrag: { id, meal, food, name, g, u (Einheit), q (Anzahl), n:[…] je 100 (bei g == null absolut), est (geschätzt), unit } */
const DEFAULT_PEOPLE = [
  { id: 'joerg', name: 'Jörg', profile: { sex: 'm', born: 1965, cm: 178, kg: 80, pal: 1.4, deficit: 15, targetKg: 0 }, custom: {} },
  { id: 'anne', name: 'Anne', profile: { sex: 'w', born: 1965, cm: 166, kg: 65, pal: 1.4, deficit: 15, targetKg: 0 }, custom: {} }
];
function ensureDoc(doc) {
  doc = doc && typeof doc === 'object' ? doc : {};
  if (!Array.isArray(doc.people) || !doc.people.length) doc.people = clone(DEFAULT_PEOPLE);
  doc.people.forEach(p => {
    const def = DEFAULT_PEOPLE.find(x => x.id === p.id) || DEFAULT_PEOPLE[0];
    p.profile = Object.assign({}, def.profile, p.profile || {});
    if (!p.custom || typeof p.custom !== 'object') p.custom = {};
    delete p.goals; // Version 1: feste Ziele, jetzt berechnet
  });
  for (const k of ['foods', 'log', 'weight', 'pause']) if (!doc[k] || typeof doc[k] !== 'object') doc[k] = {};
  doc.v = 2;
  return doc;
}
const emptyDoc = () => ensureDoc({});
const food = id => (view.foods[id] && !view.foods[id].hidden ? view.foods[id] : null) || blsFood(id) || null;
const person = (id = who()) => view.people.find(p => p.id === id) || null;
const dayEntries = (k, p = who()) => ((view.log[p] || {})[k] || []);
const isPause = (k, p = who()) => !!((view.pause[p] || {})[k]);
const nOf = e => { const n = (e.n || []).map(Number); while (n.length < 8) n.push(0); return n; };
/* Werte eines Eintrags als Objekt mit kcal, p, f, c, sugar, fiber, salt, fluid (l), drink (ml) */
function entryVals(e) {
  const n = nOf(e), m = e.g == null ? 1 : e.g / 100;
  const o = {}; Object.entries(K).forEach(([k, i]) => { if (k !== 'water') o[k] = n[i] * m; });
  const ml = e.g != null && e.unit === 'ml' ? e.g : 0;
  o.drink = ml; o.foodWater = e.g != null && e.unit !== 'ml' ? n[7] * m : 0;
  o.fluid = (ml + o.foodWater) / 1000;
  return o;
}
function sumVals(list) {
  const s = { kcal: 0, p: 0, f: 0, c: 0, sugar: 0, fiber: 0, salt: 0, fluid: 0, drink: 0, foodWater: 0 };
  list.forEach(e => { const v = entryVals(e); Object.keys(s).forEach(k => { s[k] += v[k] || 0; }); });
  return s;
}

/* ---------- Ziele ----------
   Grundumsatz nach Mifflin-St Jeor; Ziel = Grundumsatz × PAL × (1 − Unterdeckung), nie unter Grundumsatz bzw. 1.500 (m) / 1.200 (w) kcal. */
function bmrOf(pr, kg) { const age = new Date().getFullYear() - num(pr.born); return 10 * kg + 6.25 * num(pr.cm) - 5 * age + (pr.sex === 'w' ? -161 : 5); }
function currentKg(p) {
  const W = view.weight[p.id] || {}, last = Object.keys(W).sort().pop();
  const h = healthOf(p.id);
  if (h && h.weightKg && (!last || (h.weightDate || '') >= last)) return num(h.weightKg);
  return last ? num(W[last]) : num(p.profile.kg);
}
function goalsOf(p = person()) {
  const pr = p.profile, kg = p._kg || currentKg(p), bmr = bmrOf(pr, kg), tdee = bmr * num(pr.pal || 1.4);
  const floor = Math.max(bmr, pr.sex === 'w' ? 1200 : 1500);
  const kcal = Math.round(Math.max(tdee * (1 - num(pr.deficit) / 100), floor) / 10) * 10;
  const auto = { kcal, p: Math.round(1.6 * kg), f: Math.round(kcal * 0.3 / 9), sugar: 50, fiber: 30, salt: 6, fluid: Math.round(35 * kg / 100) / 10 };
  auto.c = Math.max(0, Math.round((kcal - auto.p * 4 - auto.f * 9) / 4));
  const g = { ...auto };
  Object.entries(p.custom || {}).forEach(([k, v]) => { if (v != null && v !== '' && num(v) > 0) g[k] = num(v); });
  if (!(p.custom || {}).c && ((p.custom || {}).kcal || (p.custom || {}).p || (p.custom || {}).f)) g.c = Math.max(0, Math.round((g.kcal - g.p * 4 - g.f * 9) / 4));
  return { ...g, auto, bmr, tdee, kg, floor };
}
function forecast(p = person()) {
  const g = goalsOf(p), daily = g.tdee - g.kcal, toLose = g.kg - num(p.profile.targetKg);
  if (!num(p.profile.targetKg) || !(daily > 50) || !(toLose > 0.2)) return null;
  const days = Math.round(toLose * 7000 / daily);
  return { days, date: dadd(dkey(), days), perWeek: daily * 7 / 7000 };
}

/* Apple Health: ein Kurzbefehl schreibt /naehrwerte-health-<person>.json: { "date", "activeKcal", "weightKg", "weightDate" } */
const health = lsGet('health', {});
const healthOf = pid => health[pid] || null;
async function loadHealth() {
  for (const p of view.people) {
    try {
      const r = await dbxDownload('/naehrwerte-health-' + p.id + '.json');
      if (r && r.data) health[p.id] = r.data;
    } catch (e) {}
  }
  lsSet('health', health);
}
const activeToday = (pid, d) => { const h = healthOf(pid); return h && h.date === d ? num(h.activeKcal) : 0; };

function applyOp(doc, op) {
  switch (op.t) {
    case 'add': {
      const L = doc.log[op.p] || (doc.log[op.p] = {}), day = L[op.day] || (L[op.day] = []);
      if (!day.some(e => e.id === op.e.id)) day.push(clone(op.e));
      if (doc.pause[op.p]) delete doc.pause[op.p][op.day];
      if (op.e.food && !DRINKS[op.e.food]) {
        if (!doc.foods[op.e.food] && op.copy) doc.foods[op.e.food] = clone(op.copy);
        const f = doc.foods[op.e.food];
        if (f) {
          f.used = (f.used || 0) + 1; f.last = op.at; delete f.hidden;
          if (op.e.g) { f.lastG = op.e.g; f.lastU = op.e.u || ''; }
          const bm = f.byMeal || (f.byMeal = {}); bm[op.e.meal] = (bm[op.e.meal] || 0) + 1;
        }
      }
      break;
    }
    case 'set': {
      const day = (doc.log[op.p] || {})[op.day]; const e = day && day.find(x => x.id === op.id); if (!e) break;
      Object.assign(e, op.patch);
      if (op.moveTo && op.moveTo !== op.day) {
        day.splice(day.indexOf(e), 1); if (!day.length) delete doc.log[op.p][op.day];
        const L = doc.log[op.p]; (L[op.moveTo] || (L[op.moveTo] = [])).push(e);
      }
      if (e.food && doc.foods[e.food] && e.g) { doc.foods[e.food].lastG = e.g; doc.foods[e.food].lastU = e.u || ''; }
      break;
    }
    case 'del': { const day = (doc.log[op.p] || {})[op.day]; if (day) { const i = day.findIndex(x => x.id === op.id); if (i >= 0) day.splice(i, 1); if (!day.length) delete doc.log[op.p][op.day]; } break; }
    case 'food': {
      const old = doc.foods[op.f.id] || {};
      doc.foods[op.f.id] = { ...old, ...clone(op.f) };
      ['used', 'last', 'lastG', 'lastU', 'byMeal', 'fav'].forEach(k => { if (old[k] != null) doc.foods[op.f.id][k] = old[k]; });
      break;
    }
    case 'delFood': if (doc.foods[op.id]) doc.foods[op.id].hidden = true; break; // nur ausblenden: alte Einträge verweisen darauf
    case 'fav': if (doc.foods[op.id]) doc.foods[op.id].fav = !!op.on; else if (op.copy) doc.foods[op.id] = { ...clone(op.copy), fav: !!op.on }; break;
    case 'profile': { const p = doc.people.find(x => x.id === op.p); if (p) { p.profile = { ...p.profile, ...op.profile }; p.custom = { ...op.custom }; } break; }
    case 'weight': { const W = doc.weight[op.p] || (doc.weight[op.p] = {}); if (op.kg) W[op.day] = op.kg; else delete W[op.day]; break; }
    case 'pause': { const P = doc.pause[op.p] || (doc.pause[op.p] = {}); if (op.on) P[op.day] = true; else delete P[op.day]; break; }
    case 'replaceAll': { const d = ensureDoc(clone(op.doc)); Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, d); break; }
  }
}

const store = {
  base: ensureDoc(lsGet('base', null) || emptyDoc()),
  rev: lsGet('rev', null),
  pending: lsGet('pending', []),
  lastSync: lsGet('lastSync', 0),
  status: 'idle', error: ''
};
let view = computeView();
function computeView() { const d = ensureDoc(clone(store.base)); store.pending.forEach(op => applyOp(d, op)); return d; }
function persist() { lsSet('base', store.base); lsSet('rev', store.rev); lsSet('pending', store.pending); lsSet('lastSync', store.lastSync); }
function commit(op, noRender) {
  op.at = op.at || new Date().toISOString();
  store.pending.push(op); persist(); view = computeView(); if (!noRender) render(); scheduleSync();
}
const who = () => lsGet('who', '');

/* ---------- Dropbox ---------- */
const auth = { refresh: lsGet('refresh', null), access: null, exp: 0 };
const connected = () => !!auth.refresh;
const redirectUri = () => location.origin + location.pathname;
const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function b64url(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function pkce() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  return { verifier, challenge };
}
// PKCE vorab erzeugen; der Anmelde-Knopf ist ein echter Link, weil iOS (Home-Bildschirm) per Script geöffnete Fenster blockiert
let prepared = null;
function preparePkce() {
  prepared = null;
  pkce().then(x => { prepared = x; if (route().v === 'settings' || !connected()) { if (!typing()) render(); } }).catch(err => toast('Anmeldung nicht möglich: ' + err.message));
}
preparePkce();
function loginHref(withRedirect) {
  if (!prepared) return '';
  const p = new URLSearchParams({ client_id: DROPBOX_APP_KEY, response_type: 'code', code_challenge: prepared.challenge, code_challenge_method: 'S256', token_access_type: 'offline' });
  if (withRedirect) p.set('redirect_uri', redirectUri());
  return 'https://www.dropbox.com/oauth2/authorize?' + p;
}
function rememberLogin(withRedirect) {
  if (!prepared) return false;
  lsSet('verifier', prepared.verifier); lsSet('withRedirect', withRedirect);
  return true;
}
async function tokenRequest(params) {
  const r = await fetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: DROPBOX_APP_KEY, ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.error || ('HTTP ' + r.status)); e.code = j.error; throw e; }
  return j;
}
async function finishLogin(code) {
  const verifier = lsGet('verifier', null);
  if (!verifier) throw new Error('Anmeldung bitte neu starten.');
  const params = { grant_type: 'authorization_code', code: code.trim(), code_verifier: verifier };
  if (lsGet('withRedirect', false)) params.redirect_uri = redirectUri();
  const j = await tokenRequest(params);
  auth.refresh = j.refresh_token; auth.access = j.access_token; auth.exp = Date.now() + (j.expires_in - 60) * 1000;
  lsSet('refresh', auth.refresh); lsDel('verifier'); lsDel('withRedirect');
}
function logout() {
  auth.refresh = null; auth.access = null; lsDel('refresh'); store.status = 'off';
  ['base', 'rev', 'pending', 'lastSync'].forEach(lsDel); // nichts von euren Daten auf dem Gerät zurücklassen
  store.base = emptyDoc(); store.rev = null; store.pending = [];
  view = computeView(); render();
}
async function accessToken() {
  if (auth.access && Date.now() < auth.exp) return auth.access;
  try {
    const j = await tokenRequest({ grant_type: 'refresh_token', refresh_token: auth.refresh });
    auth.access = j.access_token; auth.exp = Date.now() + (j.expires_in - 60) * 1000; return auth.access;
  } catch (e) {
    if (e.code === 'invalid_grant') { logout(); throw new Error('Dropbox-Anmeldung abgelaufen – bitte neu verbinden.'); }
    throw e;
  }
}
const dbxArg = o => JSON.stringify(o).replace(/[\u007f-￿]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
async function dbxDownload(path = DATA_PATH) {
  const r = await fetch('https://content.dropboxapi.com/2/files/download', {
    method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Dropbox-API-Arg': dbxArg({ path }) }
  });
  if (r.status === 409) { const t = await r.text(); if (t.includes('not_found')) return null; throw new Error('Dropbox: ' + t.slice(0, 120)); }
  if (!r.ok) throw new Error('Dropbox HTTP ' + r.status);
  const metaHdr = r.headers.get('Dropbox-API-Result');
  const data = await r.json();
  let rev = metaHdr ? JSON.parse(metaHdr).rev : null;
  if (!rev) { const m = await dbxApi('files/get_metadata', { path }).catch(() => null); if (m) rev = m.rev; }
  return { data, rev };
}
async function dbxApi(ep, body) {
  const r = await fetch('https://api.dropboxapi.com/2/' + ep, { method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Dropbox (' + r.status + ')'); return r.json();
}
async function dbxPutFile(path, blob) {
  const r = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': dbxArg({ path, mode: 'add', autorename: true, mute: true }) }, body: blob });
  if (!r.ok) throw new Error('Hochladen fehlgeschlagen (' + r.status + ')'); return r.json();
}
async function dbxUpload(doc, rev) {
  const mode = rev ? { '.tag': 'update', update: rev } : { '.tag': 'add' };
  const r = await fetch('https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': dbxArg({ path: DATA_PATH, mode, autorename: false, mute: true, strict_conflict: true }) },
    body: new Blob([JSON.stringify(doc, null, 1)], { type: 'application/octet-stream' })
  });
  if (r.status === 409) return { conflict: true };
  if (!r.ok) throw new Error('Dropbox HTTP ' + r.status);
  const j = await r.json(); return { rev: j.rev };
}

let syncTimer = null, syncing = null, syncAgain = false;
function scheduleSync() { if (!connected()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), 900); }
async function sync(manual) {
  if (!connected()) { if (manual) { toast('Noch nicht mit Dropbox verbunden'); location.hash = '#/einstellungen'; } return; }
  if (syncing) { syncAgain = true; return syncing; }
  store.status = 'busy'; renderStatus();
  syncing = (async () => {
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const sent = store.pending.length;
        if (!sent) {
          const remote = await dbxDownload();
          if (remote) { if (remote.rev !== store.rev) { store.base = ensureDoc(remote.data); store.rev = remote.rev; } }
          else { const up = await dbxUpload(computeView(), null); if (up.conflict) continue; store.base = computeView(); store.rev = up.rev; }
          break;
        }
        const up = await dbxUpload(computeView(), store.rev);
        if (up.conflict) { // jemand anderes hat gespeichert: neu laden, eigene Änderungen darauf anwenden
          const remote = await dbxDownload();
          if (remote) { store.base = ensureDoc(remote.data); store.rev = remote.rev; } else store.rev = null;
          continue;
        }
        store.base = clone(store.base); store.pending.slice(0, sent).forEach(op => applyOp(store.base, op));
        store.pending = store.pending.slice(sent); store.rev = up.rev;
        if (!store.pending.length) break;
      }
      store.lastSync = Date.now(); store.status = 'ok'; store.error = '';
    } catch (e) {
      store.status = navigator.onLine === false ? 'offline' : 'err';
      store.error = e.message || String(e);
      if (manual) toast(store.status === 'offline' ? 'Offline – Änderungen bleiben gespeichert' : store.error);
    } finally {
      persist(); view = computeView(); syncing = null;
      if (!typing()) render(); else renderStatus();
      if (syncAgain) { syncAgain = false; scheduleSync(); }
    }
  })();
  return syncing;
}
const typing = () => !!document.querySelector('input:focus,textarea:focus,select:focus');
function statusInfo() {
  if (!connected()) return { cls: '', text: 'Nicht mit Dropbox verbunden – hier einrichten' };
  if (store.status === 'busy') return { cls: 'busy', text: 'Wird abgeglichen …' };
  if (store.status === 'offline') return { cls: 'busy', text: 'Offline – Änderungen werden später gespeichert' };
  if (store.status === 'err') return { cls: 'err', text: 'Abgleich fehlgeschlagen – erneut versuchen' };
  if (store.pending.length) return { cls: 'busy', text: 'Änderungen noch nicht gespeichert' };
  return { cls: 'ok', text: 'Dropbox synchron' + (store.lastSync ? ' · ' + fmtTime(store.lastSync) : '') };
}

function renderStatus() {
  document.querySelectorAll('[data-status]').forEach(el => { const s = statusInfo(); el.innerHTML = `<span class="dot ${s.cls}"></span>${esc(s.text)}`; });
  document.querySelectorAll('[data-act="refresh"]').forEach(b => b.classList.toggle('spin', store.status === 'busy'));
}

/* ---------- Open Food Facts (Markenprodukte, Lizenz ODbL) ---------- */
const OFF_FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,serving_size,quantity,product_quantity';
const offCache = {}; // gefundene Produkte, die noch nicht eingetragen sind
function offToFood(p) {
  const m = p.nutriments || {};
  let kcal = m['energy-kcal_100g'];
  if (kcal == null && m.energy_100g != null) kcal = m.energy_100g / 4.184;
  if (kcal == null) return null;
  const name = (p.product_name_de || p.product_name || '').trim() || 'Produkt ' + p.code;
  const qty = String(p.quantity || '');
  const unit = /\d\s*(ml|cl|l)\b/i.test(qty) ? 'ml' : 'g';
  const portions = [];
  const sq = num(p.serving_quantity);
  if (sq > 0 && sq < 3000) { let nm = String(p.serving_size || '').replace(/\(.*?\)/g, '').replace(/^\s*1\s+/, '').trim(); if (!nm || /\d/.test(nm) || nm.length > 16) nm = 'Portion'; portions.push({ n: nm, g: Math.round(sq * 10) / 10 }); }
  const pq = num(p.product_quantity);
  if (pq > 0 && pq <= 1500 && pq !== sq) portions.push({ n: 'ganze Packung', g: pq });
  const v = x => Math.round(num(x) * 10) / 10;
  return { id: 'off-' + p.code, name, brand: String(p.brands || '').split(',')[0].trim(), ean: String(p.code), n: [Math.round(num(kcal)), v(m.proteins_100g), v(m.fat_100g), v(m.carbohydrates_100g), v(m.sugars_100g), v(m.fiber_100g), v(m.salt_100g), unit === 'ml' ? 90 : 0], unit, portions, src: 'off' };
}
async function offProduct(ean) {
  const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(ean) + '?fields=' + OFF_FIELDS);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Open Food Facts antwortet nicht (' + r.status + ')');
  const j = await r.json();
  return j.status === 1 && j.product ? offToFood({ ...j.product, code: j.product.code || ean }) : null;
}
async function offSearch(q) {
  const p = new URLSearchParams({ search_terms: q, search_simple: 1, action: 'process', json: 1, page_size: 30, fields: OFF_FIELDS });
  const r = await fetch('https://de.openfoodfacts.org/cgi/search.pl?' + p);
  if (!r.ok) throw new Error('Open Food Facts antwortet nicht (' + r.status + ')');
  const j = await r.json();
  return (j.products || []).map(offToFood).filter(Boolean);
}
const foodAny = id => food(id) || offCache[id] || DRINKS[id] || null;
/* Für den Eintrag: Kopie des Lebensmittels, die in „Meine Lebensmittel“ landet */
function foodCopy(f) { const c = clone(f); ['used', 'last', 'lastG', 'lastU', 'fav', 'hidden', 'byMeal'].forEach(k => delete c[k]); return c; }

function vScan(d, ml) {
  return `<div class="screen">
    ${miniBar(d)}<header class="top">${topBar('#/neu/' + d + '/' + ml, '')}<h1>Strichcode</h1><div class="sub">${meal(ml).name} · ${esc(dayLabel(d))}</div></header>
    <main class="content">
      <div class="scanbox"><video id="scanvideo" playsinline muted></video><div class="scanline"></div><div class="scanmsg" id="scanmsg">Kamera wird gestartet …</div></div>
      <form class="addform" data-act="ean">${I.barcode}<input id="ean" inputmode="numeric" pattern="[0-9]*" placeholder="oder Nummer eintippen" autocomplete="off"><button class="textbtn strong">Suchen</button></form>
      <p class="hint">Nährwerte von Markenprodukten kommen aus Open Food Facts. Ist ein Produkt dort nicht bekannt, kannst du es selbst anlegen.</p>
    </main></div>`;
}
let scanner = null, scanBusy = false;
function loadScript(src) { return new Promise((ok, no) => { if (window.ZXing) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Scanner konnte nicht geladen werden')); document.head.appendChild(s); }); }
async function startScan() {
  const msg = t => { const m = $('#scanmsg'); if (m) m.textContent = t; };
  try {
    await loadScript('lib/zxing.min.js?v=1');
    if (route().v !== 'scan') return;
    const hints = new Map(); const F = ZXing.BarcodeFormat;
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E]);
    stopScan(); scanner = new ZXing.BrowserMultiFormatReader(hints, 300);
    await scanner.decodeFromConstraints({ video: { facingMode: 'environment' } }, 'scanvideo', (res) => { if (res && !scanBusy) { scanBusy = true; if (navigator.vibrate) navigator.vibrate(30); stopScan(); lookupEan(res.getText()); } });
    msg('Strichcode in den Rahmen halten');
  } catch (e) {
    msg(/Permission|NotAllowed/i.test(e.name + e.message) ? 'Kein Zugriff auf die Kamera. In den Einstellungen erlauben oder die Nummer eintippen.' : 'Kamera nicht verfügbar – Nummer bitte eintippen.');
  }
}
function stopScan() { if (scanner) { try { scanner.reset(); } catch (e) {} scanner = null; } }
async function lookupEan(ean) {
  ean = String(ean).replace(/\D/g, ''); const r = route(); scanBusy = true;
  const m = $('#scanmsg'); if (m) m.textContent = 'Suche ' + ean + ' …';
  const mine = Object.values(view.foods).find(f => f.ean === ean && !f.hidden);
  try {
    let f = mine || null;
    if (!f) { f = await offProduct(ean); if (f) offCache[f.id] = f; }
    if (route().v !== 'scan') return;
    if (f) location.hash = `#/menge/${r.d}/${r.ml}/${encodeURIComponent(f.id)}`;
    else { toast('Nicht bei Open Food Facts – bitte selbst anlegen'); location.hash = `#/lebensmittel/neu/${r.d}/${r.ml}/${ean}`; }
  } catch (e) { toast(e.message); if (m) m.textContent = 'Fehler – noch einmal versuchen'; setTimeout(() => { scanBusy = false; if (route().v === 'scan') startScan(); }, 1500); return; }
  finally { if (route().v !== 'scan') scanBusy = false; }
}


/* ---------- Suche ---------- */
function searchMine(q) {
  const k = norm(q), toks = k.split(' ').filter(Boolean);
  return Object.values(view.foods).filter(f => !f.hidden && f.n && toks.every(t => norm(f.name + ' ' + (f.brand || '')).includes(t)))
    .sort((a, b) => (b.used || 0) - (a.used || 0)).slice(0, 12);
}
/* Alltagswörter → Wörter im BLS */
const SYN = { ei: 'huhnerei', eier: 'huhnerei', spiegelei: 'huhnerei gebraten', nudeln: 'teigwaren', nudel: 'teigwaren', pasta: 'teigwaren', spaghetti: 'teigwaren',
  brotchen: 'weizenbrotchen', semmel: 'weizenbrotchen', kartoffeln: 'kartoffel', tomaten: 'tomate', mohren: 'mohre', karotte: 'mohre', karotten: 'mohre', mohrrube: 'mohre',
  huhn: 'hahnchen', quark: 'speisequark' };
const wordRe = t => new RegExp('(^|[^a-z0-9])' + t.replace(/[^a-z0-9]/g, '') + '($|[^a-z0-9])');
function searchBls(q) {
  if (!BLS) return [];
  const k = norm(q), raw = k.split(' ').filter(Boolean); if (!raw.length) return [];
  const toks = raw.map(t => [...(SYN[t] ? [SYN[t].split(' ')[0]] : []), t]); // je Wort: zuerst sein BLS-Wort, sonst es selbst
  const mine = new Set(Object.keys(view.foods).filter(id => !view.foods[id].hidden));
  const qc = k.replace(/[^a-z0-9]+/g, ''), hits = [];
  for (const b of BLS) {
    let s = b.key.length / 60, ok = true;
    for (const alts of toks) {
      const t = alts.find(x => b.key.includes(x) || b.keyC.includes(x));
      if (!t) { ok = false; break; }
      if (wordRe(t).test(b.key)) s -= 2; else if (!new RegExp('(^|[^a-z])' + t).test(b.key)) s += 3;
    }
    if (!ok || mine.has('bls-' + b.code)) continue; // eigene stehen schon unter „Meine“
    const first = b.key.split(/[^a-z0-9]+/)[0];
    if (toks[0].includes(first)) s -= toks[0].length > 1 && toks[0].indexOf(first) === 0 ? 8 : 6; else if (!toks[0].some(t => first.startsWith(t))) s += 4;
    if (b.keyC === qc) s -= 20; else if (raw.length === 1 && b.keyC.startsWith(qc) && !toks[0].includes(first)) s -= 4;
    if (/\b(roh|frisch|getrank)\b/.test(b.key)) s -= 1;
    if (/\b(pulver|getrocknet|konserve|glutenfrei|laktosefrei|entkoffeiniert)\b/.test(b.key)) s += 1.5;
    hits.push([s, b]);
  }
  return hits.sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => blsFood('bls-' + x[1].code));
}
const nutLine = f => `${r0(f.n[0])} kcal · Zu ${fmtG(f.n[4] || 0)} · Ew ${fmtG(f.n[1])} je 100 ${f.unit || 'g'}`;

/* ---------- Bausteine ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const d = isDay(h[1]) ? h[1] : dkey(), ml = MEALS.some(m => m.id === h[2]) ? h[2] : mealNow();
  switch (h[0]) {
    case 'tag': return { v: 'day', d };
    case 'analyse': return { v: 'analyse', d };
    case 'neu': return { v: 'add', d, ml };
    case 'scan': return { v: 'scan', d, ml };
    case 'schnell': return { v: 'quick', d, ml };
    case 'menge': return { v: 'amount', d, ml, food: h[3] };
    case 'eintrag': return { v: 'entry', d, id: h[2] };
    case 'lebensmittel': return h[1] ? { v: 'food', id: h[1], d: isDay(h[2]) ? h[2] : '', ml: h[3] || '', ean: h[4] || '' } : { v: 'foods' };
    case 'verlauf': return { v: 'history', d };
    case 'bearbeiten': return { v: 'edit' };
    case 'einstellungen': return { v: 'settings' };
  }
  return { v: 'day', d: dkey() };
}
const dayHref = d => d === dkey() ? '#/' : '#/tag/' + d;
function topBar(backHref, right = '') {
  const left = backHref ? `<a class="iconbtn backbtn" href="${backHref}" aria-label="Zurück">${I.back}</a>`
    : `<a class="who" href="#/einstellungen">${person() ? esc(person().name) : 'Wer bist du?'}</a>`;
  return `<div class="bar">${left}<div class="icons">${right}</div></div>`;
}
const foot = () => `<a class="foot" href="#/einstellungen" data-status></a>`;
const nIcon = (k, s = 16) => svg(NI[nut(k).icon], s);
const mealStyle = m => `--mbg:${FARBEN[m.c][0]};--mfg:${FARBEN[m.c][1]}`;
/* Balken: Spur = 125 % des Solls, Strich bei 100 % */
const SCALE = 1.25;
const pctW = (v, g) => g > 0 ? Math.min(v / g / SCALE * 100, 100) : 0;
function dayVals(d) { const s = sumVals(dayEntries(d)); return s; }

/* Mini-Leiste oben auf jeder Seite außer der Startseite */
function miniBar(d, extra) {
  const g = goalsOf(), s = dayVals(d), e = extra || null;
  const kc = s.kcal + (e ? e.kcal : 0), su = s.sugar + (e ? e.sugar : 0);
  return `<a class="minibar" href="#/analyse/${d}" aria-label="Tagesstand">
    <span class="mbtext"><span>${esc(dayLabel(d))} <b>${fmtK(kc)}</b> / ${fmtK(g.kcal)} kcal</span><span>Zucker <b style="color:${textColor(barColor('sugar', su, g.sugar))}">${r0(su)}</b> / ${g.sugar} g</span></span>
    <span class="track thin"><span style="width:${pctW(kc, g.kcal)}%;background:${barColor('kcal', kc, g.kcal)}"></span><i style="left:${100 / SCALE}%"></i></span></a>`;
}
const fmtL = x => (Math.round(x * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
function homeCard(d) {
  const g = goalsOf(), s = dayVals(d), act = activeToday(who(), d);
  const rows = HOME_ORDER.map((k, i) => {
    const v = s[k], c = barColor(k, v, g[k]), big = k === 'kcal';
    return `<div class="hrow${big ? ' big' : ''}" role="img" aria-label="${nut(k).name} ${k === 'fluid' ? fmtG(v) : r0(v)} von ${k === 'fluid' ? fmtG(g[k]) : r0(g[k])} ${nut(k).unit}">
      <span class="nic" style="color:${textColor(c)}">${nIcon(k)}</span>
      <span class="track${i === 0 ? ' first' : ''}${i === HOME_ORDER.length - 1 ? ' last' : ''}"><span style="width:${pctW(v, g[k])}%;background:${c}"></span><i style="left:${100 / SCALE}%"></i>${big ? `<em>${fmtK(v)} / ${fmtK(g.kcal)}</em>` : ''}</span></div>`;
  }).join('');
  const rest = g.kcal - s.kcal;
  return `<a class="homecard" href="#/analyse/${d}" aria-label="Analyse öffnen">${rows}
    <span class="hwater">${fmtL(s.drink / 1000)} l getrunken + ${fmtL(s.foodWater / 1000)} l aus Essen = <b>${fmtL(s.drink / 1000 + s.foodWater / 1000)}</b> / ${fmtL(g.fluid)} l</span>
    <span class="hfoot"><span>${rest >= 0 ? 'noch ' + fmtK(rest) + ' kcal' : fmtK(-rest) + ' kcal über dem Ziel'}</span>${act ? `<span class="chip orange">Aktiv ${fmtK(act)}</span>` : ''}</span></a>`;
}
function drinkRow(d) {
  const t = lsGet('drinkType', 'd-wasser');
  return `<section class="drinks" aria-label="Trinken">
    <div class="dtypes">${Object.values(DRINKS).map(x => `<button class="dtype ${x.id === t ? 'on' : ''}" data-act="drinkType" data-id="${x.id}">${x.name}</button>`).join('')}</div>
    <div class="dsizes">${drinkSizes().map(ml => `<button class="dsize" data-act="drink" data-ml="${ml}" data-d="${d}" aria-label="${ml} ml ${esc(DRINKS[t].name)}">${svg(NI.fluid, 11)}${ml}</button>`).join('')}</div></section>`;
}
function amountText(e) {
  if (e.g == null) return e.est ? 'geschätzt' : 'Schnelleintrag';
  const unit = e.unit || 'g';
  return e.u && e.u !== 'g' ? `${fmtQ(e.q || 1)} ${e.u} · ${fmtG(e.g)} ${unit}` : `${fmtG(e.g)} ${unit}`;
}
function entryRow(e, d) {
  const v = entryVals(e);
  return `<a class="row entry" href="#/eintrag/${d}/${encodeURIComponent(e.id)}"><span class="listtext"><span class="fname">${esc(e.name)}</span><span class="liststat">${esc(amountText(e))}</span></span><span class="kcal">${e.est ? '≈ ' : ''}${fmtK(v.kcal)}</span></a>`;
}

/* ---------- Startseite ---------- */
function vDay(d) {
  const all = dayEntries(d), prev = dadd(d, -1), next = dadd(d, 1), y = dayEntries(prev);
  const shown = MEALS.filter(m => m.anchor || all.some(e => mealId(e.meal) === m.id));
  return `<div class="screen">
    <header class="top">${topBar('', `<a class="iconbtn" href="#/verlauf/${d}" aria-label="Verlauf">${I.chart}</a><a class="iconbtn" href="#/bearbeiten" aria-label="Bearbeiten">${I.pen}</a>`)}
      <div class="daynav"><a class="iconbtn" href="${dayHref(prev)}" aria-label="Tag davor">${I.back}</a>
        ${d === dkey() ? '<div class="daytitle">' : '<a class="daytitle" href="#/" aria-label="Zurück zu heute">'}<h1>${d === dkey() ? 'Heute' : d === dadd(dkey(), -1) ? 'Gestern' : esc(dparse(d).toLocaleDateString('de-DE', { weekday: 'long' }))}</h1><span>${esc(dparse(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }))}</span>${d === dkey() ? '</div>' : '<b class="todaylink">↩ Heute</b></a>'}
        ${d < dkey() ? `<a class="iconbtn" href="${dayHref(next)}" aria-label="Tag danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      ${homeCard(d)}
      ${drinkRow(d)}
      ${shown.map(m => {
        const es = all.filter(e => mealId(e.meal) === m.id), s = sumVals(es), ys = y.filter(e => mealId(e.meal) === m.id);
        return `<section class="mealcard" style="${mealStyle(m)}"><div class="mhead"><span class="mname">${m.name}</span>
          <span class="msum">${es.length ? (es.some(e => e.est) ? '≈ ' : '') + fmtK(s.kcal) + ' kcal' : ''}</span><a class="iconbtn small mplus" href="#/neu/${d}/${m.id}" aria-label="${m.name} eintragen">${I.plus}</a></div>
          ${es.length ? `<div class="mlist">${es.map(e => entryRow(e, d)).join('')}</div>`
            : ys.length ? `<button class="mempty" data-act="likeYesterday" data-meal="${m.id}">Wie gestern: ${esc(ys.map(e => e.name).slice(0, 2).join(', '))}${ys.length > 2 ? ' …' : ''} (${fmtK(sumVals(ys).kcal)} kcal)</button>`
            : `<a class="mempty" href="#/neu/${d}/${m.id}">+ eintragen</a>`}</section>`;
      }).join('')}
      ${!all.length ? (isPause(d) ? `<p class="hint center">Pause: keine Erinnerungen, zählt nicht für die Statistik. <button class="linkish" data-act="pause" data-on="0">Aufheben</button></p>`
        : `<button class="pausebtn" data-act="pause" data-on="1">${I.pause} ${d === dkey() ? 'Heute' : 'Diesen Tag'} Pause</button>`)  : (dayDelAsk ? `<div class="daydel"><span>${all.length === 1 ? "Den Eintrag dieses Tages" : "Alle " + all.length + " Einträge dieses Tages"} löschen?</span><div class="btnrow" style="padding:0"><button class="secondary danger" data-act="dayDelYes">Ja, Tag leeren</button><button class="secondary" data-act="dayDelNo">Behalten</button></div></div>`
        : `<button class="pausebtn" data-act="dayDelAsk">${I.trash} Tag leeren</button>`)}
    </main>
    <a class="fab" href="#/neu/${d}/${d === dkey() ? mealNow() : 'nachmittag'}" aria-label="Eintragen">${I.plusBig}</a>
    ${foot()}
  </div>`;
}

/* ---------- Analyse ---------- */
function stack(segs, total) {
  const sum = segs.reduce((a, s) => a + s.v, 0) || 1;
  return `<div class="stack">${segs.filter(s => s.v > 0).map(s => `<span style="flex:${s.v};background:${s.c};color:${s.t || '#1C2421'}" title="${esc(s.n)}">${s.v / (total || sum) > 0.12 ? esc(s.l) : ''}</span>`).join('')}</div>
    <div class="legend">${segs.filter(s => s.v > 0).map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)} ${esc(s.l)}</span>`).join('')}</div>`;
}
function vAnalyse(d) {
  const g = goalsOf(), all = dayEntries(d), s = sumVals(all), act = activeToday(who(), d);
  const rows = ANALYSE_ORDER.map(k => {
    const n = nut(k), v = s[k], c = barColor(k, v, g[k]);
    const val = k === 'fluid' ? fmtG(v) : k === 'salt' ? fmtG(v) : fmtK(v), gl = k === 'fluid' ? fmtG(g[k]) : fmtK(g[k]);
    return `<div class="arow" role="img" aria-label="${n.name} ${val} von ${gl} ${n.unit}"><span class="nic" style="color:${textColor(c)}">${nIcon(k)}</span>
      <span class="ab" style="color:${textColor(c)}">${n.sub ? '↳ ' : ''}${n.ab}</span>
      <span class="track"><span style="width:${pctW(v, g[k])}%;background:${c}"></span><i style="left:${100 / SCALE}%"></i></span>
      <span class="aval"><b>${val}</b>/${gl}</span></div>`;
  }).join('');
  const sugarSrc = all.map(e => ({ n: e.name, v: entryVals(e).sugar })).filter(x => x.v >= 0.5).sort((a, b) => b.v - a.v);
  const top = sugarSrc.slice(0, 4), rest = sugarSrc.slice(4).reduce((a, x) => a + x.v, 0);
  const sc = ['#F0A35E', '#F6C28E', '#F9D3AE', '#FBE1C6', '#FDEBDB'];
  const sugarSegs = [...top.map((x, i) => ({ n: x.n.split(/[ ,(]/)[0], v: x.v, c: sc[i], l: r0(x.v) + ' g' })), ...(rest ? [{ n: 'Rest', v: rest, c: sc[4], l: r0(rest) + ' g' }] : [])];
  const mealSegs = MEALS.map(m => ({ n: m.name, v: sumVals(all.filter(e => mealId(e.meal) === m.id)).kcal, c: FARBEN[m.c][0], t: FARBEN[m.c][1] })).map(x => ({ ...x, l: fmtK(x.v) }));
  const miss = Math.max(0, g.fluid - s.fluid);
  const fluidSegs = [{ n: 'Getränke', v: s.drink / 1000, c: '#8EC5E8', l: fmtG(s.drink / 1000) + ' l' }, { n: 'aus Lebensmitteln', v: s.foodWater / 1000, c: '#C7E0F6', l: fmtG(s.foodWater / 1000) + ' l' }, { n: 'fehlt', v: miss, c: 'var(--line2)', l: fmtG(miss) + ' l' }];
  return `<div class="screen">
    <header class="top">${topBar(dayHref(d))}<div class="titlerow"><h1>Analyse</h1><span class="sub">${esc(dayLabel(d))}</span></div></header>
    <main class="content">
      <section class="card acard">${rows}<div class="afoot"><span><i class="tick"></i>Soll</span>${act ? `<span>Aktiv ${fmtK(act)} kcal</span>` : ''}${isPause(d) ? '<span>Pause</span>' : ''}</div></section>
      ${sugarSegs.length ? `<section class="card ablock"><div class="ahead">${nIcon('sugar', 14)} Zuckerquellen</div>${stack(sugarSegs)}</section>` : ''}
      ${s.kcal ? `<section class="card ablock"><div class="ahead">${nIcon('kcal', 14)} Kalorien je Mahlzeit</div>${stack(mealSegs)}</section>` : ''}
      <section class="card ablock"><div class="ahead">${nIcon('fluid', 14)} Flüssigkeit</div>${stack(fluidSegs, g.fluid)}</section>
    </main></div>`;
}

/* ---------- Eintragen ---------- */
let searchText = '', offRes = null, offBusy = false, offErr = '';
function lastAmount(f) {
  const u = f.lastU, g = f.lastG;
  if (g && u && u !== 'g') { const p = portionsOf(f).find(x => x.n === u); if (p) return { u, q: Math.round(g / p.g * 2) / 2 || 1, g }; }
  if (g) return { u: 'g', q: 1, g };
  const p = portionsOf(f)[0]; return { u: p.n, q: 1, g: p.g };
}
const amtLabel = (a, unit) => a.u === 'g' ? `${fmtG(a.g)} ${unit || 'g'}` : `${fmtQ(a.q)} ${a.u}`;
function quickRow(f, d, ml) {
  const a = lastAmount(f), kc = f.n[0] * a.g / 100;
  return `<div class="row food"><a class="listtext" href="#/menge/${d}/${ml}/${encodeURIComponent(f.id)}"><span class="fname">${f.fav ? '<span class="star on">★</span> ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${esc(amtLabel(a, f.unit))} · ${fmtK(kc)} kcal</span></a>
    <button class="qadd" data-act="quickAdd" data-id="${esc(f.id)}" aria-label="${esc(f.name)}, ${esc(amtLabel(a, f.unit))} eintragen">${I.plus}</button></div>`;
}
const foodRow = (f, d, ml) => `<a class="row food" href="#/menge/${d}/${ml}/${encodeURIComponent(f.id)}">
  <span class="listtext"><span class="fname">${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span><span class="chev">${I.chev}</span></a>`;
function quickList(d, ml) {
  const tab = lsGet('tab', 'fav'), mine = Object.values(view.foods).filter(f => !f.hidden && f.n);
  const forMeal = f => (f.byMeal || {})[ml] || 0;
  let list;
  if (tab === 'fav') list = mine.filter(f => f.fav).sort((a, b) => forMeal(b) - forMeal(a) || a.name.localeCompare(b.name, 'de'));
  else if (tab === 'recent') list = mine.filter(f => f.last).sort((a, b) => String(b.last).localeCompare(String(a.last))).slice(0, 25);
  else list = mine.filter(f => f.used).sort((a, b) => (forMeal(b) * 3 + (b.used || 0)) - (forMeal(a) * 3 + (a.used || 0))).slice(0, 25);
  const empty = { fav: 'Noch keine Favoriten. Tippe beim Eintragen auf den Stern.', recent: 'Noch nichts eingetragen.', often: 'Noch nichts eingetragen.' }[tab];
  return `<div class="seg3" role="tablist">${[['fav', 'Favoriten'], ['recent', 'Zuletzt'], ['often', 'Häufig']].map(([id, n]) => `<button role="tab" aria-selected="${tab === id}" class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${n}</button>`).join('')}</div>
    ${list.length ? `<div class="card">${list.map(f => quickRow(f, d, ml)).join('')}</div><p class="hint center">Plus trägt die zuletzt gegessene Menge ein.</p>` : `<div class="card"><div class="empty">${empty}</div></div>`}`;
}
function addResults(d, ml) {
  const q = searchText.trim();
  if (!q) return quickList(d, ml);
  const mine = searchMine(q), bls = searchBls(q);
  return `${mine.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Meine Lebensmittel</span></div><div class="card">${mine.map(f => quickRow(f, d, ml)).join('')}</div></section>` : ''}
    <section class="group"><div class="grouphead"><span class="grouptitle">Bundeslebensmittelschlüssel</span></div>
      ${!BLS ? '<div class="card"><div class="empty">Lebensmittel werden geladen …</div></div>' : bls.length ? `<div class="card">${bls.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Nichts gefunden</div></div>'}</section>
    <section class="group"><div class="grouphead"><span class="grouptitle">Markenprodukte (Open Food Facts)</span></div>
      ${offRes && offRes.q === q ? (offRes.list.length ? `<div class="card">${offRes.list.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Kein Produkt gefunden</div></div>')
        : `<button class="dashed" data-act="offSearch" ${offBusy ? 'disabled' : ''}>${I.search} ${offBusy ? 'Suche läuft …' : `„${esc(q)}“ bei Open Food Facts suchen`}</button>`}
      ${offErr ? `<p class="hint">${esc(offErr)}</p>` : ''}</section>
    <a class="dashed" href="#/lebensmittel/neu/${d}/${ml}">${I.plus} „${esc(q)}“ als eigenes Lebensmittel anlegen</a>`;
}
/* Mahlzeit-Walze: vorherige und nächste Mahlzeit blass sichtbar, wischen oder antippen */
const WH = 22;
const mealSelect = (cur, act) => `<div class="mealpick wheel" style="${mealStyle(meal(cur))}" role="listbox" aria-label="Mahlzeit"><div class="wscroll" data-wheel="${act}" data-cur="${mealId(cur)}">${MEALS.map(m => `<button type="button" role="option" class="witem${m.id === mealId(cur) ? ' on' : ''}" aria-selected="${m.id === mealId(cur)}" data-act="wheelPick" data-wact="${act}" data-meal="${m.id}">${m.name}</button>`).join('')}</div></div>`;
function initWheels() {
  document.querySelectorAll('.wscroll').forEach(w => { const i = MEALS.findIndex(m => m.id === w.dataset.cur); w.scrollTop = Math.max(0, i) * WH; });
}
function wheelMark(w, id) {
  w.querySelectorAll('.witem').forEach(x => { const on = x.dataset.meal === id; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
  w.closest('.mealpick').setAttribute('style', mealStyle(meal(id)));
}
function wheelApply(w, id) {
  if (w.dataset.cur === id) return;
  w.dataset.cur = id; wheelMark(w, id);
  if (w.dataset.wheel === 'addMeal') { const r = route(); history.replaceState(null, '', `#/neu/${r.d}/${id}`); lastRouteKey = JSON.stringify(route()); document.querySelectorAll('.tools a').forEach(a => { a.href = a.getAttribute('href').replace(/\/[a-z]+$/, '/' + id); }); }
  else amtMeal = id;
}
let wheelT = null;
document.addEventListener('scroll', e => {
  const w = e.target; if (!w.classList || !w.classList.contains('wscroll')) return;
  const id = (MEALS[Math.round(w.scrollTop / WH)] || MEALS[0]).id; wheelMark(w, id);
  clearTimeout(wheelT); wheelT = setTimeout(() => wheelApply(w, id), 150);
}, true);
function vAdd(d, ml) {
  if (!BLS) loadBls().then(() => { if (route().v === 'add' && searchText) refreshResults(); }).catch(() => toast('Lebensmittel-Datei konnte nicht geladen werden'));
  return `<div class="screen">
    ${miniBar(d)}
    <header class="top">${topBar(dayHref(d))}
      <div class="titlerow"><h1>Eintragen</h1>${mealSelect(ml, 'addMeal')}</div>
      <form class="addform" data-act="search" role="search">${I.search}<input id="q" type="search" placeholder="Lebensmittel suchen" value="${esc(searchText)}" autocomplete="off" autocorrect="off" enterkeyhint="search"></form>
      <div class="tools"><a class="tool" href="#/scan/${d}/${ml}">${I.barcode}Strichcode</a><a class="tool" href="#/schnell/${d}/${ml}">${I.bolt}Nur kcal</a><a class="tool" href="#/lebensmittel/neu/${d}/${ml}">${I.own}Eigenes</a></div>
    </header>
    <main class="content" id="results">${addResults(d, ml)}</main>
  </div>`;
}

/* ---------- Menge ---------- */
let amt = null, amtMeal = null, amtDay = null, delAsk = false, dayDelAsk = false;
function initAmt(f, entry) {
  if (amt) return amt;
  if (entry && entry.g != null) amt = { u: entry.u || 'g', q: entry.q || 1, g: entry.g };
  else amt = lastAmount(f);
  return amt;
}
function previewRows(d, f, g, entry) {
  const go = goalsOf(), base = sumVals(dayEntries(d).filter(e => !entry || e.id !== entry.id));
  const add = entryVals({ n: f.n, g, unit: f.unit || 'g' });
  return ['kcal', 'f', 'c', 'sugar', 'fiber', 'p', 'salt'].map(k => {
    const b = base[k], a = b + add[k], cb = barColor(k, b, go[k]), ca = barColor(k, a, go[k]);
    const wb = pctW(b, go[k]), wa = Math.max(0, pctW(a, go[k]) - wb), fmt = k === 'salt' ? fmtG : fmtK;
    return `<div class="prow"><span class="nic" style="color:${textColor(ca)}">${nIcon(k, 14)}</span><span class="track"><span style="width:${wb}%;background:${cb}"></span><span style="width:${wa}%;background:${ca};opacity:.85"></span><i style="left:${100 / SCALE}%"></i></span>
      <span class="pval">${fmt(b)} → <b style="color:${textColor(ca)}">${fmt(a)}</b></span></div>`;
  }).join('');
}
const nutGridInner = v => `<div><b>${fmtK(v.kcal)}</b><span>kcal</span></div><div><b>${fmtG(v.f)}</b><span>Fett g</span></div><div><b>${fmtG(v.c)}</b><span>KH g</span></div><div><b>${fmtG(v.sugar)}</b><span>Zucker g</span></div><div><b>${fmtG(v.fiber)}</b><span>Ballast. g</span></div><div><b>${fmtG(v.p)}</b><span>Eiweiß g</span></div>`;
function amountInner(d, f, entry) {
  const a = amt, unit = f.unit || 'g', v = entryVals({ n: f.n, g: a.g, unit });
  return `<section class="units">${[...portionsOf(f), { n: 'g', g: null }].map(p => `<button class="unitbtn ${a.u === p.n ? 'on' : ''}" data-act="unit" data-u="${esc(p.n)}" data-g="${p.g || ''}">${p.n === 'g' ? (unit === 'ml' ? 'Milliliter' : 'Gramm') : esc(p.n)}<small>${p.g ? fmtG(p.g) + ' ' + unit : 'frei'}</small></button>`).join('')}</section>
    <section class="counter card">
      <button class="cbtn" data-act="step" data-dir="-1" aria-label="Weniger">−</button>
      <div class="cval">${a.u === 'g' ? `<input id="grams" inputmode="decimal" value="${esc(fmtG(a.g))}" aria-label="Menge in ${unit}"><small>${unit}</small>` : `<b>${fmtQ(a.q)}</b><small>${esc(a.u)} · ${fmtG(a.g)} ${unit}</small>`}</div>
      <button class="cbtn" data-act="step" data-dir="1" aria-label="Mehr">+</button></section>
    <section class="nutgrid card">${nutGridInner(v)}</section>
    <section class="card preview"><div class="ahead">Danach</div>${previewRows(amtDay || d, f, a.g, entry)}</section>`;
}
function vAmount(d, ml, fid, entry) {
  const f = entry ? (foodAny(entry.food) || { id: entry.food, name: entry.name, n: nOf(entry), unit: entry.unit || 'g', portions: [] }) : foodAny(fid);
  if (!f) { if (!BLS && /^bls-/.test(fid || '')) { loadBls().then(render); return `<div class="screen"><div class="login"><p class="sub">Wird geladen …</p></div></div>`; } return vMissing(dayHref(d)); }
  const fv = entry ? { ...f, n: nOf(entry), unit: entry.unit || f.unit } : { ...f, n: nOf(f) };
  initAmt(fv, entry);
  const cur = amtMeal || (entry ? entry.meal : ml), inMine = !!view.foods[f.id], fav = inMine && view.foods[f.id].fav;
  const src = f.src === 'off' ? 'Open Food Facts' : f.src === 'bls' ? 'BLS' : f.drink ? 'Getränk' : 'Eigenes';
  return `<div class="screen">
    ${miniBar(amtDay || d)}
    <header class="top">${topBar(entry ? dayHref(d) : '#/neu/' + d + '/' + ml, f.id && !f.drink ? `<button class="iconbtn star ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(f.id)}" aria-label="Favorit">${fav ? '★' : '☆'}</button>` : '')}
      <h1 class="foodtitle">${esc(entry ? entry.name : f.name)}</h1><div class="sub">${src} · ${r0(fv.n[0])} kcal je 100 ${fv.unit || 'g'}</div></header>
    <main class="content" id="amount" data-fid="${esc(f.id)}">${amountInner(d, fv, entry)}</main>
    <div class="bottom">
      <div class="whenrow">${mealSelect(cur, 'amtMeal')}${entry ? `<label class="datepick"><span class="sr">Tag</span><input type="date" data-act="amtDay" value="${amtDay || d}" max="${dkey()}"></label>` : ''}</div>
      <button class="primary" data-act="${entry ? 'saveEntry' : 'addEntry'}" data-id="${esc(entry ? entry.id : f.id)}">${entry ? 'Speichern' : 'Eintragen'} · ${fmtK(fv.n[0] * amt.g / 100)} kcal</button>
      ${entry ? (delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(entry.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>`
        : `<div class="btnrow" style="padding:0">${f.id && foodAny(f.id) && !f.drink ? `<a class="textbtn" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : ''}<button class="smallbtn" data-act="delAsk">Löschen</button></div>`)
        : (f.id && foodAny(f.id) && !f.drink ? `<a class="textbtn center" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : '')}
    </div>
  </div>`;
}
const vMissing = back => `<div class="screen"><header class="top">${topBar(back)}<h1>Nicht gefunden</h1></header><main class="content"><p class="sub">Dieser Eintrag existiert nicht mehr.</p></main></div>`;

function vQuick(d, ml, e) {
  const n = e ? nOf(e) : null, v = i => n ? esc(fmtG(n[i])) : '';
  return `<div class="screen">
    ${miniBar(d)}
    <header class="top">${topBar(e ? dayHref(d) : '#/neu/' + d + '/' + ml)}<div class="titlerow"><h1>${e ? 'Schätzung' : 'Nur kcal'}</h1>${mealSelect(amtMeal || (e ? e.meal : ml), 'amtMeal')}</div></header>
    <main class="content"><form class="card" id="quickform" data-act="quick">
      <div class="field"><label for="qn">Was war es?</label><input id="qn" name="name" value="${e ? esc(e.name) : ''}" placeholder="z. B. Stück Kuchen beim Bäcker" autocomplete="off"></div>
      <div class="field"><label for="qk">Kalorien (kcal)</label><input id="qk" name="kcal" inputmode="decimal" value="${v(0)}" autocomplete="off"></div>
      <div class="field three"><div><label for="qs">Zucker g</label><input id="qs" name="sugar" inputmode="decimal" value="${v(4)}"></div><div><label for="qf">Fett g</label><input id="qf" name="f" inputmode="decimal" value="${v(2)}"></div><div><label for="qp">Eiweiß g</label><input id="qp" name="p" inputmode="decimal" value="${v(1)}"></div></div>
      <p class="hint" style="padding:0 14px 12px">Nur die Kalorien sind nötig. Der Eintrag wird mit „≈“ als geschätzt markiert.</p>
    </form></main>
    <div class="bottom"><button class="primary" data-act="${e ? 'quickUpdate' : 'quickSave'}" data-id="${e ? esc(e.id) : ''}" data-meal="${ml}">${e ? 'Speichern' : 'Eintragen'}</button>
      ${e ? (delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(e.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>` : `<button class="smallbtn" data-act="delAsk">Löschen</button>`) : ''}</div>
  </div>`;
}

/* ---------- Lebensmittel ---------- */
function vFoods() {
  const list = Object.values(view.foods).filter(f => !f.hidden && f.n).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return `<div class="screen">${miniBar(dkey())}
    ${miniBar(dkey())}
    <header class="top">${topBar('#/bearbeiten')}<h1>Meine Lebensmittel</h1><div class="sub">Eigene, gescannte und schon gegessene</div></header>
    <main class="content">
      <a class="dashed" href="#/lebensmittel/neu">${I.plus} Neues Lebensmittel anlegen</a>
      ${list.length ? `<div class="card">${list.map(f => `<a class="row food" href="#/lebensmittel/${encodeURIComponent(f.id)}"><span class="listtext"><span class="fname">${f.fav ? '<span class="star on">★</span> ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span><span class="chev">${I.chev}</span></a>`).join('')}</div>`
        : '<div class="card"><div class="empty">Noch nichts. Alles, was du einträgst, landet automatisch hier.</div></div>'}
    </main></div>`;
}
let foodDel = false, foodBack = '';
function vFood(id, d, ml, ean) {
  const isNew = id === 'neu', f = isNew ? { name: d ? searchText.trim() : '', brand: '', n: ['', '', '', '', '', '', '', ''], unit: 'g', portions: [], ean } : foodAny(id);
  if (!f) return vMissing('#/lebensmittel');
  const n = nOf(f), back = isNew && d ? '#/neu/' + d + '/' + ml : (foodBack || '#/lebensmittel');
  const val = i => isNew ? '' : fmtG(n[i]);
  const fld = (nm, lb, i) => `<div><label for="f${nm}">${lb}</label><input id="f${nm}" name="${nm}" inputmode="decimal" value="${val(i)}"></div>`;
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar(back)}<h1>${isNew ? 'Neues Lebensmittel' : 'Werte ändern'}</h1>${!isNew && f.src === 'bls' ? '<div class="sub">Aus dem BLS – deine Änderung gilt nur für euch</div>' : ''}</header>
    <main class="content"><form class="card" id="foodform" data-act="foodSave">
      <div class="field"><label for="fn">Name</label><input id="fn" name="name" value="${esc(f.name)}" autocomplete="off"></div>
      <div class="field"><label for="fb">Marke (freiwillig)</label><input id="fb" name="brand" value="${esc(f.brand || '')}" autocomplete="off"></div>
      <div class="field"><label>Werte je 100</label><div class="seg" style="padding:0"><button type="button" class="${f.unit !== 'ml' ? 'on' : ''}" data-act="funit" data-unit="g">Gramm</button><button type="button" class="${f.unit === 'ml' ? 'on' : ''}" data-act="funit" data-unit="ml">Milliliter (Getränk)</button></div><input type="hidden" name="unit" value="${f.unit === 'ml' ? 'ml' : 'g'}"></div>
      <div class="field three">${fld('kcal', 'kcal', 0)}${fld('f', 'Fett g', 2)}${fld('c', 'KH g', 3)}</div>
      <div class="field three">${fld('sugar', 'Zucker g', 4)}${fld('fiber', 'Ballast. g', 5)}${fld('p', 'Eiweiß g', 1)}</div>
      <div class="field three">${fld('salt', 'Salz g', 6)}${fld('water', 'Wasser g', 7)}<div></div></div>
      <div class="field"><label for="fpo">Eigene Einheiten, eine pro Zeile (z. B. „Scheibe = 45“)</label><textarea id="fpo" name="portions" rows="3" placeholder="${esc(portionsOf({ name: f.name || '' }).map(p => p.n + ' = ' + p.g).join('\n'))}">${esc((f.portions || []).map(p => p.n + ' = ' + fmtG(p.g)).join('\n'))}</textarea></div>
      <div class="field"><label for="fe">Strichcode (freiwillig)</label><input id="fe" name="ean" inputmode="numeric" value="${esc(f.ean || '')}" autocomplete="off"></div>
    </form>
    ${!isNew && view.foods[id] ? (foodDel ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="foodDelYes" data-id="${esc(id)}">Wirklich entfernen</button><button class="secondary" data-act="foodDelNo">Behalten</button></div>`
      : `<button class="smallbtn" data-act="foodDel">Aus „Meine Lebensmittel“ entfernen</button>`) : ''}
    </main>
    <div class="bottom"><button class="primary" data-act="foodSave" data-id="${esc(id)}" data-d="${d}" data-ml="${ml}">${isNew && d ? 'Speichern und eintragen' : 'Speichern'}</button></div>
  </div>`;
}

/* ---------- Verlauf ---------- */
const counts = (k, p = who()) => dayEntries(k, p).length > 0 && !isPause(k, p);
function inGoal(k) { const g = goalsOf(), s = dayVals(k); return s.kcal <= g.kcal && s.sugar <= g.sugar; }
function streak() {
  let n = 0, k = dkey();
  if (!counts(k) || !inGoal(k)) k = dadd(k, -1); // heute zählt erst mit, wenn schon gut
  for (let i = 0; i < 400; i++, k = dadd(k, -1)) {
    if (isPause(k) || !dayEntries(k).length) { if (isPause(k)) continue; break; }
    if (!inGoal(k)) break; n++;
  }
  return n;
}
function vHistory(d) {
  const g = goalsOf(), end = d > dkey() ? dkey() : d, days = Array.from({ length: 7 }, (_, i) => dadd(end, i - 6));
  const sums = days.map(k => ({ k, s: dayVals(k), on: counts(k), pause: isPause(k) }));
  const used = sums.filter(x => x.on), avg = used.length ? Object.fromEntries(['kcal', 'sugar', 'fiber', 'p', 'salt', 'fluid'].map(k => [k, used.reduce((a, x) => a + x.s[k], 0) / used.length])) : null;
  const max = Math.max(g.kcal * SCALE, ...sums.map(x => x.s.kcal)) || 1;
  const bal = used.reduce((a, x) => a + (g.kcal - x.s.kcal), 0), st = streak(), fc = forecast();
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar('#/')}<h1>Verlauf</h1>
      <div class="daynav small"><a class="iconbtn" href="#/verlauf/${dadd(end, -7)}" aria-label="Woche davor">${I.back}</a><span class="sub">${dayShort(days[0])} – ${dayShort(days[6])}</span>
      ${end < dkey() ? `<a class="iconbtn" href="#/verlauf/${dadd(end, 7)}" aria-label="Woche danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      <section class="card chartcard">
        <div class="chart" role="img" aria-label="Kalorien je Tag">
          <div class="goalline" style="bottom:${g.kcal / max * 100}%"><span>Ziel ${fmtK(g.kcal)}</span></div>
          ${sums.map(x => `<a class="col" href="#/analyse/${x.k}" aria-label="${esc(dayShort(x.k))}: ${x.pause ? 'Pause' : fmtK(x.s.kcal) + ' kcal'}"><span class="val">${x.pause ? 'P' : x.on ? fmtK(x.s.kcal) : ''}</span><span class="barv" style="height:${x.s.kcal / max * 100}%;background:${barColor('kcal', x.s.kcal, g.kcal)}"></span></a>`).join('')}
        </div>
        <div class="chartlabels">${sums.map(x => `<span>${esc(dparse(x.k).toLocaleDateString('de-DE', { weekday: 'short' }))}</span>`).join('')}</div>
      </section>
      <section class="card">
        <div class="kpis"><div><b>${used.length ? (bal >= 0 ? '−' : '+') + fmtK(Math.abs(bal)) : '–'}</b><span>kcal Bilanz der Woche</span></div><div><b>${st}</b><span>${st === 1 ? 'Tag' : 'Tage'} in Folge im Soll</span></div></div>
        ${avg ? `<div class="nutgrid"><div><b>${fmtK(avg.kcal)}</b><span>kcal</span></div><div><b>${r0(avg.sugar)}</b><span>Zucker g</span></div><div><b>${r0(avg.fiber)}</b><span>Ballast. g</span></div><div><b>${fmtG(avg.fluid)}</b><span>Liter</span></div></div>
          <p class="hint" style="padding:0 14px 12px">Durchschnitt aus ${used.length} ${used.length === 1 ? 'Tag' : 'Tagen'} mit Einträgen; Pausentage zählen nicht. „Im Soll“ heißt: Kalorien und Zucker nicht über dem Ziel.</p>` : '<div class="empty">Diese Woche noch nichts eingetragen</div>'}
      </section>
      ${fc ? `<p class="hint center">Bei diesem Ziel erreichst du ${fmtG(num(person().profile.targetKg))} kg etwa am ${esc(dparse(fc.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }))} (rund ${fmtG(fc.perWeek)} kg pro Woche).</p>` : ''}
    </main>
    ${foot()}</div>`;
}

/* ---------- Bearbeiten: Profil und Ziele ---------- */
const PALS = [[1.2, 'kaum Bewegung'], [1.4, 'wenig'], [1.6, 'mittel'], [1.8, 'viel']];
function goalBox(p) {
  const g = goalsOf(p), fc = forecast(p), own = !!(p.custom || {}).kcal;
  return `<div class="goalbox"><span>Dein Tagesziel${own ? ' (eigener Wert)' : ''}</span><b>${fmtK(g.kcal)} <small>kcal</small></b></div>
    <p class="hint" style="padding:0 14px 12px">Empfohlen sind 15–20 % Unterdeckung. Grundumsatz ${fmtK(g.bmr)} kcal, Gesamtumsatz ${fmtK(g.tdee)} kcal, berechnet ${fmtK(g.auto.kcal)} kcal (nie unter ${fmtK(g.floor)}).${fc ? ` Zielgewicht etwa am ${esc(dparse(fc.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }))} (rund ${fmtG(fc.perWeek)} kg pro Woche).` : ''}</p>`;
}
/* Profil-Formular live nachrechnen, ohne zu speichern */
function draftPerson() {
  const f = $('#profform'); if (!f) return null;
  const v = readForm(f), p = person(), custom = {};
  ['kcal', 'p', 'f', 'c', 'sugar', 'fiber', 'salt', 'fluid'].forEach(k => { const x = num(v['c_' + k]); if (x > 0) custom[k] = x; });
  const kg = num(v.kg);
  return { ...p, _kg: kg > 30 && kg < 300 ? kg : 0, profile: { ...p.profile, sex: v.sex, born: num(v.born) || p.profile.born, cm: num(v.cm) || p.profile.cm, pal: num(v.pal), deficit: Math.min(40, Math.max(0, num(v.deficit))), targetKg: num(v.targetKg) }, custom };
}
function profPreview() {
  const d = draftPerson(); if (!d) return;
  const g = goalsOf(d), box = $('#goalbox'); if (box) box.innerHTML = goalBox(d);
  ['kcal', 'p', 'f', 'c', 'sugar', 'fiber', 'salt', 'fluid'].forEach(k => { const i = $('#g' + k); if (i) i.placeholder = k === 'fluid' ? fmtG(g.auto[k]) : fmtK(g.auto[k] ?? g[k]); });
}
function vEdit() {
  const p = person(), pr = p.profile, g = goalsOf(p), c = p.custom || {}, h = healthOf(p.id);
  const goalField = (k, lb) => `<div><label for="g${k}">${lb}</label><input id="g${k}" name="c_${k}" inputmode="decimal" value="${c[k] ? esc(fmtG(c[k])) : ''}" placeholder="${esc(k === 'fluid' ? fmtG(g.auto[k]) : fmtK(g.auto[k] ?? g[k]))}"></div>`;
  return `<div class="screen">
    ${miniBar(dkey())}
    <header class="top">${topBar('#/')}<h1>Bearbeiten</h1></header>
    <main class="content"><form id="profform" data-act="profile">
      <section class="group"><div class="grouphead"><span class="grouptitle">Profil von ${esc(p.name)}</span></div>
        <div class="card">
          <div class="field"><label>Geschlecht</label><div class="seg" style="padding:0">${[['m', 'Mann'], ['w', 'Frau']].map(([v, l]) => `<button type="button" class="${pr.sex === v ? 'on' : ''}" data-act="pset" data-k="sex" data-v="${v}">${l}</button>`).join('')}</div><input type="hidden" name="sex" value="${pr.sex}"></div>
          <div class="field three"><div><label for="pb">Geburtsjahr</label><input id="pb" name="born" inputmode="numeric" value="${esc(pr.born)}"></div><div><label for="pc">Größe cm</label><input id="pc" name="cm" inputmode="numeric" value="${esc(pr.cm)}"></div><div><label for="pk">Gewicht kg</label><input id="pk" name="kg" inputmode="decimal" value="${esc(fmtG(g.kg))}"></div></div>
          ${h && h.weightKg ? `<p class="hint" style="padding:0 14px 8px">Gewicht kommt aus Apple Health (${esc(fmtG(num(h.weightKg)))} kg${h.weightDate ? ', ' + esc(dayShort(h.weightDate)) : ''}).</p>` : ''}
          <div class="field"><label>Aktivität (PAL)</label><div class="seg4">${PALS.map(([v, l]) => `<button type="button" class="${num(pr.pal) === v ? 'on' : ''}" data-act="pset" data-k="pal" data-v="${v}">${String(v).replace('.', ',')}<small>${l}</small></button>`).join('')}</div><input type="hidden" name="pal" value="${pr.pal}"></div>
          <div class="field three"><div><label for="pd">Unterdeckung %</label><input id="pd" name="deficit" inputmode="numeric" value="${esc(pr.deficit)}"></div><div><label for="pt">Zielgewicht kg</label><input id="pt" name="targetKg" inputmode="decimal" value="${num(pr.targetKg) ? esc(fmtG(num(pr.targetKg))) : ''}"></div><div></div></div>
          <div id="goalbox">${goalBox(p)}</div>
        </div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Sollwerte</span></div>
        <div class="card">
          <div class="field three">${goalField('kcal', 'kcal')}${goalField('sugar', 'Zucker max g')}${goalField('fiber', 'Ballast. min g')}</div>
          <div class="field three">${goalField('p', 'Eiweiß min g')}${goalField('f', 'Fett max g')}${goalField('c', 'KH g')}</div>
          <div class="field three">${goalField('salt', 'Salz max g')}${goalField('fluid', 'Flüssigkeit l')}<div></div></div>
          <p class="hint" style="padding:0 14px 12px">Leere Felder rechnet die App selbst aus (grau = berechneter Wert): Eiweiß 1,6 g je kg, Fett 30 % der Kalorien, Kohlenhydrate der Rest, Flüssigkeit 35 ml je kg.</p>
        </div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Anzeige</span></div>
        <div class="card">
          <div class="field"><label>Ampel für kcal, Fett, Zucker, Salz: bis wie viel % vom Soll grün, gelb, orange, rot (darüber dunkelrot)</label><div class="four">${(pr.amp || AMPEL_STD).map((v, i) => `<input name="amp${i}" inputmode="numeric" aria-label="Grenze ${i + 1} in Prozent" value="${esc(v)}" style="border-left:6px solid ${AMPEL[i][2]}">`).join('')}</div></div>
          <div class="field"><label for="pdr">Trink-Tasten in ml (mit Komma getrennt)</label><input id="pdr" name="drinks" inputmode="numeric" value="${esc((pr.drinks || DRINK_SIZES).join(', '))}"></div>
        </div></section>
      <button class="primary">Speichern</button>
    </form>
      <section class="group"><div class="grouphead"><span class="grouptitle">Lebensmittel</span></div>
        <div class="card"><a class="row" href="#/lebensmittel"><span class="label">Meine Lebensmittel und Favoriten</span><span class="chev">${I.chev}</span></a>
        <a class="row" href="#/lebensmittel/neu"><span class="label">Neues Lebensmittel anlegen</span><span class="chev">${I.chev}</span></a></div></section>
    </main>
    ${foot()}</div>`;
}

function vLogin() {
  const code = isStandalone() || (lsGet('verifier', null) && !lsGet('withRedirect', false));
  return `<div class="screen"><div class="login">
    <img src="apple-touch-icon.png?v=${APP_VERSION}" alt="" style="width:96px;height:96px;border-radius:22px">
    <h2 style="margin:0;font-size:28px">${APP_NAME}</h2>
    <p class="sub" style="max-width:320px">Das Tagebuch liegt in eurer Dropbox. Ohne Verbindung wird nichts angezeigt.</p>
    <a class="primary" data-act="login" href="${esc(loginHref(!isStandalone()))}" ${isStandalone() ? 'target="_blank" rel="noopener"' : ''} style="max-width:340px">Verbindung zur Dropbox herstellen</a>
    ${code ? `<form class="field" data-act="code" style="width:100%;max-width:340px;border:0;padding:0"><label for="code">Nach der Anmeldung zeigt Dropbox einen Code. Kopieren und hier einfügen:</label>
      <input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Code einfügen"><button class="secondary" style="margin-top:6px">Code bestätigen</button></form>` : ''}
    <p class="hint" style="max-width:320px">Tipp: In Safari über Teilen › Zum Home-Bildschirm ablegen, dann über das Symbol öffnen und dort verbinden.</p>
  </div></div>`;
}
function vWho() {
  return `<div class="screen"><div class="login">
    <h2 style="margin:0;font-size:26px">Wer benutzt dieses iPhone?</h2>
    <p class="sub" style="max-width:320px">Jeder hat sein eigenes Tagebuch und eigene Ziele. Du kannst das später in den Einstellungen ändern.</p>
    <div class="seg" style="width:100%;max-width:340px;padding:0">${view.people.map(p => `<button data-act="who" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>
  </div></div>`;
}
function vSettings() {
  const pendingCode = lsGet('verifier', null) && !lsGet('withRedirect', false), conn = connected(), h = healthOf(who());
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar('#/', `<button class="iconbtn" data-act="refresh" aria-label="Aktualisieren">${I.refresh}</button>`)}<h1>Einstellungen</h1></header>
    <main class="content">
      <section class="group"><div class="grouphead"><span class="grouptitle">Dieses iPhone</span></div>
        <div class="card"><div class="para">Wer benutzt es?</div>
          <div class="seg">${view.people.map(p => `<button class="${who() === p.id ? 'on' : ''}" data-act="who" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Dropbox</span></div>
        <div class="card">
          <div class="para">${conn ? '<b>Verbunden.</b> Das Tagebuch liegt in eurer Dropbox unter <b>Apps › Wohnmobil-Checkliste › naehrwerte.json</b>.'
            : 'Meldet euch auf jedem iPhone einmal mit eurem <b>gemeinsamen Dropbox-Konto</b> an.'}</div>
          <div class="para" data-status style="display:flex;align-items:center;gap:8px;padding-top:0"></div>
          ${conn ? `<div class="btnrow"><button class="secondary" data-act="refresh">Jetzt abgleichen</button><button class="secondary danger" data-act="logout">Abmelden</button></div>`
          : `<div class="btnrow"><a class="primary" data-act="login" href="${esc(loginHref(!isStandalone()))}" ${isStandalone() ? 'target="_blank" rel="noopener"' : ''}>Mit Dropbox anmelden</a></div>
            ${pendingCode || isStandalone() ? `<form class="field" data-act="code"><label for="code">Code von Dropbox:</label>
              <input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Code einfügen"><button class="secondary" style="margin-top:6px">Code bestätigen</button></form>` : ''}`}
        </div>
        ${store.error && conn ? `<p class="hint">Letzter Fehler: ${esc(store.error)}</p>` : ''}</section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Apple Health</span></div>
        <div class="card"><div class="para">${h ? `Zuletzt übernommen: aktive Energie ${fmtK(num(h.activeKcal))} kcal${h.weightKg ? ', Gewicht ' + esc(fmtG(num(h.weightKg))) + ' kg' : ''} (${esc(h.date || '')}).` : 'Noch keine Daten. Ein Kurzbefehl schreibt aktive Energie und Gewicht in die Dropbox-Datei <b>naehrwerte-health-' + esc(who()) + '.json</b>; die Anleitung folgt.'}</div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Sicherung</span></div>
        <div class="card"><div class="para">Dropbox hebt frühere Versionen von <b>naehrwerte.json</b> auf. Zusätzlich als Datei sichern:</div>
          <div class="btnrow"><button class="secondary" data-act="export">Exportieren</button></div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Quellen</span></div>
        <div class="card"><div class="para">Lebensmittel: <b>Bundeslebensmittelschlüssel (BLS) 4.0</b>, Max Rubner-Institut, Lizenz CC BY 4.0 (DOI 10.25826/Data20251217-134202-0).<br>
          Markenprodukte: <b>Open Food Facts</b> (openfoodfacts.org), Datenbank unter Open Database License (ODbL).<br>
          Strichcode-Erkennung: ZXing (Apache-Lizenz 2.0).</div></div></section>
      <p class="hint center">${APP_NAME} · Version ${APP_VERSION}</p>
    </main></div>`;
}

/* ---------- Zeichnen ---------- */
let lastRouteKey = '';
function entryView(r) {
  const e = dayEntries(r.d).find(x => x.id === r.id);
  if (!e) return vMissing(dayHref(r.d));
  if (e.g == null) return vQuick(r.d, e.meal, e);
  return vAmount(r.d, e.meal, e.food, e);
}
function render() {
  const r = route(), key = JSON.stringify(r);
  if (r.v === 'scan' && key === lastRouteKey && $('#scanvideo')) { renderStatus(); return; } // Kamera nicht unterbrechen
  const sy = key === lastRouteKey ? window.scrollY : 0;
  if (r.v !== 'scan') stopScan();
  const html = !connected() ? vLogin() : !person() ? vWho()
    : r.v === 'add' ? vAdd(r.d, r.ml) : r.v === 'amount' ? vAmount(r.d, r.ml, r.food) : r.v === 'entry' ? entryView(r)
    : r.v === 'quick' ? vQuick(r.d, r.ml) : r.v === 'scan' ? vScan(r.d, r.ml) : r.v === 'foods' ? vFoods() : r.v === 'food' ? vFood(r.id, r.d, r.ml, r.ean)
    : r.v === 'history' ? vHistory(r.d) : r.v === 'analyse' ? vAnalyse(r.d) : r.v === 'edit' ? vEdit() : r.v === 'settings' ? vSettings() : vDay(r.d);
  $('#app').innerHTML = html;
  renderStatus(); initWheels();
  window.scrollTo(0, sy);
  if (r.v === 'scan' && connected() && person() && key !== lastRouteKey && !scanBusy) startScan();
  lastRouteKey = key;
}

/* ---------- Bedienung ---------- */
function readForm(f) { return Object.fromEntries(new FormData(f).entries()); }
function newEntry(f, ml, a) {
  return { id: uid(), meal: ml, food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g: Math.round(a.g * 10) / 10, u: a.u, q: a.q, unit: f.unit || 'g', n: nOf(f) };
}
function addEntryFor(d, ml, f, a) {
  const e = newEntry(f, ml, a);
  commit({ t: 'add', p: who(), day: d, e, copy: view.foods[f.id] || f.drink ? null : foodCopy(f) }, true);
  return e;
}
function parsePortions(t) {
  return String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(.*?)\s*[=:]\s*(\d+(?:[.,]\d+)?)\s*(g|ml)?$/i) || l.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(g|ml)$/i);
    return m && m[1].trim() && num(m[2]) > 0 ? { n: m[1].trim(), g: num(m[2]) } : null;
  }).filter(Boolean);
}
function saveFood(btn) {
  const form = $('#foodform'), v = readForm(form), id = btn.dataset.id, isNew = id === 'neu';
  if (!v.name.trim()) { toast('Bitte einen Namen eingeben'); return; }
  if (v.kcal.trim() === '') { toast('Bitte die Kalorien je 100 eingeben'); return; }
  const old = isNew ? null : foodAny(id), unit = v.unit === 'ml' ? 'ml' : 'g';
  const f = { id: isNew ? 'f-' + uid() : id, name: v.name.trim(), brand: v.brand.trim(), ean: v.ean.replace(/\D/g, ''), unit,
    n: [num(v.kcal), num(v.p), num(v.f), num(v.c), num(v.sugar), num(v.fiber), num(v.salt), v.water.trim() === '' && unit === 'ml' ? 90 : num(v.water)], portions: parsePortions(v.portions), src: old ? old.src : 'eigen' };
  if (!f.brand) delete f.brand; if (!f.ean) delete f.ean;
  commit({ t: 'food', f }, true);
  delete offCache[f.id];
  if (isNew && btn.dataset.d) { searchText = ''; location.hash = `#/menge/${btn.dataset.d}/${btn.dataset.ml}/${encodeURIComponent(f.id)}`; }
  else { toast('Gespeichert'); location.hash = foodBack || '#/lebensmittel'; }
}
function currentFood() {
  const r = route();
  if (r.v === 'entry') { const e = dayEntries(r.d).find(x => x.id === r.id); if (!e) return null; const f = foodAny(e.food); return { f: f ? { ...f, n: nOf(e), unit: e.unit || f.unit } : { id: e.food, name: e.name, n: nOf(e), unit: e.unit || 'g', portions: [] }, e }; }
  const f = foodAny(r.food); return f ? { f: { ...f, n: nOf(f) }, e: null } : null;
}
function refreshAmount() {
  const c = currentFood(), box = $('#amount'); if (!c || !box) return;
  const r = route(), focus = document.activeElement && document.activeElement.id === 'grams';
  box.innerHTML = amountInner(r.d, c.f, c.e);
  const b = $('.bottom .primary'); if (b) b.textContent = (c.e ? 'Speichern' : 'Eintragen') + ' · ' + fmtK(c.f.n[0] * amt.g / 100) + ' kcal';
  if (focus) { const i = $('#grams'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, r = route();
  if (a === 'login') { if (!rememberLogin(!isStandalone())) { e.preventDefault(); toast('Einen Moment …'); } return; }
  if (b.tagName === 'INPUT' || b.tagName === 'SELECT' || b.tagName === 'FORM' || ['code', 'search', 'ean', 'profile', 'quick', 'addMeal', 'amtMeal', 'amtDay'].includes(a)) return;
  e.preventDefault();
  switch (a) {
    case 'refresh': sync(true); break;
    case 'logout': logout(); break;
    case 'who': lsSet('who', id); render(); break;
    case 'tab': lsSet('tab', id); refreshResults(); break;
    case 'drinkType': lsSet('drinkType', id); document.querySelectorAll('.dtype').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'wheelPick': { const w = b.closest('.wscroll'), i = MEALS.findIndex(m => m.id === b.dataset.meal); w.scrollTo({ top: i * WH, behavior: 'smooth' }); wheelApply(w, b.dataset.meal); break; }
    case 'drink': {
      const f = DRINKS[lsGet('drinkType', 'd-wasser')], ml = +b.dataset.ml, d = b.dataset.d;
      addEntryFor(d, d === dkey() ? mealNow() : 'nachmittag', f, { u: 'g', q: 1, g: ml }); render(); toast(`${ml} ml ${f.name} eingetragen`); break;
    }
    case 'unit': {
      const c = currentFood(); if (!c) break;
      if (b.dataset.u === 'g') amt = { u: 'g', q: 1, g: amt.g };
      else { const g = num(b.dataset.g); amt = { u: b.dataset.u, q: amt.u === b.dataset.u ? amt.q : 1, g: 0 }; amt.g = Math.round(g * amt.q * 10) / 10; }
      refreshAmount(); break;
    }
    case 'step': {
      const c = currentFood(); if (!c) break; const dir = +b.dataset.dir;
      if (amt.u === 'g') { const st = amt.g < 50 ? 5 : 10; amt.g = Math.max(st, Math.round((amt.g + dir * st) / st) * st); }
      else { const p = portionsOf(c.f).find(x => x.n === amt.u); amt.q = Math.max(0.5, amt.q + dir * 0.5); amt.g = Math.round((p ? p.g : amt.g) * amt.q * 10) / 10; }
      refreshAmount(); break;
    }
    case 'addEntry': {
      const c = currentFood(); if (!c || !(amt.g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      const ml = amtMeal || r.ml; addEntryFor(r.d, ml, c.f, amt); searchText = ''; offRes = null;
      toast(`${c.f.name}: ${fmtK(c.f.n[0] * amt.g / 100)} kcal eingetragen`); location.hash = dayHref(r.d); break;
    }
    case 'saveEntry': {
      const c = currentFood(); if (!c || !(amt.g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      commit({ t: 'set', p: who(), day: r.d, id, patch: { g: Math.round(amt.g * 10) / 10, u: amt.u, q: amt.q, meal: amtMeal || c.e.meal }, moveTo: amtDay || r.d }, true);
      location.hash = dayHref(amtDay || r.d); break;
    }
    case 'quickAdd': {
      const f = foodAny(id); if (!f) break; const ml = r.ml, a2 = lastAmount(f);
      addEntryFor(r.d, ml, { ...f, n: nOf(f) }, a2); searchText = ''; offRes = null;
      toast(`${f.name}: ${amtLabel(a2, f.unit)} eingetragen`); location.hash = dayHref(r.d); break;
    }
    case 'delAsk': delAsk = true; render(); break;
    case 'delNo': delAsk = false; render(); break;
    case 'dayDelAsk': dayDelAsk = true; render(); break;
    case 'dayDelNo': dayDelAsk = false; render(); break;
    case 'dayDelYes': { const es = dayEntries(r.d); es.forEach(x => commit({ t: 'del', p: who(), day: r.d, id: x.id }, true)); dayDelAsk = false; render(); toast(`${es.length} ${es.length === 1 ? 'Eintrag' : 'Einträge'} gelöscht`); break; }
    case 'delYes': delAsk = false; commit({ t: 'del', p: who(), day: r.d, id }, true); toast('Gelöscht'); location.hash = dayHref(r.d); break;
    case 'fav': {
      const f = foodAny(id); if (!f) break; const on = !(view.foods[id] && view.foods[id].fav);
      commit({ t: 'fav', id, on, copy: foodCopy(f) }, true); b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on);
      toast(on ? 'Als Favorit gemerkt' : 'Kein Favorit mehr'); break;
    }
    case 'likeYesterday': {
      const ml = b.dataset.meal, ys = dayEntries(dadd(r.d, -1)).filter(x => mealId(x.meal) === ml);
      ys.forEach(x => commit({ t: 'add', p: who(), day: r.d, e: { ...clone(x), id: uid() } }, true));
      render(); toast(`${ys.length} ${ys.length === 1 ? 'Eintrag' : 'Einträge'} von gestern übernommen`); break;
    }
    case 'pause': commit({ t: 'pause', p: who(), day: r.d, on: b.dataset.on === '1' }); break;
    case 'offSearch': {
      const q = searchText.trim(); if (!q) break;
      offBusy = true; offErr = ''; refreshResults();
      try { offRes = { q, list: await offSearch(q) }; offRes.list.forEach(f => { if (!view.foods[f.id]) offCache[f.id] = f; }); }
      catch (err) { offErr = navigator.onLine === false ? 'Keine Verbindung zum Internet' : err.message; }
      offBusy = false; refreshResults(); break;
    }
    case 'quickSave': case 'quickUpdate': {
      const v = readForm($('#quickform')), kcal = num(v.kcal);
      if (!(kcal > 0)) { toast('Bitte die Kalorien eingeben'); break; }
      const n = [kcal, num(v.p), num(v.f), 0, num(v.sugar), 0, 0, 0], name = v.name.trim() || 'Schätzung';
      if (a === 'quickSave') commit({ t: 'add', p: who(), day: r.d, e: { id: uid(), meal: amtMeal || b.dataset.meal, food: null, name, g: null, n, est: true } }, true);
      else commit({ t: 'set', p: who(), day: r.d, id, patch: { name, n, meal: amtMeal || (dayEntries(r.d).find(x => x.id === id) || {}).meal } }, true);
      location.hash = dayHref(r.d); break;
    }
    case 'funit': { const f = $('#foodform'); f.querySelector('[name="unit"]').value = b.dataset.unit; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); profPreview(); break; }
    case 'pset': { const f = $('#profform'); f.querySelector(`[name="${b.dataset.k}"]`).value = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); profPreview(); break; }
    case 'foodSave': saveFood(b); break;
    case 'foodDel': foodDel = true; render(); break;
    case 'foodDelNo': foodDel = false; render(); break;
    case 'foodDelYes': foodDel = false; commit({ t: 'delFood', id }, true); toast('Entfernt'); location.hash = '#/lebensmittel'; break;
    case 'export': {
      const blob = new Blob([JSON.stringify(view, null, 1)], { type: 'application/json' });
      const u = URL.createObjectURL(blob), x = document.createElement('a');
      x.href = u; x.download = 'naehrwerte-' + dkey() + '.json'; document.body.appendChild(x); x.click(); x.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000); break;
    }
  }
});
function refreshResults() { const r = route(), c = $('#results'); if (r.v === 'add' && c) c.innerHTML = addResults(r.d, r.ml); }
let searchT = null;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.closest && t.closest('#profform')) profPreview();
  if (t.id === 'q') { searchText = t.value; offErr = ''; clearTimeout(searchT); searchT = setTimeout(refreshResults, 120); }
  if (t.id === 'grams' && amt) {
    amt.g = num(t.value);
    const c = currentFood(); if (!c) return;
    const box = $('.preview'); if (box) box.innerHTML = '<div class="ahead">Danach</div>' + previewRows(amtDay || route().d, c.f, amt.g, c.e);
    const v = entryVals({ n: c.f.n, g: amt.g, unit: c.f.unit }), ng = $('.nutgrid');
    if (ng) ng.innerHTML = nutGridInner(v);
    const b = $('.bottom .primary'); if (b) b.textContent = (c.e ? 'Speichern' : 'Eintragen') + ' · ' + fmtK(c.f.n[0] * amt.g / 100) + ' kcal';
  }
});
document.addEventListener('change', e => {
  const t = e.target, a = t.dataset.act;
  if (a === 'addMeal') { const r = route(); location.replace(`#/neu/${r.d}/${t.value}`); }
  if (a === 'amtMeal') { amtMeal = t.value; const l = t.closest('.mealpick'); if (l) l.setAttribute('style', mealStyle(meal(t.value))); }
  if (a === 'amtDay' && isDay(t.value)) { amtDay = t.value <= dkey() ? t.value : dkey(); refreshAmount(); }
});
document.addEventListener('submit', async e => {
  const f = e.target, a = f.dataset.act; e.preventDefault();
  if (a === 'search') { const i = $('#q'); if (i) i.blur(); return; }
  if (a === 'ean') { const v = f.querySelector('input').value.replace(/\D/g, ''); if (v.length < 6) { toast('Bitte die Nummer unter dem Strichcode eintippen'); return; } stopScan(); lookupEan(v); return; }
  if (a === 'profile') {
    const v = readForm(f), p = person(), kg = Math.round(num(v.kg) * 10) / 10;
    if (!(kg > 30 && kg < 300) || !(num(v.cm) > 100) || !(num(v.born) > 1900)) { toast('Bitte Geburtsjahr, Größe und Gewicht prüfen'); return; }
    const custom = {}; ['kcal', 'p', 'f', 'c', 'sugar', 'fiber', 'salt', 'fluid'].forEach(k => { const x = num(v['c_' + k]); if (x > 0) custom[k] = x; });
    const amp = [0, 1, 2, 3].map(i => Math.round(num(v['amp' + i])));
    if (!amp.every((x, i) => x > 0 && (i === 0 || x > amp[i - 1]))) { toast('Ampel-Grenzen bitte aufsteigend eintragen, z. B. 80, 90, 100, 115'); return; }
    const drinks = String(v.drinks || '').split(/[,; ]+/).map(x => Math.round(num(x))).filter(x => x >= 20 && x <= 2000).slice(0, 8);
    commit({ t: 'profile', p: p.id, profile: { amp, drinks: drinks.length ? drinks : DRINK_SIZES, sex: v.sex, born: num(v.born), cm: num(v.cm), kg, pal: num(v.pal), deficit: Math.min(40, Math.max(0, num(v.deficit))), targetKg: num(v.targetKg) }, custom }, true);
    if (Math.abs(kg - goalsOf(p).kg) >= 0.05 || !(view.weight[p.id] || {})[dkey()]) commit({ t: 'weight', p: p.id, day: dkey(), kg }, true);
    toast(`Gespeichert: Tagesziel ${fmtK(goalsOf().kcal)} kcal`); location.hash = '#/'; return;
  }
  if (a === 'quick') { const b = $('.bottom .primary'); if (b) b.click(); return; }
  if (a === 'foodSave') { const b = $('.bottom [data-act="foodSave"]'); if (b) saveFood(b); return; }
  if (a === 'code') {
    const v = f.querySelector('input').value; if (!v.trim()) return;
    try { await finishLogin(v); toast('Mit Dropbox verbunden'); location.hash = '#/'; render(); sync(); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'grams') { e.preventDefault(); e.target.blur(); }
});

/* ---------- Start ---------- */
async function checkUpdate() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (j.v > APP_VERSION && !typing()) location.replace(location.pathname + '?u=' + j.v + location.hash);
  } catch (e) {}
}
let healthAt = 0;
function refreshHealth() { if (!connected() || Date.now() - healthAt < 60000) return; healthAt = Date.now(); loadHealth().then(() => { if (!typing() && route().v !== 'scan') render(); }); }
async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('code')) { // Rückkehr von Dropbox
    history.replaceState(null, '', location.pathname + '#/');
    try { await finishLogin(q.get('code')); toast('Mit Dropbox verbunden'); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); }
  } else if (q.get('error')) {
    history.replaceState(null, '', location.pathname + '#/einstellungen'); toast('Anmeldung abgebrochen');
  } else if (q.get('u')) history.replaceState(null, '', location.pathname + location.hash);
  if (!connected()) store.status = 'off';
  persist(); view = computeView();
  render();
  sync(); checkUpdate(); refreshHealth();
  if (connected()) setTimeout(() => loadBls().catch(() => {}), 1200); // vorab laden, damit die Suche sofort antwortet
}
let lastDay = dkey();
window.addEventListener('hashchange', () => {
  const r = route(), prev = lastRouteKey ? JSON.parse(lastRouteKey) : {};
  if (!['amount', 'entry', 'quick'].includes(r.v) || prev.v !== r.v || prev.food !== r.food || prev.id !== r.id) { amt = null; amtMeal = null; amtDay = null; }
  if (r.v !== 'food') foodDel = false;
  if (r.v === 'foods' || r.v === 'amount' || r.v === 'entry') foodBack = location.hash;
  delAsk = false; dayDelAsk = false; scanBusy = false;
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { sync(); checkUpdate(); refreshHealth(); if (dkey() !== lastDay) { lastDay = dkey(); if (route().v === 'day' && !typing()) render(); } }
  else stopScan();
});
window.addEventListener('online', () => sync());
setInterval(() => { if (document.visibilityState === 'visible' && connected() && !typing()) sync(); }, 30000);
boot();
