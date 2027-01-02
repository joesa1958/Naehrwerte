/* GutEssen – Tagebuch für Essen und Trinken. Daten in Dropbox (App-Ordner der Wohnmobil-Checkliste), Seite auf GitHub Pages.
   Aufbau wie Einkauf (Repo Einkaufsliste) und Rezepte (Repo Rezepte). Anforderungen: Lastenheft Version 2. */
'use strict';

const DROPBOX_APP_KEY = '9wwhq5jwa3tjcf4';
const DATA_PATH = '/naehrwerte.json';
const LS = 'naehrwerte.';
const APP_VERSION = 81;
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
  const t = $('#toast'); t.textContent = msg; t.classList.remove('undo'); undoDel = null; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
/* V61: „Rückgängig“ direkt nach dem Löschen, zeitlich begrenzt */
const UNDO_MS = 8000;
let undoDel = null;
function toastUndo(msg, del) {
  const t = $('#toast'); t.textContent = msg;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'undobtn'; b.dataset.act = 'undoDel'; b.textContent = 'Rückgängig';
  t.append(' ', b); t.classList.add('show', 'undo'); undoDel = { ...del, until: Date.now() + UNDO_MS };
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.classList.remove('show', 'undo'); undoDel = null; }, UNDO_MS);
}
const fmtTime = ts => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const r0 = n => n==null?'–':Math.round(n);
const r1 = n => (Math.round(n * 10) / 10).toLocaleString('de-DE');
const fmtG = n => r1(n).replace(/,0$/, '');
const fmtNutG = n => n>0&&n<0.1?'&lt; 0,1':fmtG(n);
const fmtK = n => n==null?'–':Math.round(n).toLocaleString('de-DE');
const fmtQ = q => q===.5?'½':q%1===.5?Math.floor(q)+'½':Number(q.toFixed(5)).toLocaleString('de-DE',{maximumFractionDigits:5});

/* Datum als Text „2026-12-07“ in Ortszeit */
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const isDay = k=>Journal.validDay(k);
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
  link: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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
  bowl: svg('<path d="M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 16),
  book: svg('<path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  pic: svg('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="M4 18l5-5 3 3 3-3 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  clip: svg('<rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="2.5" width="6" height="3.5" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 11h7M8.5 15h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  dish: svg('<path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 8V6M9 19h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  x: svg('<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 16),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/>', 18),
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
const HOME_ORDER = ANALYSE_ORDER; // Startseite ebenfalls klassisch
/* Verbindliches Farbkonzept, zentral hier (Beschreibung: FARBKONZEPT.md).
   1. V69: Feste Themenfarben für Symbol und Kürzel jedes Nährwerts – unabhängig von Ziel und Vollständigkeit.
      Referenzwerte hier; angezeigt über CSS-Variablen --n-<k> (style.css, im hellen Modus kontrastangepasst).
   2. V70: Bewertungsfarbe des gefüllten Balkens, getrennt davon, je Nährwertgruppe (RATE_RULES).
      Orientierung für den Alltag, keine medizinischen Grenzwerte. */
const NUT_COLOR = { kcal: '#EF914B', f: '#F5D98C', c: '#EAD64D', sugar: '#F5F5F5', fiber: '#AD7950', p: '#DB8984', salt: '#9CA3AF', fluid: '#75BCE8' };
const RATE_COLOR = { green: '#6FB26A', yellow: '#E4CB51', orange: '#F0A35E', red: '#E0675A' };
const RATE_NAME = { green: 'grün', yellow: 'gelb', orange: 'orange', red: 'rot' };
/* Regeln: der Reihe nach, erste passende gilt. ['<=', 100, 'green'] = bis einschließlich 100 %, ['<', 70, …] = unter 70 %, [null, null, …] = sonst. */
const RATE_RULES = {
  energie: { keys: ['kcal', 'f', 'c'], label: 'kcal, Fett, KH', rules: [['<=', 100, 'green'], ['<=', 105, 'orange'], [null, null, 'red']] },
  zucker: { keys: ['sugar'], label: 'Zucker', rules: [['<', 70, 'green'], ['<=', 100, 'orange'], [null, null, 'red']] },
  salz: { keys: ['salt'], label: 'Salz', rules: [['<=', 80, 'green'], ['<=', 100, 'orange'], [null, null, 'red']] },
  mindest: { keys: ['p', 'fiber'], label: 'Eiweiß, Ballaststoffe', rules: [['<', 50, 'orange'], ['<', 80, 'yellow'], [null, null, 'green']] }
};
const FLUID_BLUE = NUT_COLOR.fluid;
const rateGroup = k => Object.values(RATE_RULES).find(x => x.keys.includes(k));
function rateLevel(k, val, goal) {
  const grp = rateGroup(k); if (!grp) return 'fluid';
  const pct = goal > 0 ? Math.round(val * 100 / goal * 1e6) / 1e6 : 0; // gerundet, damit genaue Grenzwerte sicher greifen
  return grp.rules.find(([op, lim]) => op === null || (op === '<=' ? pct <= lim : pct < lim))[2];
}
function barColor(k, val, goal) { const l = rateLevel(k, val, goal); return l === 'fluid' ? FLUID_BLUE : RATE_COLOR[l]; }
/* Regeltext für die Einstellungen – aus denselben Regeln erzeugt */
function rateRulesText() {
  const part = rules => rules.map(([op, lim, c], i) => op === null ? (rules[i - 1][0] === '<' ? 'ab ' + rules[i - 1][1] + ' % ' : 'darüber ') + RATE_NAME[c]
    : (op === '<' ? (i ? 'bis unter ' : 'unter ') : 'bis ') + lim + ' % ' + RATE_NAME[c]).join(', ');
  return Object.values(RATE_RULES).map(g => g.label + ': ' + part(g.rules)).join(' · ') + ' · Flüssigkeit: immer blau';
}
/* Teilweise fehlende Angaben: Bewertung der bekannten Summe. Ganz unbekannt: „–“ und leerer Balken (Breite 0). */
const unknownAll = (s, k) => !!(s.missing?.[k] && !s.known?.[k]);
const fillColor = (s, k, g) => k !== 'fluid' && unknownAll(s, k) ? 'transparent' : barColor(k, s[k], g[k]);
/* Wertetext in Bewertungsfarbe (dunkler, lesbar) */
const textColor = c => c === FLUID_BLUE ? 'var(--n-fluid)' : c === RATE_COLOR.yellow ? '#7A5C00' : c === RATE_COLOR.red ? '#B3362A' : c === RATE_COLOR.orange ? '#A65208' : c === RATE_COLOR.green ? '#2B6413' : '#5E6863';
const nutClass = k => 'nc nc-' + k;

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
/* Ergänzungen: häufige Lebensmittel, die im BLS fehlen (Werte je 100 g: kcal, Eiweiß, Fett, KH, Zucker, Ballaststoffe, Salz, Wasser; Nährstoffe nach USDA, kcal nach EU-Kennzeichnung) */
const BLS_EXTRA = [['Z000001', 'Hanfsamen geschält', 592, 31.6, 48.8, 4.7, 1.5, 4.0, 0, 5.0]];
function loadBls() {
  if (BLS) return Promise.resolve(BLS);
  if (!blsLoading) blsLoading = fetch('bls.json?v=' + APP_VERSION).then(r => { if (!r.ok) throw new Error('BLS HTTP ' + r.status); return r.json(); })
    .then(j => { BLS = [...j.rows, ...BLS_EXTRA].map(r => ({ code: r[0], name: r[1], n: r.slice(2, 10), key: norm(r[1]), keyC: norm(r[1]).replace(/[^a-z0-9]+/g, '') }));
      BLS.byId = Object.fromEntries(BLS.map(b => ['bls-' + b.code, b])); return BLS; })
    .catch(e => { blsLoading = null; throw e; });
  return blsLoading;
}
// BLS enthält Werte je 100 g. Keine pauschale Gleichsetzung von Gramm und ml.
const blsUnit = () => 'g';
const blsFood = id => { const b = BLS && BLS.byId[id]; return b ? { id, name: b.name, n: b.n, unit: blsUnit(b.code), portions: [], src: 'bls' } : null; };

/* ---------- Daten ----------
   naehrwerte.json: { v:2, people: [{id, name, profile, custom}], foods: {id: food}, log: {person: {tag: [eintrag]}},
                      pause: {person: {tag: true}}, weight: {person: {tag: kg}} }
   profile: { sex: 'm'|'w', born, cm, kg, pal, deficit (%), targetKg }; custom: { kcal, p, f, c, sugar, fiber, salt, fluid } – eigene Werte statt berechneter
   food: { id, name, brand, ean, n:[8 Werte] je 100, unit:'g'|'ml', portions:[{n,g}], src, fav, used, last, lastG, lastU, byMeal:{meal:n}, hidden }
   eintrag: { id, meal, food, name, g, u (Einheit), q (Anzahl), n:[…] je 100 (bei g == null absolut), est (geschätzt), unit } */
const DEFAULT_PEOPLE = [
  { id: 'profil-a', name: 'Profil A', profile: { sex: 'm', born: 1965, cm: 178, kg: 80, pal: 1.4, deficit: 15, targetKg: 0 }, custom: {} },
  { id: 'profil-b', name: 'Profil B', profile: { sex: 'w', born: 1965, cm: 166, kg: 65, pal: 1.4, deficit: 15, targetKg: 0 }, custom: {} }
];
function ensureDoc(doc) {
  doc = doc && typeof doc === 'object' ? doc : {};
  if (!Array.isArray(doc.people) || !doc.people.length) doc.people = clone(DEFAULT_PEOPLE);
  doc.people.forEach(p => {
    const def = DEFAULT_PEOPLE.find(x => x.id === p.id) || DEFAULT_PEOPLE[0];
    p.profile = Object.assign({}, def.profile, p.profile || {});
    if (!p.custom || typeof p.custom !== 'object') p.custom = {};
    // Historische Zielangaben unverändert mitführen.
  });
  for (const k of ['foods', 'log', 'weight', 'pause', 'combos', 'ingMap']) if (!doc[k] || typeof doc[k] !== 'object') doc[k] = {};
  // Mahlzeiten sind gemeinsam (früher je Person): alles unter combos.alle zusammenführen
  const A = doc.combos.alle || (doc.combos.alle = {});
  Object.keys(doc.combos).forEach(k => { if (k !== 'alle') { Object.values(doc.combos[k] || {}).forEach(c => { if (c && c.id && !A[c.id]) A[c.id] = c; }); delete doc.combos[k]; } });
  doc.v = 2;
  return doc;
}
const emptyDoc = () => ensureDoc({});
const food = id => (view.foods[id] && !view.foods[id].hidden ? view.foods[id] : null) || blsFood(id) || null;
const person = (id = who()) => view.people.find(p => p.id === id) || null;
const dayEntries = (k, p = who()) => ((view.log[p] || {})[k] || []);
const isPause = (k,p=who())=>!!view.pause[p]?.[k] && !dayEntries(k,p).length;
/* ---------- Ziele ----------
   Grundumsatz nach Mifflin-St Jeor; Ziel = Grundumsatz × PAL × (1 − Unterdeckung), nie unter Grundumsatz bzw. 1.500 (m) / 1.200 (w) kcal. */
function currentKg(p) {
  const W = view.weight[p.id] || {}, last = Object.keys(W).sort().pop();
  const h = healthOf(p.id);
  if (h && h.weightKg && (!last || (h.weightDate || '') > last)) return num(h.weightKg);
  return last ? num(W[last]) : num(p.profile.kg);
}
function goalsOf(p = person()) {
  return calculateGoals(p,p._kg||currentKg(p));
}
function forecast(p = person()) {
  const g = goalsOf(p), daily = g.tdee - g.kcal, toLose = g.kg - num(p.profile.targetKg);
  if (!num(p.profile.targetKg) || !(daily > 50) || !(toLose > 0.2)) return null;
  const days = Math.round(toLose * 7000 / daily);
  return { days, date: dadd(dkey(), days), perWeek: daily * 7 / 7000 };
}

/* Apple Health: ein Kurzbefehl schreibt /naehrwerte-health-<person>.txt („Energie: 523 kcal“ / „Gewicht: 82,3 kg“); alte Form .json { date, activeKcal, weightKg, weightDate } geht weiter */
const health = lsGet('health', {});
const healthOf = pid => health[pid] || null;
async function dbxDownloadText(path) {
  const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Dropbox-API-Arg': dbxArg({ path }) } });
  if (r.status === 409 && (await r.text()).includes('not_found')) return null; if (!r.ok) throw new Error('Dropbox HTTP ' + r.status);
  let meta = null; try { meta = JSON.parse(r.headers.get('Dropbox-API-Result') || 'null'); } catch (e) {}
  const text = await r.text();

  return { text, modified: meta && meta.server_modified ? new Date(meta.server_modified) : null };
}
// Zahl aus Kurzbefehl-Text: „1.234,5 kcal“, „82,3 kg“, „523 kcal“
const deNum = t => { let x = (String(t).match(/\d[\d.,]*/) || [''])[0]; if (/,/.test(x)) x = x.replace(/\./g, '').replace(',', '.'); return parseFloat(x) || 0; }; // Kurzbefehle schreiben Punkt als Komma: „99.501“ = 99,501
const healthWarning={};
let healthRequest=0;
function healthJson(obj,pid){
  if(!obj||!Journal.validDay(obj.date)||obj.date>dkey() ||
    (obj.person!=null&&obj.person!==pid)||(obj.profileId!=null&&obj.profileId!==pid) ||
    (obj.energyUnit!=null&&obj.energyUnit!=='kcal')||(obj.weightUnit!=null&&obj.weightUnit!=='kg'))
    throw Error('Datum, Person oder Einheit prüfen');
  if(obj.v!=null&&![1,2].includes(obj.v))throw Error('Unbekannte Health-Version');
  if(obj.v===2&&(!pid||obj.profileId!==pid||obj.energyUnit!=='kcal'||obj.weightUnit!=='kg'||
     !Number.isFinite(Date.parse(obj.createdAt)) || !Number.isFinite(Date.parse(obj.measuredAt)) ||
     dkey(new Date(obj.measuredAt))!==obj.date || Date.parse(obj.createdAt)<Date.parse(obj.measuredAt) ||
     (obj.weightKg && !obj.weightDate)))throw Error('Unvollständige Messzeit');
  const activeKcal=decimal(obj.activeKcal),weightKg=decimal(obj.weightKg)??0,weightDate=obj.weightDate||obj.date;
  if(!Number.isFinite(activeKcal)||activeKcal>50000||!Number.isFinite(weightKg)||
     (weightKg!==0&&(weightKg<=20||weightKg>=400||!Journal.validDay(weightDate)||weightDate>obj.date)))
    throw Error('Messwerte prüfen');
  return {date:obj.date,activeKcal,weightKg,weightDate,src:'json',measuredAt:obj.measuredAt||''};
}
function healthFromText(text,when,pid){
  const t=String(text||'').trim().replace(/[\u00a0\u202f]/g,' ');
  if(t.startsWith('{'))return healthJson(JSON.parse(t),pid);
  if(!when||!Number.isFinite(+when))throw Error('Dateizeit fehlt');
  const match=t.match(/^Energie\s*:\s*([\s\S]*?)(?:\s*Gewicht\s*:\s*([\s\S]*))?$/i);
  if(!match)throw Error('Unvollständige Health-Datei');
  const parse=(part,unit)=>{
    const stripped=part.replace(new RegExp('([0-9])\\s*'+unit+'(?=\\s|$)','gi'),'$1');
    return stripped.trim().split(/\s+/).map(s=>{
      if(!/^(?:\d+(?:[.,]\d+)?|\d{1,3}(?:\.\d{3})+,\d+)$/.test(s))throw Error('Zahl oder Einheit prüfen');
      return deNum(s);
    });
  };
  if(/^\d{1,3}\.\d{3}\s*kcal$/i.test(match[1].trim()))throw Error('Mehrdeutige Energieangabe');
  const values=parse(match[1],'kcal'),kg=match[2]?.trim()?parse(match[2],'kg'):[];
  if(kg.length>1)throw Error('Mehrere Gewichtswerte');
  const value=healthJson({date:dkey(when),activeKcal:Math.round(values.reduce((a,b)=>a+b,0)),weightKg:kg[0]},pid);
  return {...value,src:'txt'};
}
async function loadHealth(){
  const stamp=session,seq=++healthRequest;
  if(!connected()||!store.owner)return;
  for(const p of view.people){
    const candidates=[],errors=[];
    for(const ext of ['txt','json']){
      try{
        const r=await dbxDownloadText('/naehrwerte-health-'+p.id+'.'+ext);
        if(r)candidates.push({...healthFromText(r.text,r.modified,p.id),uploaded:r.modified?.getTime()||0});
      }catch(e){errors.push(e.message);}
      if(stamp!==session||seq!==healthRequest||!connected())return;
    }
    const newest=candidates.sort((a,b)=>b.date.localeCompare(a.date)||b.uploaded-a.uploaded)[0],old=health[p.id];
    if(newest&&(!old||newest.date>old.date||(newest.date===old.date&&newest.uploaded>=(old.uploaded||0)))){
      if(old?.weightKg&&(!newest.weightKg||old.weightDate>newest.weightDate)){
        newest.weightKg=old.weightKg;newest.weightDate=old.weightDate;
      }
      health[p.id]=newest;
    }
    healthWarning[p.id]=errors.length?'Import unvollständig. Datum, Einheit und Verbindung prüfen.':!newest&&old?'Keine aktuelle Datei. Letzter Stand bleibt erhalten.':'';
  }
  lsSet('health',health);scheduleStatus();
}
const activeToday = (pid, d) => { const h = healthOf(pid); return h && h.date === d ? num(h.activeKcal) : 0; };

/* V61: „Zuletzt gelöscht“ – je Person die letzten fünf gelöschten Einträge im Tagebuch (doc.trash), neueste zuerst */
const TRASH_MAX = 5;
function trashPush(doc, p, x) {
  const T = doc.trash && typeof doc.trash === 'object' ? doc.trash : (doc.trash = {});
  T[p] = [clone(x), ...(Array.isArray(T[p]) ? T[p] : []).filter(y => y?.e?.id !== x.e.id)].slice(0, TRASH_MAX);
}
function trashDrop(doc, p, id) {
  const L = doc.trash?.[p]; if (!Array.isArray(L)) return;
  const rest = L.filter(y => y?.e?.id !== id); if (rest.length) doc.trash[p] = rest; else delete doc.trash[p];
}
const trashOf = (p = who()) => (view.trash?.[p] || []).filter(x => !Object.values(view.log[p] || {}).some(l => l.some(e => e.id === x.e.id)));
function deleteEntries(d, ids, msg, noRender) {
  const p = who(), list = dayEntries(d, p), items = ids.map(id => { const i = list.findIndex(e => e.id === id); return i < 0 ? null : { i, e: clone(list[i]) }; }).filter(Boolean);
  if (!items.length) return;
  items.forEach((x, k) => commit({ t: 'del', p, day: d, id: x.e.id }, noRender || k < items.length - 1));
  toastUndo(msg || (items.length === 1 ? 'Gelöscht' : items.length + ' Einträge gelöscht'), { p, day: d, items: items.sort((a, b) => a.i - b.i) });
}
function restoreEntries(p, day, items) {
  if (p !== who()) { toast('Andere Person – nicht wiederhergestellt'); return 0; }
  const todo = items.filter(x => !Object.values(view.log[p] || {}).some(l => l.some(e => e.id === x.e.id)));
  todo.forEach((x, k) => commit({ t: 'add', undel: true, p, day: x.day || day, i: x.i, e: clone(x.e) }, k < todo.length - 1));
  return todo.length;
}
function applyOp(doc, op) {
  switch (op.t) {
    case 'add': {
      const L = doc.log[op.p] || (doc.log[op.p] = {}), day = L[op.day] || (L[op.day] = []);
      if (op.undel) trashDrop(doc, op.p, op.e.id); // V61: Wiederherstellung entfernt den Eintrag aus „Zuletzt gelöscht“
      if(day.some(e=>e.id===op.e.id))break;
      if (op.undel) { day.splice(Math.min(Number.isInteger(op.i) && op.i >= 0 ? op.i : day.length, day.length), 0, clone(op.e)); if (doc.pause[op.p]) delete doc.pause[op.p][op.day]; break; }
      day.push(clone(op.e));
      if (doc.pause[op.p]) delete doc.pause[op.p][op.day];
      if (op.e.food && !DRINKS[op.e.food]) {
        if ((!doc.foods[op.e.food]||doc.foods[op.e.food].hidden) && op.copy) doc.foods[op.e.food] = clone(op.copy);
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
      const day = (doc.log[op.p] || {})[op.day]; const e = day && day.find(x => x.id === op.id); if (!e) throw Error('Bearbeiteter Eintrag fehlt. Lokalen Stand prüfen.');
      Object.assign(e, op.patch);
      if (op.moveTo && op.moveTo !== op.day) {
        day.splice(day.indexOf(e), 1); if (!day.length) delete doc.log[op.p][op.day];
        if(doc.pause[op.p])delete doc.pause[op.p][op.moveTo];
        const L = doc.log[op.p]; (L[op.moveTo] || (L[op.moveTo] = [])).push(e);
      }
      if (e.food && doc.foods[e.food] && e.g) { doc.foods[e.food].lastG = e.g; doc.foods[e.food].lastU = e.u || ''; }
      break;
    }
    case 'combo': { const C = doc.combos.alle || (doc.combos.alle = {}); C[op.combo.id] = { ...(C[op.combo.id] || {}), ...clone(op.combo) }; break; }
    case 'delCombo': { Object.values(doc.combos).forEach(C => { if (C) delete C[op.id]; }); break; }
    case 'addCombo': {
      if(op.es.every(e=>doc.log[op.p]?.[op.day]?.some(x=>x.id===e.id)))break;
      op.es.forEach(e => applyOp(doc, { t: 'add', p: op.p, day: op.day, e, at: op.at }));
      const c = (doc.combos.alle || {})[op.id];
      if (c) { c.used = (c.used || 0) + 1; c.last = op.at; const bm = c.byMeal || (c.byMeal = {}); bm[op.meal] = (bm[op.meal] || 0) + 1; }
      break;
    }
    case 'ingMap': doc.ingMap[op.key] = op.food; break;
    case 'del': { const day = (doc.log[op.p] || {})[op.day]; if (day) { const i = day.findIndex(x => x.id === op.id); if (i >= 0) trashPush(doc, op.p, { day: op.day, i, at: op.at, e: day.splice(i, 1)[0] }); if (!day.length) delete doc.log[op.p][op.day]; } break; }
    case 'food': {
      // V71: Sammelimport ist ausschließlich anlegend; Wiederholungen und gleichzeitige
      // Anlage auf einem anderen Gerät dürfen vorhandene Datensätze nicht überschreiben.
      if(op.insertOnly && TextImport.batchFind(doc.foods,op.f)) break;
      const old = doc.foods[op.f.id] || {};
      doc.foods[op.f.id] = { ...old, ...clone(op.f) };
      ['used', 'last', 'lastG', 'lastU', 'byMeal', 'fav'].forEach(k => { if (old[k] != null) doc.foods[op.f.id][k] = old[k]; });
      break;
    }
    case 'delFood': if (doc.foods[op.id]) doc.foods[op.id].hidden = true; break; // nur ausblenden: alte Einträge verweisen darauf
    case 'fav': if (doc.foods[op.id]) doc.foods[op.id].fav = !!op.on; else if (op.copy) doc.foods[op.id] = { ...clone(op.copy), fav: !!op.on }; break;
    case 'profile': { const p = doc.people.find(x => x.id === op.p); if (p) { p.profile = { ...p.profile, ...op.profile }; p.custom = { ...op.custom }; } break; }
    case 'weight': { const W = doc.weight[op.p] || (doc.weight[op.p] = {}); if (op.kg) W[op.day] = op.kg; else delete W[op.day]; break; }
    case 'pause': { const P = doc.pause[op.p] || (doc.pause[op.p] = {}); if (op.on && !doc.log[op.p]?.[op.day]?.length) P[op.day] = true; else delete P[op.day]; break; }
    case 'restore': { const d = ensureDoc(clone(op.doc)); Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, d); break; }
  }
}

let writer=false, startupError='', selected=lsGet('who',''), memoryOnly=false;
const who=()=>selected;
function chooseProfile(id){
  if(!person(id))return;
  lsSet('who',id);
  if(lsGet('who','')!==id){toast('Profilwechsel konnte nicht gespeichert werden.');return false;}
  selected=id; scheduleStatus();
  combo=null; rz=null; searchText=''; addGrp=null; delAsk=false; dayDelAsk=false; likeY=null;
}
const store={base:emptyDoc(),rev:null,pending:[],owner:null,lastSync:0,status:'idle',error:''};
let view=computeView();
function computeView(){
  const d=ensureDoc(clone(store.base));
  store.pending.forEach(op=>applyOp(d,op));
  return d;
}
function persist(){
  if(!writer || startupError)return false;
  try{
    Journal.write(localStorage,LS,store);
    memoryOnly=false;
    document.getElementById('diskError')?.remove();
    return true;
  }catch{
    memoryOnly=true;
    if(!$('#diskError'))document.body.insertAdjacentHTML('beforeend',
      '<aside id="diskError" role="alert" style="position:fixed;inset:0 0 auto;z-index:20000;background:#902020;color:white;padding:18px">Speicherfehler. Fenster offen lassen! <button data-act="backup">Sicherung</button> <button data-act="retryDisk">Erneut sichern</button></aside>');
    return false;
  }
}
function commit(op,noRender){
  if(!writer || startupError || !connected())throw Error('Keine aktive Schreibsitzung.');
  if(op.p && op.p!==who())throw Error('Profil hat gewechselt.');
  op.at=op.at||new Date().toISOString();
  store.pending.push(op);
  view=computeView();
  persist();
  if(!noRender)render();
  scheduleSync();
}
function loadLocal(){
  const data=Journal.read(localStorage,LS);
  Object.assign(store,data,{base:data.base?ensureDoc(data.base):emptyDoc()});
  view=Journal.validate(computeView());
  if(!persist())return;
  // Erst nach erfolgreicher Übernahme die veralteten Einzelwerte entfernen.
  for(const key of ['base','pending','lastSync','rev'])lsDel(key);
}
function downloadJson(data,file){
  const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const link=document.createElement('a'); link.href=u;link.download=file;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function passwordForBackup(create){
  return new Promise(resolve=>{
    const d=document.createElement('dialog');
    d.innerHTML='<form method="dialog"><p>Passwort der Sicherung (mindestens 12 Zeichen)</p><input required minlength="12" type="password" autocomplete="off">'+
      (create?'<p>Zur Kontrolle wiederholen. Passwort getrennt aufbewahren.</p><input required minlength="12" type="password" autocomplete="off">':'')+
      '<p><button value="ok">Weiter</button> <button formnovalidate value="cancel">Abbrechen</button></p></form>';
    document.body.append(d);
    d.onclose=()=>{const [a,b]=d.querySelectorAll('input');d.remove();
      if(b&&a.value!==b.value){toast('Passwörter stimmen nicht überein');resolve(null);}
      else resolve(d.returnValue==='ok'?a.value:null);};
    d.showModal();
  });
}
async function backup(){
  const password=await passwordForBackup(true);
  if(!password)return false;
  const snapshot=JSON.stringify(view);
  const sealed=await Journal.seal(JSON.parse(snapshot),password,store.owner);
  if(JSON.stringify(await Journal.open(sealed,password,store.owner))!==snapshot)throw Error('Sicherung nicht lesbar');
  downloadJson(sealed,'GutEssen-'+Date.now()+'.json');
  return snapshot;
}
async function restoreFile(file){
  if(!file)return;
  if(!writer||startupError||!connected())throw Error('Keine aktive Sitzung.');
  if(syncing || store.pending.length || memoryOnly || !store.owner)throw Error('Erst alle offenen Änderungen abgleichen.');
  const rev=store.missing?null:store.rev,owner=store.owner,original=JSON.stringify(view);
  const raw=JSON.parse(await file.text());
  const password=raw.gutessen?await passwordForBackup(false):'';
  if(password===null)return;
  const doc=await Journal.open(raw,password,owner);
  const signature=d=>d.people.map(p=>p.id).sort().join('/');
  if((store.rev||store.lastSync) && signature(doc)!==signature(view))throw Error('Die Profile stimmen nicht überein.');
  const summary=doc.people.map(p=>p.name+' · '+Object.values(doc.log[p.id]||{}).flat().length+' Einträge').join('\n');
  if(!confirm('Geprüfte Datei für beide Profile\n'+summary+'\nAktuellen Stand zuvor verschlüsselt sichern?'))return;
  if(await backup()!==original || !confirm('Sicherung heruntergeladen und aufbewahrt? Gesamtes gemeinsames Tagebuch durch diese Datei ersetzen?'))return;
  if(owner!==store.owner||!connected()||syncing||memoryOnly||store.pending.length||rev!==(store.missing?null:store.rev)||original!==JSON.stringify(view))throw Error('Stand geändert. Wiederherstellung erneut prüfen.');
  const remote=await dbxDownload();
  if((remote?.rev||null)!==rev || syncing || store.pending.length || rev!==(store.missing?null:store.rev) || owner!==store.owner)throw Error('Dropbox-Stand geändert. Bitte abgleichen.');
  if(store.missing)store.rev=null;
  commit({t:'restore',doc,expected:rev});
  await sync(true);
}
/* ---------- Dropbox ---------- */
const auth = { refresh: lsGet('refresh', null), access: null, exp: 0 };
const connected = () => writer && !startupError && !!auth.refresh;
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
  if(!j.refresh_token)throw Error('Dropbox-Anmeldung unvollständig.');
  await bindAccount(j,true);
  localStorage.setItem(LS+'refresh',JSON.stringify(j.refresh_token));
  auth.refresh = j.refresh_token; auth.access = j.access_token; auth.exp = Date.now() + (j.expires_in - 60) * 1000;
  lsSet('refresh', auth.refresh); lsDel('verifier'); lsDel('withRedirect');
}
function forgetCaches(){
  healthRequest++;for(const k of Object.keys(health))delete health[k];
  for(const k of Object.keys(healthWarning))delete healthWarning[k];
  for(const k of ['health','gutessenToken','verifier','withRedirect','who'])lsDel(k);
  selected=''; gutessenToken=''; clearTimeout(statusT); statusLast.clear();statusErrors.clear(); healthAt=0;
  foto={busy:false,img:'',res:null,rows:null,err:''};labelJob=null;combo=null;rz=null;amt=null;kiReset();kiVergiss();
}
let session=0,renewal=null;
function logout(expired=false){
  if(!expired && (syncing||memoryOnly||store.pending.length)){
    toast('Offene Änderungen zuerst sichern und abgleichen.');return false;
  }
  session++; renewal=null; batchDraft=null; clearTimeout(syncTimer);
  auth.refresh=null; auth.access=null;lsDel('refresh');store.status='off';
  forgetCaches();
  if(!expired){
    for(const k of ['journal','base','rev','pending','lastSync'])lsDel(k);
    location.replace(location.pathname);return true;
  }
  render();return true;
}
async function bindAccount(j,interactive=false){
  let id=j.account_id;
  if(!id){
    const r=await fetch('https://api.dropboxapi.com/2/users/get_current_account',{method:'POST',headers:{Authorization:'Bearer '+j.access_token}});
    if(r.ok)id=(await r.json()).account_id;
  }
  if(!id)throw Error('Dropbox-Konto konnte nicht bestätigt werden.');
  if(store.owner && store.owner!==id)throw Error('Anderes Dropbox-Konto. Bitte das ursprüngliche Konto verwenden.');
  if(interactive && !store.owner && (store.rev||store.pending.length)){
    const r=await fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',
      headers:{Authorization:'Bearer '+j.access_token,'Dropbox-API-Arg':dbxArg({path:DATA_PATH})}});
    if(!r.ok||!store.rev||JSON.parse(r.headers.get('Dropbox-API-Result')||'{}').rev!==store.rev)
      throw Error('V57-Konto nicht eindeutig zuordenbar. Lokale Sicherung behalten.');
  }
  store.owner=id;
  if(!persist())throw Error('Kontozuordnung konnte nicht gesichert werden.');
}
async function accessToken(){
  if(auth.access && Date.now()<auth.exp)return auth.access;
  if(!connected())throw Error('Erneut anmelden.');
  if(renewal)return renewal;
  const stamp=session;
  renewal=(async()=>{
    try{
      const j=await tokenRequest({grant_type:'refresh_token',refresh_token:auth.refresh});
      if(stamp!==session)throw Error('Anmeldung geändert');
      await bindAccount(j);
      auth.access=j.access_token;auth.exp=Date.now()+(j.expires_in-60)*1000;return auth.access;
    } catch(e){
      if(e.code==='invalid_grant' && session===stamp){logout(true);throw Error('Anmeldung abgelaufen. Offene Einträge bleiben lokal.');}
      throw e;
    } finally {if(stamp===session)renewal=null;}
  })();
  return renewal;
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
  if(path===DATA_PATH){
    if(!rev)throw Error('Dateiversion fehlt. Erneut abrufen.');
    Journal.validate(data);
  }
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
const typing = () => !!document.querySelector('input:focus,textarea:focus,select:focus');
function scheduleSync() { if (!connected()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), 900); }
/* V71: Hat ein anderes Gerät dasselbe Lebensmittel parallel angelegt, gilt dessen Datensatz. Noch offene
   Buchungen, Mahlzeiten, Zuordnungen und Favoriten zum eigenen Import zeigen danach auf ihn. Name und
   Nährwerte der Buchung selbst (einschließlich „(Schätzwert)“) bleiben, wie sie eingetragen wurden. */
function adoptFoods(base,remote,ops){
  const to=new Map(),gone=new Set();
  for(const op of ops)if(op.t==='food'&&op.insertOnly){
    const f=TextImport.batchFind(remote.foods,op.f);
    if(f&&f.id!==op.f.id)to.set(op.f.id,f.id);
  }
  // Umgekehrte Reihenfolge: hier von Hand neu angelegt, inzwischen auf dem anderen Gerät importiert. Nur bei
  // gleichen Angaben zusammenführen; abweichende Handeingaben bleiben als eigenes Lebensmittel erhalten.
  const own=new Map();
  for(const op of ops)if(op.t==='food'&&!op.insertOnly&&!base.foods[op.f.id]&&!remote.foods[op.f.id])own.set(op.f.id,op.f);
  for(const [id,f] of own){
    if(to.has(id)||ops.some(o=>o.t==='delFood'&&o.id===id||o.t==='food'&&o.insertOnly&&o.f.id===id))continue;
    const x=Object.values(remote.foods).find(x=>x.id.startsWith('f-batch-')&&!base.foods[x.id]&&!x.hidden&&TextImport.batchKey(x)===TextImport.batchKey(f));
    const has=p=>(x.portions||[]).some(q=>q.n===p.n&&q.g===p.g);
    if(x&&x.unit===f.unit&&JSON.stringify(x.n)===JSON.stringify(f.n)&&(f.portions||[]).every(has)&&(!f.ean||f.ean===x.ean)){to.set(id,x.id);gone.add(id);}
  }
  if(!to.size)return ops;
  const swap=x=>x&&to.has(x.food)?{...x,food:to.get(x.food)}:x;
  return ops.filter(op=>!(op.t==='food'&&gone.has(op.f.id))).map(op=>{
    if(op.t==='add'&&to.has(op.e.food)){const {copy,...rest}=op;return {...rest,e:swap(op.e)};}
    if(op.t==='addCombo')return {...op,es:op.es.map(swap)};
    if(op.t==='set'&&to.has(op.patch.food))return {...op,patch:swap(op.patch)};
    if(op.t==='combo'&&op.combo.items)return {...op,combo:{...op.combo,items:op.combo.items.map(swap)}};
    if(op.t==='ingMap')return swap(op);
    if(op.t==='fav'&&to.has(op.id)){const {copy,...rest}=op;return {...rest,id:to.get(op.id),adopted:true};}
    return op;
  });
}
/* Bedingter Abgleich. Beide Kopien werden in derselben Reihenfolge fortgeschrieben. */
function reconcile(base,remote,ops){
  const before=clone(base),after=clone(remote);
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function check(ok){if(!ok)throw Error('Konflikt – betroffener Eintrag wurde anderweitig geändert.');}
  const locate=(d,p,id)=>{
    for(const [day,list] of Object.entries(d.log[p]||{})){
      const e=list.find(x=>x.id===id);if(e)return {day,e};
    }
    return null;
  };
  function target(d,o){
    switch(o.t){
      case 'profile':return d.people.find(p=>p.id===o.p);
      case 'weight':return d.weight[o.p]?.[o.day];
      case 'pause':return [d.pause[o.p]?.[o.day],d.log[o.p]?.[o.day]];
      case 'food':case 'delFood':case 'fav':return d.foods[o.f?.id||o.id];
      case 'combo':case 'delCombo':return d.combos.alle[o.combo?.id||o.id];
      case 'ingMap':return d.ingMap[o.key];
      default:throw Error('Unbekannter Auftrag');
    }
  }
  for(const op of ops){
    const {t,p,id,day}=op;
    if(p)check(after.people.some(x=>x.id===p));
    if(t==='add'||t==='addCombo'){
      const items=t==='add'?[op.e]:op.es;
      let present=0;
      for(const e of items){
        const found=locate(after,p,e.id);
        if(found){check(found.day===day && equal(found.e,e));present++;}
        else if(e.food && before.foods[e.food] && !before.foods[e.food].hidden)check(after.foods[e.food]&&!after.foods[e.food].hidden);
      }
      check(present===0||present===items.length);
      if(!present){
        check(!!before.pause[p]?.[day]===!!after.pause[p]?.[day]);
        applyOp(after,op);
      }
    }else if(t==='set'||t==='del'){
      const a=locate(before,p,id), b=locate(after,p,id);
      if(t==='del'&&!b){applyOp(before,op);continue;}
      check(a&&a.day===day&&b&&equal(a,b));
      if(op.moveTo)check(!!before.pause[p]?.[op.moveTo]===!!after.pause[p]?.[op.moveTo]);
      applyOp(after,op);
    }else if(t==='food' && op.insertOnly){
      // Ein bereits vorhandenes gleichnamiges Lebensmittel hat Vorrang, auch wenn
      // das andere Gerät einen abweichenden Stand gespeichert oder es umbenannt hat. Nie überschreiben.
      applyOp(after,op);
    }else if(t==='fav' && op.adopted){
      check(!!after.foods[id]);applyOp(after,op);
    }else{
      check(t!=='restore' && equal(target(before,op),target(after,op)));
      applyOp(after,op);
    }
    applyOp(before,op);
  }
  return Journal.validate(after);
}
function remoteDoc(remote){
  if(!remote?.rev)throw Error('Die Datei oder ihre Revision fehlt.');
  return ensureDoc(Journal.validate(remote.data));
}
async function resolveConflict(){
  if(!store.blocked || syncing || !connected())return;
  const snap=await backup();
  if(!snap||!confirm('Lokale Sicherung gespeichert? Dropbox-Stand laden und offene lokale Änderungen ausschließlich in der Sicherung behalten?'))return;
  const owner=store.owner,remote=await dbxDownload(),base=remoteDoc(remote);
  if(!writer||!connected()||owner!==store.owner||syncing||JSON.stringify(view)!==snap)throw Error('Zwischenzeitliche Änderung – bitte erneut prüfen.');
  const next={...store,base,rev:remote.rev,pending:[],missing:false,blocked:false,lastSync:Date.now(),status:'ok',error:''};
  Journal.write(localStorage,LS,next);
  Object.assign(store,next);view=computeView();render();scheduleStatus();
}
async function sync(manual){
  if(!connected()){if(manual)toast('Bitte erneut anmelden.');return;}
  if(syncing){syncAgain=true;return syncing;}
  if(!persist())return;
  if(store.blocked){if(manual)toast('Konflikt in den Einstellungen prüfen.');return;}
  store.status='busy';renderStatus();
  const stamp=session;
  const active=()=>{if(!writer||stamp!==session||!connected())throw Error('Sitzung beendet.');};
  syncing=Promise.resolve().then(async()=>{
    try{
      await accessToken();active();
      for(let attempt=0;attempt<4;attempt++){
        const ops=store.pending.slice();
        if(!ops.length){
          const remote=await dbxDownload();active();
          if(!remote){store.missing=true;throw Error('Datei fehlt – Wiederherstellung prüfen.');}
          if(store.pending.length){syncAgain=true;break;}
          store.base=remoteDoc(remote);store.rev=remote.rev;store.missing=false;
          break;
        }
        const restore=ops[0].t==='restore';
        if(!restore&&!store.rev)throw Error('Lokale Einträge gesichert. Dropbox-Datei prüfen.');
        if(restore&&ops[0].expected!==store.rev)throw Error('Wiederherstellung blockiert.');
        const wanted=Journal.validate(computeView());
        const up=await dbxUpload(wanted,store.rev);active();
        if(up.conflict){
          const remote=await dbxDownload();active();
          if(!remote){store.missing=true;throw Error('Datei fehlt. Kein automatischer Ersatz.');}
          const latest=remoteDoc(remote);
          if(JSON.stringify(latest)===JSON.stringify(wanted)){
            store.base=latest;store.rev=remote.rev;store.pending.splice(0,ops.length);
          }else{
            try{
              const pending=adoptFoods(store.base,latest,store.pending);
              const merged=reconcile(store.base,latest,pending);
              // Wiederholte Buchungen dürfen weder Nutzungszähler noch Inhalte verdoppeln.
              const replay=clone(latest);pending.forEach(o=>applyOp(replay,o));
              if(JSON.stringify(merged)!==JSON.stringify(replay))throw Error('Konflikt bei Wiederholung.');
              store.base=latest;store.rev=remote.rev;store.pending=pending;
            }catch(err){store.blocked=true;throw err;}
          }
        }else{
          if(!up.rev)throw Error('Bestätigung fehlt.');
          store.base=wanted;store.rev=up.rev;store.pending.splice(0,ops.length);
        }
        store.missing=false;
        if(!persist())throw Error('Lokale Sicherung fehlgeschlagen.');
        if(!store.pending.length)break;
      }
      if(store.pending.length)throw Error('Änderungen noch offen. Abgleich wiederholen.');
      store.lastSync=Date.now();store.status='ok';store.error='';
    }catch(err){
      store.status=navigator.onLine===false?'offline':'err';store.error=err.message;
      if(manual)toast(store.error);
    }finally{
      if(writer && stamp===session){
        persist();view=computeView();
        if(!typing())render();else renderStatus();
        if(store.status==='ok')scheduleStatus();
        if(syncAgain){syncAgain=false;scheduleSync();}
      }
      syncing=null;
    }
  });
  return syncing;
}
function statusInfo() {
  if(memoryOnly)return {cls:'err',text:'Speichern fehlgeschlagen – bitte sichern'};
  if (!connected()) return { cls: '', text: 'Nicht mit Dropbox verbunden – hier einrichten' };
  if(store.blocked)return {cls:'err',text:'Konflikt – Einstellungen öffnen'};
  if(store.missing)return {cls:'err',text:'Dropbox-Datei fehlt. Kein automatischer Ersatz.'};
  if (store.status === 'busy') return { cls: 'busy', text: 'Wird abgeglichen …' };
  if (store.status === 'offline') return { cls: 'busy', text: 'Offline – Änderungen werden später gespeichert' };
  if (store.status === 'err') return { cls: 'err', text: 'Abgleich fehlgeschlagen – erneut versuchen' };
  if (store.pending.length) return { cls: 'busy', text: 'Änderungen noch nicht gespeichert' };
  if(statusErrors.size)return {cls:'err',text:'Tagebuch synchron · Trinkstatus wird erneut gesendet'};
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
  if (kcal == null && m.energy_100g != null) kcal = decimal(m.energy_100g)===null?null:decimal(m.energy_100g)/4.184;
  if (kcal == null) return null;
  const name = (p.product_name_de || p.product_name || '').trim() || 'Produkt ' + p.code;
  const qty = String(p.quantity || '');
  const unit = /\d\s*(ml|cl|l)\b/i.test(qty) ? 'ml' : 'g';
  const portions = [];
  const sq = num(p.serving_quantity);
  if (sq > 0 && sq < 3000) { let nm = String(p.serving_size || '').replace(/\(.*?\)/g, '').replace(/^\s*1\s+/, '').trim(); if (!nm || /\d/.test(nm) || nm.length > 16) nm = 'Portion'; portions.push({ n: nm, g: sq }); }
  const pq = num(p.product_quantity);
  if (pq > 0 && pq <= 1500 && pq !== sq) portions.push({ n: 'ganze Packung', g: pq });
  const v=decimal;
  const result = { id: 'off-' + p.code, name, brand: String(p.brands || '').split(',')[0].trim(), ean: String(p.code), n: [v(kcal), v(m.proteins_100g), v(m.fat_100g), v(m.carbohydrates_100g), v(m.sugars_100g), v(m.fiber_100g), v(m.salt_100g), null], unit, portions, src: 'off' };
  if(!gtin(result.ean)||!per100(result.n))return null;
  result.asOf=new Date().toISOString();
  return result;
}
async function offProduct(ean) {
  const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(ean) + '?fields=' + OFF_FIELDS);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Open Food Facts antwortet nicht (' + r.status + ')');
  const j = await r.json();
  if(j.status!==1||!j.product)return null;
  if(!gtin(ean)||gtin(j.product.code)!==gtin(ean))throw Error('Strichcode der Antwort stimmt nicht überein.');
  return offToFood(j.product);
}
async function offSearch(q) {
  const p = new URLSearchParams({ search_terms: q, search_simple: 1, action: 'process', json: 1, page_size: 30, fields: OFF_FIELDS });
  const r = await fetch('https://de.openfoodfacts.org/cgi/search.pl?' + p);
  if (r.status === 429 || r.status === 503) throw new Error('Open Food Facts bremst gerade (höchstens etwa 10 Suchen pro Minute). Gleich nochmal versuchen.');
  if (!r.ok) throw new Error('Open Food Facts antwortet nicht (' + r.status + ')');
  const j = await r.json();
  const seen=new Set(Object.values(view.foods).filter(f=>!f.hidden).map(f=>gtin(f.ean)).filter(Boolean));
  return (j.products||[]).map(offToFood).filter(f=>{
    if(!f||seen.has(gtin(f.ean)))return false;
    seen.add(gtin(f.ean));return true;
  });
}
const foodAny = id => food(id) || offCache[id] || DRINKS[id] || null;
/* Für den Eintrag: Kopie des Lebensmittels, die in „Unsere Lebensmittel“ landet */
function foodCopy(f) { const c = clone(f); ['used', 'last', 'lastG', 'lastU', 'fav', 'hidden', 'byMeal'].forEach(k => delete c[k]); return c; }

function vScan(d, ml) {
  return `<div class="screen">
    ${miniBar(d)}<header class="top">${topBar('#/neu/' + d + '/' + ml, '')}<h1>Strichcode</h1><div class="sub">${meal(ml).name} · ${esc(dayLabel(d))}</div></header>
    <main class="content">
      <div class="scanbox"><video id="scanvideo" playsinline muted></video><div class="scanline"></div><div class="scanmsg" id="scanmsg">Kamera wird gestartet …</div></div>
      <label class="dashed photobtn">${I.camera} Strichcode fotografieren<input type="file" id="eanphoto" accept="image/*" capture="environment" hidden></label>
      <form class="addform" data-act="ean">${I.barcode}<input id="ean" inputmode="numeric" pattern="[0-9]*" placeholder="oder Nummer eintippen" autocomplete="off"><button class="textbtn strong">Suchen</button></form>
      <p class="hint">Nährwerte von Markenprodukten kommen aus Open Food Facts. Ist ein Produkt dort nicht bekannt, kannst du es selbst anlegen.</p>
    </main></div>`;
}
let scanner = null, scanBusy = false;
/* Scanner-Einstellungen: hohe Auflösung + gründlich suchen (iPhone liefert sonst nur 640×480 und erkennt kaum etwas).
   Andere Code-Arten werden mit erkannt, damit wir sagen können „das ist kein Produkt-Strichcode“. */
const SCAN_VIDEO = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } };
function scanHints() {
  const hints = new Map(), F = ZXing.BarcodeFormat;
  hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF]);
  hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
  return hints;
}
/* Eigene Scan-Schleife: Videobild → Canvas → ZXing. (Die fertige Video-Funktion der Bibliothek erkennt Kamerabilder nicht zuverlässig.) */
/* Kamera-Stream für die ganze App-Sitzung wiederverwenden: iPhone-Home-Bildschirm-Apps fragen sonst bei jedem Start der Kamera
   neu um Erlaubnis. Nach dem Scannen wird das Bild nur pausiert und erst nach 2 Minuten (oder wenn die App in den Hintergrund geht) ganz beendet. */
let camStream = null, camOffT = null;
function camLive() { return camStream && camStream.getVideoTracks().some(t => t.readyState === 'live'); }
async function camGet() {
  clearTimeout(camOffT);
  if (camLive()) { camStream.getTracks().forEach(t => { t.enabled = true; }); return camStream; }
  try { camStream = await navigator.mediaDevices.getUserMedia(SCAN_VIDEO); }
  catch (e) { if (/Overconstrained|NotReadable/i.test(e.name)) camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); else throw e; }
  return camStream;
}
function camPause() { if (!camStream) return; camStream.getTracks().forEach(t => { t.enabled = false; }); clearTimeout(camOffT); camOffT = setTimeout(camOff, 120000); }
function camOff() { clearTimeout(camOffT); if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; }
document.addEventListener('visibilitychange', () => { if (document.hidden && !scanner && !eanScanner) camOff(); });
async function videoScan(videoId, onCode, onMsg) {
  const stream = await camGet();
  const v = document.getElementById(videoId); if (!v) { camPause(); return null; }
  v.srcObject = stream; v.setAttribute('playsinline', ''); v.muted = true; await v.play().catch(() => {});
  const reader = new ZXing.MultiFormatReader(); reader.setHints(scanHints());
  const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  const ctl = { stopped: false, stop() { if (this.stopped) return; this.stopped = true; if (v) v.srcObject = null; camPause(); } };
  let n = 0;
  const tick = () => {
    if (ctl.stopped) return;
    if (!document.body.contains(v)) { ctl.stop(); return; }
    if (v.readyState >= 2 && v.videoWidth) {
      // abwechselnd ganzes Bild und mittlerer Streifen (dort hält man den Code meist hin)
      const W = v.videoWidth, H = v.videoHeight, band = n++ % 2 === 1, sy = band ? Math.round(H * 0.25) : 0, sh = band ? Math.round(H * 0.5) : H;
      const sc = Math.min(1, 1280 / W); c.width = Math.round(W * sc); c.height = Math.round(sh * sc);
      ctx.drawImage(v, 0, sy, W, sh, 0, 0, c.width, c.height);
      try {
        const res = reader.decodeWithState(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c))));
        if (res && onCode(res) === true) { ctl.stop(); return; }
      } catch (e) { /* nichts gefunden: weiter */ } finally { reader.reset && reader.reset(); }
    }
    setTimeout(tick, 120);
  };
  tick();
  return ctl;
}
// liefert die Nummer bei Produkt-Strichcodes (EAN/UPC), sonst null
function productCode(res) {
  const F = ZXing.BarcodeFormat, f = res.getBarcodeFormat ? res.getBarcodeFormat() : null, t = String(res.getText() || '');
  const value=f===F.UPC_E?expandUPC(t):t;
  if(gtin(value)&&[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.ITF].includes(f))return value;
  return null;
}
const NOT_EAN = t => `Das ist kein Produkt-Strichcode (${t.slice(0, 14)}). Bitte den Strichcode mit der langen Nummer auf der Packung scannen.`;
function loadScript(src) { return new Promise((ok, no) => { if (window.ZXing) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Scanner konnte nicht geladen werden')); document.head.appendChild(s); }); }
async function startScan() {
  const msg = t => { const m = $('#scanmsg'); if (m) m.textContent = t; };
  try {
    await loadScript('lib/zxing.min.js?v=1');
    if (route().v !== 'scan') return;
    stopScan(); scanner = await videoScan('scanvideo', res => { if (scanBusy) return true;
      const code = productCode(res); if (!code) { msg(NOT_EAN(res.getText())); return false; }
      scanBusy = true; if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => lookupEan(code), 0); return true; });
    if (route().v !== 'scan') { stopScan(); return; }
    msg('Strichcode in den Rahmen halten');
  } catch (e) {
    msg(/Permission|NotAllowed/i.test(e.name + e.message) ? 'Kein Zugriff auf die Kamera. In den Einstellungen erlauben oder die Nummer eintippen.' : 'Kamera nicht verfügbar – Nummer bitte eintippen.');
  }
}
/* Strichcode nur ablesen (im Lebensmittel-Formular): eigenes Fenster über der Seite, übersteht Neu-Zeichnen */
let eanScanner = null;
function closeEanScan() { if (eanScanner) { try { eanScanner.stop(); } catch (e) {} eanScanner = null; } const o = document.getElementById('eanov'); if (o) o.remove(); }
async function openEanScan(target) {
  closeEanScan();
  const o = document.createElement('div'); o.id = 'eanov'; o.className = 'eanov';
  o.innerHTML = `<div class="eanbox"><div class="scanbox"><video id="eanvideo" playsinline muted></video><div class="scanline"></div><div class="scanmsg" id="eanmsg">Kamera wird gestartet …</div></div><button type="button" class="secondary" id="eanclose">Abbrechen</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#eanclose').onclick = closeEanScan;
  const msg = t => { const m = document.getElementById('eanmsg'); if (m) m.textContent = t; };
  try {
    await loadScript('lib/zxing.min.js?v=1');
    eanScanner = await videoScan('eanvideo', res => {
      const code = productCode(res); if (!code) { msg(NOT_EAN(res.getText())); return false; } if (navigator.vibrate) navigator.vibrate(30);
      setTimeout(() => { closeEanScan(); const el = typeof target === 'string' ? document.querySelector(target) : target; if (el) { el.value = code; el.dispatchEvent(new Event('input', { bubbles: true })); } toast('Strichcode ' + code + ' übernommen'); }, 0);
      return true;
    });
    msg('Strichcode in den Rahmen halten');
  } catch (e) { msg(/Permission|NotAllowed/i.test(e.name + e.message) ? 'Kein Zugriff auf die Kamera. In den Einstellungen erlauben oder die Nummer eintippen.' : 'Kamera nicht verfügbar – Nummer bitte eintippen.'); }
}
/* Strichcode aus einem Foto lesen (ohne Kamera-Erlaubnis, nutzt die iPhone-Kamera-App) */
async function decodeImageFile(file) {
  await loadScript('lib/zxing.min.js?v=1');
  const url = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const reader = new ZXing.MultiFormatReader(); reader.setHints(scanHints());
  const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  for (const max of [1600, 1000, 2400]) for (const [y0, h0] of [[0, 1], [0.25, 0.5], [0.15, 0.7]]) {
    const W = img.naturalWidth, H = img.naturalHeight, sc = Math.min(1, max / Math.max(W, H)), sy = Math.round(H * y0), sh = Math.round(H * h0);
    c.width = Math.round(W * sc); c.height = Math.round(sh * sc); ctx.drawImage(img, 0, sy, W, sh, 0, 0, c.width, c.height);
    try { const res = reader.decodeWithState(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c)))); if (res) return res; } catch (e) {} finally { reader.reset && reader.reset(); }
  }
  return null;
}
function stopScan() { if (scanner) { try { scanner.stop(); } catch (e) {} scanner = null; } }
async function lookupEan(ean) {
  ean = String(ean).replace(/\D/g, ''); const r = route(); scanBusy = true;
  const m = $('#scanmsg'); if (m) m.textContent = 'Suche ' + ean + ' …';
  if(!gtin(ean)){scanBusy=false;toast('Ungültiger Strichcode');return;}
  const matches=Object.values(view.foods).filter(f=>!f.hidden&&gtin(f.ean)===gtin(ean));
  let mine=matches[0];
  if(matches.length>1){
    const picked=prompt('Mehrere Treffer. Nummer wählen\n'+matches.map((x,i)=>(i+1)+' · '+x.name+' '+(x.brand||'')).join('\n'));
    mine=matches[Number(picked)-1];
    if(!mine){scanBusy=false;return;}
  }
  try {
    let f = mine || null;
    if (!f && typeof katalogBarcode === 'function' && await katalogBarcode(ean, r.d, r.ml)) return; // Lebensmittelbestand vor Open Food Facts online
    if (!f) { f = await offProduct(ean); if (f) offCache[f.id] = f; }
    if (route().v !== 'scan') return;
    if (f) location.hash = `#/menge/${r.d}/${r.ml}/${encodeURIComponent(f.id)}`;
    else { toast('Nicht bei Open Food Facts – bitte selbst anlegen'); location.hash = `#/lebensmittel/neu/${r.d}/${r.ml}/${ean}`; }
  } catch (e) { toast(e.message); if (m) m.textContent = 'Fehler – noch einmal versuchen'; setTimeout(() => { scanBusy = false; if (route().v === 'scan') startScan(); }, 1500); return; }
  finally { if (route().v !== 'scan') scanBusy = false; }
}


/* ---------- Suche ---------- */
function matchesSearch(text, tokens) {
  const name = norm(text);
  return tokens.every(token => name.includes(token));
}
function searchMine(q) {
  const k = norm(q), toks = k.split(' ').filter(Boolean);
  return Object.values(view.foods).filter(f => !f.hidden && f.n && matchesSearch(f.name + ' ' + (f.brand || ''), toks))
    .sort((a, b) => (b.used || 0) - (a.used || 0)).slice(0, 12);
}
/* Alltagswörter → Wörter im BLS */
const SYN = { ei: 'huhnerei', eier: 'huhnerei', spiegelei: 'huhnerei gebraten', nudeln: 'teigwaren', nudel: 'teigwaren', pasta: 'teigwaren', spaghetti: 'teigwaren',
  brotchen: 'weizenbrotchen', semmel: 'weizenbrotchen', kartoffeln: 'kartoffel', tomaten: 'tomate', mohren: 'mohre', karotte: 'mohre', karotten: 'mohre', mohrrube: 'mohre',
  huhn: 'hahnchen', quark: 'speisequark' };
const wordRe = t => new RegExp('(^|[^a-z0-9])' + t.replace(/[^a-z0-9]/g, '') + '($|[^a-z0-9])');
function searchBls(q, max = 40) {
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
    if (!ok || mine.has('bls-' + b.code)) continue; // eigene stehen schon unter „Unsere“
    const first = b.key.split(/[^a-z0-9]+/)[0];
    if (toks[0].includes(first)) s -= toks[0].length > 1 && toks[0].indexOf(first) === 0 ? 8 : 6; else if (!toks[0].some(t => first.startsWith(t))) s += 4;
    if (b.keyC === qc) s -= 20; else if (raw.length === 1 && b.keyC.startsWith(qc) && !toks[0].includes(first)) s -= 4;
    if (/\b(roh|frisch|getrank)\b/.test(b.key)) s -= 1;
    if (/\b(pulver|getrocknet|konserve|glutenfrei|laktosefrei|entkoffeiniert)\b/.test(b.key)) s += 1.5;
    hits.push([s, b]);
  }
  const out = hits.sort((a, b) => a[0] - b[0]).slice(0, max).map(x => blsFood('bls-' + x[1].code));
  const bf = basicFood(q); if (bf && !mine.has(bf.id)) { const i = out.findIndex(f => f.id === bf.id); if (i > 0) out.splice(i, 1); if (i !== 0) out.unshift(bf); }
  return out.slice(0, max);
}
const nutLine = f => `${r0(f.n[0])} kcal · Zu ${f.n[4]==null?'–':fmtG(f.n[4])} · Ew ${f.n[1]==null?"–":fmtG(f.n[1])} je 100 ${f.unit || 'g'}`;

/* ---------- Bausteine ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const d = isDay(h[1]) ? h[1] : dkey(), ml = MEALS.some(m => m.id === h[2]) ? h[2] : mealNow();
  switch (h[0]) {
    case 'tag': return { v: 'day', d };
    case 'analyse': return { v: 'analyse', d };
    case 'neu': return { v: 'add', d, ml, grp: h[3] || '' };
    case 'scan': return { v: 'scan', d, ml };
    case 'katalog': return { v: 'katalog', d, ml, id: h[3] || '' };
    case 'schnell': return { v: 'quick', d, ml };
    case 'menge': return { v: 'amount', d, ml, food: h[3] };
    case 'eintrag': return { v: 'entry', d, id: h[2] };
    case 'duplikat': return { v: 'dup', d, id: h[2] };
    case 'gruppe': return { v: 'group', d, id: (h[2] || '').split('?')[0] };
    case 'lebensmittel': return h[1]==='sammelimport' ? {v:'batchImport'} : h[1] ? { v: 'food', id: h[1], d: isDay(h[2]) ? h[2] : '', ml: h[3] || '', ean: h[4] || '' } : { v: 'foods' };
    case 'verlauf': return { v: 'history', d };
    case 'bearbeiten': return { v: 'edit' };
    case 'mahlzeit': return { v: 'combo', d, ml, id: h[3] || 'neu' };
    case 'mahlzeiten': return { v: 'combos' };
    case 'rezepte': return { v: 'rezepte', d, ml };
    case 'rezept': return { v: 'rezept', d, ml, id: h[3] };
    case 'schaetzen': return { v: 'estimate', d, ml };
    case 'foto': return { v: 'foto', d, ml };
    case 'bericht': return { v: 'report', mon: h[1] || '' };
    case 'protokoll': return { v: 'protocol', von: isDay(h[1]) ? h[1] : '', bis: isDay(h[2]) ? h[2] : '' };
    case 'kurzbefehle': return { v: 'shortcuts' };
    case 'zutat': return { v: 'zutat', d, ml };
    case 'einstellungen': return { v: 'settings' };
  }
  return { v: 'day', d: dkey() };
}
const dayHref = d => d === dkey() ? '#/' : '#/tag/' + d;
function topBar(backHref, right = '') {
  const left = backHref ? `<a class="iconbtn backbtn" href="${backHref}" aria-label="Zurück">${I.back}</a>`
    : (person() ? `<button class="who" data-act="whoNext" aria-label="Person wechseln, jetzt ${esc(person().name)}">${esc(person().name)} <span class="whoswap">⇄</span></button>` : `<a class="who" href="#/einstellungen">Wer bist du?</a>`);
  return `<div class="bar">${left}<div class="icons">${right}</div></div>`;
}
const foot = () => `<a class="foot" href="#/einstellungen" data-status></a>`;
const nIcon = (k, s = 16) => svg(NI[nut(k).icon], s).replace('<svg ', `<svg class="${nutClass(k)}" `); // V69: Symbol immer in der Themenfarbe
const mealStyle = m => `--mbg:${FARBEN[m.c][0]};--mfg:${FARBEN[m.c][1]}`;
/* Balken: Spur = 125 % des Solls, Strich bei 100 % */
const SCALE = 1.25;
const pctW = (v, g) => g > 0 ? Math.min(v / g / SCALE * 100, 100) : 0;
function dayVals(d) { const s = sumVals(dayEntries(d)); return s; }

/* Mini-Leiste oben auf jeder Seite außer der Startseite */
function miniBar(d, extra) {
  const g = goalsOf(), s = dayVals(d), e = extra || null;
  const totals=coverage(e?[s,e]:[s]);
  const kc = s.kcal + (e ? e.kcal : 0), su = s.sugar + (e ? e.sugar : 0);
  return `<a class="minibar" href="#/analyse/${d}" aria-label="Tagesstand">
    <span class="mbtext"><span>${esc(dayLabel(d))} <b>${nutrientText({...totals,kcal:kc},'kcal',fmtK)}</b> / ${fmtK(g.kcal)} kcal</span><span>Zucker <b style="color:${textColor(barColor('sugar', su, g.sugar))}">${nutrientText({...totals,sugar:su},'sugar',r0)}</b> / ${g.sugar} g</span></span>
    <span class="track thin"><span style="width:${pctW(kc, g.kcal)}%;background:${barColor('kcal', kc, g.kcal)}"></span><i style="left:${100 / SCALE}%"></i></span></a>`;
}
const fmtL = x => (Math.round(x * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
/* V64/V65: Tagesübersicht ohne Unvollständig-Hinweis und ohne Sternchen (seit V65 macht nutrientText dasselbe). Teilwerte zeigen die bekannte Summe, ganz Unbekanntes bleibt „–“ (nie 0).
   Rechnung und Kennzeichnung in Analyse, Verlauf, Berichten und Detailansichten unverändert. */
const plainText = (v, k, format) => v.missing?.[k] && !v.known?.[k] ? '–' : format(v[k]);
function homeCard(d) {
  const g = goalsOf(), s = dayVals(d), act = activeToday(who(), d);
  const rows = HOME_ORDER.map((k, i) => {
    const v = s[k], c = fillColor(s, k, g), big = k === 'kcal';
    return `<div class="hrow${big ? ' big' : ''}" role="img" aria-label="${nut(k).name} ${plainText(s,k,k==='fluid'?fmtG:r0)} von ${k === 'fluid' ? fmtG(g[k]) : r0(g[k])} ${nut(k).unit}">
      <span class="nic">${nIcon(k)}</span>
      <span class="track${i === 0 ? ' first' : ''}${i === HOME_ORDER.length - 1 ? ' last' : ''}"><span style="width:${pctW(v, g[k])}%;background:${c}"></span><i style="left:${100 / SCALE}%"></i>${big ? `<em>${fmtK(v)} / ${fmtK(g.kcal)}</em>` : ''}</span></div>`;
  }).join('');
  const rest = g.kcal - s.kcal;
  return `<a class="homecard" href="#/analyse/${d}" aria-label="Analyse öffnen">${rows}
    <span class="hwater">${fmtL(s.drink / 1000)} l getrunken + ${plainText(s,'foodWater',x=>fmtL(x/1000))} l aus Essen = <b>${plainText(s,'fluid',fmtL)}</b> / ${fmtL(g.fluid)} l</span>
    <span class="hfoot"><span>${s.missing.kcal?'Kalorien unvollständig':rest >= 0 ? 'noch ' + fmtK(rest) + ' kcal' : fmtK(-rest) + ' kcal über dem Ziel'}</span>${act ? `<span class="chip orange">Aktiv ${fmtK(act)}</span>` : ''}</span></a>`;
}
function drinkRow(d) {
  const t = lsGet('drinkType', 'd-wasser');
  return `<section class="drinks" aria-label="Trinken">
    <div class="dtypes">${Object.values(DRINKS).map(x => `<button class="dtype ${x.id === t ? 'on' : ''}" data-act="drinkType" data-id="${x.id}">${x.name}</button>`).join('')}</div>
    <div class="dsizes">${drinkSizes().map(ml => `<button class="dsize" data-act="drink" data-ml="${ml}" data-d="${d}" aria-label="${ml} ml ${esc(DRINKS[t].name)}">${svg(NI.fluid, 11)}${ml}</button>`).join('')}</div></section>`;
}
function amountText(e) {
  if (e.recipe && recipeDiarySource(e)) return 'GutKochen';
  if (e.g == null) return e.est ? 'geschätzt' : 'Schnelleintrag';
  const unit = e.unit || 'g';
  return e.u && e.u !== 'g' ? `${fmtQ(e.q || 1)} ${e.u} · ${fmtG(e.g)} ${unit}` : `${fmtG(e.g)} ${unit}`;
}
/* Zuckerstrich unter jedem Eintrag: Anteil des Eintrags am Tages-Zuckerlimit */
const SUGAR_STEPS = [[5, '#6FB26A', 'wenig'], [10, '#E5C04B', 'mittel'], [20, '#F0A35E', 'viel'], [Infinity, '#E0675A', 'sehr viel']];
function sugarLevel(e) {
  if (DRINKS[e.food]) return null; const info=entryVals(e); if(info.missing.sugar)return null; const s = info.sugar, lim = goalsOf().sugar; if (!(s >= 0) || !(lim > 0)) return null;
  const pct = s / lim * 100; return SUGAR_STEPS.find(x => pct <= x[0]);
}
function entryRow(e, d) {
  const v = entryVals(e), sl = sugarLevel(e);
  return `<a class="row entry${sl ? ' sug' : ''}" ${sl ? `style="--sug:${sl[1]}" title="Zucker ${sl[2]}"` : ''} href="#/eintrag/${d}/${encodeURIComponent(e.id)}"><span class="listtext"><span class="fname">${esc(e.name)}</span><span class="liststat">${e.grpName ? esc(e.grpName) + ' · ' : ''}${esc(amountText(e))}</span></span><span class="kcal">${e.est ? '≈ ' : ''}${nutrientText(v,'kcal',fmtK)}</span></a>`;
}

/* Gerichte (Mahlzeit, Rezept, Foto) erscheinen als EIN Eintrag; die Zutaten bleiben einzelne Einträge mit gleichem grp */
function groupItems(es) {
  const out = [], by = {};
  es.forEach(e => { if (!e.grp || e.grp.startsWith('f-')) { out.push(e); return; } const k = e.grp; if (!by[k]) { by[k] = { grp: k, name: e.grpName || 'Mahlzeit', items: [] }; out.push(by[k]); } by[k].items.push(e); });
  return out.map(x => x.items && x.items.length === 1 && !x.items[0].grpName ? x.items[0] : x);
}
function groupRow(x, d) {
  const v = sumVals(x.items), lim = goalsOf().sugar, pct = lim > 0 ? v.sugar / lim * 100 : 0, sl = !v.missing.sugar && lim > 0 ? SUGAR_STEPS.find(y => pct <= y[0]) : null;
  const g = x.items.reduce((a, e) => a + (e.g || 0), 0), amt = x.items[0].grpAmt;
  return `<a class="row entry grp${sl ? ' sug' : ''}" ${sl ? `style="--sug:${sl[1]}"` : ''} href="#/gruppe/${d}/${encodeURIComponent(x.grp)}"><span class="listtext"><span class="fname">${esc(x.name)}</span><span class="liststat">${amt ? esc(amt) + ' · ' : ''}${x.items.length} Zutaten${g ? ' · ' + fmtG(g) + ' g' : ''}</span></span><span class="kcal">${x.items.some(e => e.est) ? '≈ ' : ''}${nutrientText(v,'kcal',fmtK)}</span></a>`;
}
function grpScale(d, grp, k) {
  const items = grpEntries(d, grp); if (!items.length || !(k > 0) || Math.abs(k - 1) < 0.001) return;
  const nq = (items[0].grpQ || 1) * k, amt = items[0].grpU === 'p' ? fmtG(nq) + ' Portion' + (nq > 1 ? 'en' : '') : '';
  items.forEach((e, i) => commit({ t: 'set', p: who(), day: d, id: e.id, patch: { g: e.g != null ? e.g * k : e.g, q: e.u && e.u !== 'g' ? (e.q || 1) * k : e.q, n: e.g == null ? e.n.map(x => x==null?null:x*k) : e.n, grpQ: nq, grpAmt: amt } }, i < items.length - 1));
}
function vGroup(d, grp) {
  const items = dayEntries(d).filter(e => e.grp === grp); if (!items.length) return vMissing(dayHref(d));
  const e0 = items[0], v = sumVals(items), q = e0.grpQ || 1;
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar(dayHref(d))}<div class="titlerow"><h1 class="foodtitle">${esc(e0.grpName || 'Mahlzeit')}</h1>${mealSelect(amtMeal || mealId(e0.meal), 'grpMeal')}</div>
      <div class="sub">${esc(e0.grpAmt || '')}${e0.grpAmt ? ' · ' : ''}${esc(dayLabel(d))}</div></header>
    <main class="content">
      <section class="nutgrid card">${nutGridInner(v)}</section>
      <div class="card"><div class="field"><label>Menge ändern (alle Zutaten zusammen)</label>
        <div class="qrow"><button type="button" class="step" data-act="grpStep" data-d="-0.5" aria-label="weniger">−</button><input id="grpq" inputmode="decimal" value="${esc(fmtG(q))}" aria-label="Anzahl"><span>${e0.grpU === 'p' ? 'Portionen/Stück' + (q > 0 ? ' à ' + fmtG(Math.round(items.reduce((a, e) => a + (e.g || 0), 0) / q)) + ' g' : '') : '× die ursprüngliche Menge'}</span><button type="button" class="step" data-act="grpStep" data-d="0.5" aria-label="mehr">+</button></div>
        <div class="qrow"><span class="qlab">oder gesamt</span><input id="grpg" inputmode="decimal" value="${esc(fmtG(Math.round(items.reduce((a, e) => a + (e.g || 0), 0))))}" aria-label="Gramm gesamt"><span>g</span></div></div></div>
      <section class="group"><div class="grouphead"><span class="grouptitle">Zutaten – antippen zum Ändern</span></div>
        <div class="mlist card">${items.map(e => swipeWrap(e, d, entryRow({ ...e, grpName: '' }, d))).join('')}</div></section>
      <a class="dashed" href="#/neu/${d}/${mealId(e0.meal)}/${encodeURIComponent(grp)}">${I.plus} Zutat ergänzen</a>
      <div class="btnrow" style="padding:12px 0">${grpDelAsk ? `<button class="secondary danger" data-act="grpDel">Wirklich ganz löschen</button><button class="secondary" data-act="grpDelNo">Behalten</button>` : `<button class="secondary danger" data-act="grpDelAsk">Ganzes Gericht löschen</button>`}</div>
    </main></div>`;
}
let grpDelAsk = false;
function grpEntries(d, grp) { return dayEntries(d).filter(e => e.grp === grp); }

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
          <span class="msum">${es.length ? (es.some(e => e.est) ? '≈ ' : '') + nutrientText(s,'kcal',fmtK) + ' kcal' : ''}</span><a class="iconbtn small mplus" href="#/neu/${d}/${m.id}" aria-label="${m.name} eintragen">${I.plus}</a></div>
          ${es.length ? `<div class="mlist">${groupItems(es).map(x => x.items ? swipeWrap({ id: 'g:' + x.grp, meal: x.items[0].meal }, d, groupRow(x, d)) : swipeWrap(x, d, entryRow(x, d))).join('')}</div>${es.filter(e => e.g != null).length >= 2 ? `<a class="mlink" href="#/mahlzeit/${d}/${m.id}/neu">${I.bowl} Als Mahlzeit speichern</a>` : ''}`
            : ys.length && likeY && likeY.d === d && likeY.meal === m.id && likeY.p === who() ? likeYesterdayBox(d, m, ys)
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
let analysePick = {context:'', key:''};
function toggleAnalyse(current,key,context) {
  if(!ANALYSE_ORDER.includes(key)) return current;
  return {context,key:current.context===context && current.key===key ? '' : key};
}
function nutrientSources(all,k) {
  return all.map(e => ({e, v:entryVals(e)[k]})).filter(x => Number.isFinite(x.v) && x.v > 0).sort((a,b) => b.v-a.v);
}
function sourceValue(k,v) {
  if(k==='fluid') return v>0&&v<0.0005?'&lt; 1 ml':fmtK(v*1000)+' ml';
  if(k==='kcal') return v>0&&v<0.5?'&lt; 1 kcal':fmtK(v)+' kcal';
  return (v>0&&v<0.05?'&lt; 0,1':fmtG(v))+' g';
}
function nutrientSourceHtml(all,d,k,total,goal) {
  const sources=nutrientSources(all,k), max=sources.length?sources[0].v:1;
  const titles={kcal:'Kalorienquellen',f:'Fettquellen',c:'Kohlenhydratquellen',sugar:'Zuckerquellen',fiber:'Ballaststoffquellen',p:'Eiweißquellen',salt:'Salzquellen',fluid:'Flüssigkeitsquellen'};
  const fmtTotal=v=>k==='fluid'?fmtL(v)+' l':sourceValue(k,v);
  return `<section class="card ablock" id="nutrientSources"><div class="ahead">${nIcon(k,14)} ${titles[k]}</div>
    <div class="sub"><b style="color:${textColor(barColor(k,total,goal))}">${nutrientText(sumVals(all),k,fmtTotal)}</b> / ${fmtTotal(goal)} Tagesziel</div>
    ${sources.length ? sources.map(({e,v})=>`<a class="row" href="#/eintrag/${esc(d)}/${esc(encodeURIComponent(e.id))}"><span class="listtext"><span class="fname">${esc(e.name)}</span><span class="liststat">${esc(meal(mealId(e.meal)).name)} · ${esc(amountText(e))}${k==='fluid'?(e.unit==='ml'?' · Getränk':' · Wasser aus Essen'):''}</span><span class="track" style="height:5px;margin-top:3px;flex:none"><span style="width:${v/max*100}%;background:${barColor(k,total,goal)}"></span></span></span><b style="white-space:nowrap;font-variant-numeric:tabular-nums">${sourceValue(k,v)}</b><span class="chev">${I.chev}</span></a>`).join(''):'<p class="hint">Keine entsprechende Menge in den Einträgen erfasst.</p>'}
    <p class="hint">Nach Beitrag der tatsächlich eingetragenen Portion sortiert. Einträge antippen zum Öffnen. Fehlende Nährwerte können die Summe zu niedrig ausfallen lassen.${k==='sugar'?' Hier zählt der Zucker wie in der Tagesbilanz (frisches Obst und Gemüse gegebenenfalls halb).':''}</p></section>`;
}
function vAnalyse(d) {
  const g = goalsOf(), all = dayEntries(d), s = sumVals(all), act = activeToday(who(), d);
  const context=who()+'/'+d, selected=analysePick.context===context?analysePick.key:'';
  const rows = ANALYSE_ORDER.map(k => {
    const n = nut(k), v = s[k], c = fillColor(s, k, g);
    const val = nutrientText(s,k,['fluid','salt'].includes(k)?fmtG:fmtK), gl = k === 'fluid' ? fmtG(g[k]) : fmtK(g[k]);
    return `<button type="button" class="arow analyse-toggle${selected===k?' on':''}" data-act="analysePick" data-id="${k}" aria-expanded="${selected===k}" aria-label="${n.name} ${val} von ${gl} ${n.unit}, Quellen ${selected===k?'schließen':'anzeigen'}"><span class="nic">${nIcon(k)}</span>
      <span class="ab ${nutClass(k)}">${n.sub ? '↳ ' : ''}${n.ab}</span>
      <span class="track"><span style="width:${pctW(v, g[k])}%;background:${c}"></span><i style="left:${100 / SCALE}%"></i></span>
      <span class="aval"><b>${val}</b>/${gl}</span></button>`;
  }).join('');
  const sugarSrc = all.map(e => ({ n: e.name, v: entryVals(e).sugar })).filter(x => x.v >= 0.5).sort((a, b) => b.v - a.v);
  const top = sugarSrc.slice(0, 4), rest = sugarSrc.slice(4).reduce((a, x) => a + x.v, 0);
  const sc = ['#F0A35E', '#F6C28E', '#F9D3AE', '#FBE1C6', '#FDEBDB'];
  const sugarSegs = [...top.map((x, i) => ({ n: x.n.split(/[ ,(]/)[0], v: x.v, c: sc[i], l: r0(x.v) + ' g' })), ...(rest ? [{ n: 'Rest', v: rest, c: sc[4], l: r0(rest) + ' g' }] : [])];
  const mealSegs = MEALS.map(m => ({ n: m.name, v: sumVals(all.filter(e => mealId(e.meal) === m.id)).kcal, c: FARBEN[m.c][0], t: FARBEN[m.c][1] })).map(x => ({ ...x, l: fmtK(x.v) }));
  // Richtwerte je Mahlzeit (Anteil am Tagesziel, nur Orientierung): Frühstück 25–30 %, Mittag 30–35 %, Abend 25–30 %, zwischendurch zusammen bis 15 %
  const mk = ids => sumVals(all.filter(e => ids.includes(mealId(e.meal)))).kcal, MAXP = 50;
  const mealGuide = [['Frühstück', ['frueh'], 25, 30, 'orange'], ['Mittag', ['mittag'], 30, 35, 'gruen'], ['Abend', ['abend'], 25, 30, 'blau'], ['Zwischendurch', MEALS.filter(m => !m.anchor).map(m => m.id), 0, 15, 'gelb']].map(([n, ids, lo, hi, c]) => {
    const v = mk(ids), pc = g.kcal > 0 ? v / g.kcal * 100 : 0;
    return `<div class="mgrow"><span class="mgname">${n}</span><span class="mgtrack"><em style="left:${lo / MAXP * 100}%;width:${(hi - lo) / MAXP * 100}%"></em><span style="width:${Math.min(100, pc / MAXP * 100)}%;background:${FARBEN[c][1]}"></span></span><span class="mgval"><b>${fmtK(v)}</b><small>/${lo ? fmtK(g.kcal * lo / 100) + '–' + fmtK(g.kcal * hi / 100) : '≤' + fmtK(g.kcal * hi / 100)}</small></span></div>`;
  }).join('');
  const miss = Math.max(0, g.fluid - s.fluid);
  const fluidSegs = [{ n: 'Getränke', v: s.drink / 1000, c: '#8EC5E8', l: fmtG(s.drink / 1000) + ' l' }, { n: 'aus Lebensmitteln', v: s.foodWater / 1000, c: '#C7E0F6', l: fmtG(s.foodWater / 1000) + ' l' }, { n: 'fehlt', v: miss, c: 'var(--line2)', l: fmtG(miss) + ' l' }];
  return `<div class="screen">
    <header class="top">${topBar(dayHref(d))}<div class="titlerow"><h1>Analyse</h1><span class="sub">${esc(dayLabel(d))}</span></div></header>
    <main class="content">
      <section class="card acard">${rows}${incomplete(s)}<div class="afoot"><span><i class="tick"></i>Soll</span>${act ? `<span>Aktiv ${fmtK(act)} kcal</span>` : ''}${isPause(d) ? '<span>Pause</span>' : ''}</div></section>
      <p class="hint">Nährwertbalken antippen, um die Quellen anzuzeigen. Erneut antippen zum Schließen.</p>
      ${selected ? nutrientSourceHtml(all,d,selected,s[selected],g[selected]) : ''}
      ${sugarSegs.length ? `<section class="card ablock"><div class="ahead">${nIcon('sugar', 14)} Zuckerquellen</div>${stack(sugarSegs)}</section>` : ''}
      <p class="hint">Zucker aus frischem Obst und Gemüse zählt nur halb (das Limit gilt für freien Zucker). Trockenobst, Saft und gezuckerte Konserven zählen voll.${s.sugarAll - s.sugar >= 0.5 ? ` Heute: ${r0(s.sugar)} g zählen, Zucker gesamt ${r0(s.sugarAll)} g.` : ''}</p>
      <p class="hint">Der farbige Strich unter jedem Eintrag zeigt, wie viel dieser Eintrag von deinem Tages-Zuckerlimit (${fmtK(g.sugar)} g) ausmacht: ${SUGAR_STEPS.map((x, i) => `<span style="white-space:nowrap"><i style="display:inline-block;width:16px;height:3px;border-radius:2px;vertical-align:middle;margin-right:3px;background:${x[1]}"></i>${i < 3 ? 'bis ' + x[0] + ' %' : 'mehr'}</span>`).join(' · ')}.</p>
      ${s.kcal ? `<section class="card ablock"><div class="ahead">${nIcon('kcal', 14)} Kalorien je Mahlzeit</div>${stack(mealSegs)}<div class="mguide">${mealGuide}<div class="mghint"><i></i>Richtwert (Anteil am Tagesziel ${fmtK(g.kcal)} kcal)</div></div></section>` : ''}
      <section class="card ablock"><div class="ahead">${nIcon('fluid', 14)} Flüssigkeit</div>${stack(fluidSegs, g.fluid)}</section>
    </main></div>`;
}

/* ---------- Eintragen ---------- */
let searchText = '', offRes = null, offBusy = false, offErr = '', offQ = '', offT = null;
const offMem = new Map(), offTimes = [];
/* Open Food Facts automatisch mitsuchen (nach kurzer Tipp-Pause); ältere Antworten werden verworfen */
async function runOff(q, auto) {
  if (!q || q.length < 3) return;
  if (offMem.has(q)) { offRes = { q, list: offMem.get(q) }; refreshResults(); return; }
  const now = Date.now(); while (offTimes.length && now - offTimes[0] > 60000) offTimes.shift();
  if (auto && offTimes.length >= 8) { refreshResults(); return; } // Limit von Open Food Facts schonen: dann nur noch per Taste
  offTimes.push(now);
  offQ = q; offBusy = true; offErr = ''; refreshResults();
  try { const list = await offSearch(q); offMem.set(q, list); list.forEach(f => { if (!view.foods[f.id]||view.foods[f.id].hidden) offCache[f.id]=f; }); if (offQ === q) offRes = { q, list }; }
  catch (err) { if (offQ === q) offErr = navigator.onLine === false ? 'Keine Verbindung zum Internet' : err.message; }
  if (offQ === q) { offBusy = false; refreshResults(); }
}
/* Zuletzt/Häufig je Person: aus dem eigenen Tagebuch (letzte 120 Tage). Lebensmittel und Favoriten sind gemeinsam. */
let statsCache = {};
function myStats() {
  const L = (view.log || {})[who()] || {}, days = Object.keys(L).sort().slice(-120);
  if (statsCache.view === view && statsCache.p === who()) return statsCache.m;
  const m = {};
  days.forEach(d => L[d].forEach((e, i) => { if (!e.food || DRINKS[e.food]) return;
    const x = m[e.food] || (m[e.food] = { used: 0, last: '', byMeal: {} });
    x.used++; x.last = d + String(i).padStart(3, '0'); x.byMeal[e.meal] = (x.byMeal[e.meal] || 0) + 1; if (e.g) { x.lastG = e.g; x.lastU = e.u || ''; } }));
  statsCache = { view, p: who(), m }; return m;
}
/* gespeicherte Mahlzeiten: wie oft und zu welcher Mahlzeit die aktive Person sie eingetragen hat (grp = Mahlzeit-ID~…) */
let comboStatsCache = {};
function myComboStats() {
  if (comboStatsCache.view === view && comboStatsCache.p === who()) return comboStatsCache.m;
  const L = (view.log || {})[who()] || {}, m = {};
  Object.keys(L).sort().slice(-120).forEach(d => { const seen = new Set(); L[d].forEach(e => { if (!e.grp || seen.has(e.grp)) return; seen.add(e.grp);
    const id = String(e.grp).split('~')[0], x = m[id] || (m[id] = { used: 0, byMeal: {} }); x.used++; x.byMeal[e.meal] = (x.byMeal[e.meal] || 0) + 1; }); });
  comboStatsCache = { view, p: who(), m }; return m;
}
function myFoods() { const m = myStats(); return Object.values(view.foods).filter(f => !f.hidden && f.n).map(f => m[f.id] ? { ...f, ...m[f.id] } : { ...f, used: 0, last: '', byMeal: {} }); }
function lastAmount(f) {
  const st = myStats()[f.id] || {}, u = st.lastG ? st.lastU : f.lastU, g = st.lastG || f.lastG;
  if (g && u && u !== 'g') { const p = portionsOf(f).find(x => x.n === u); if (p) return { u, q: g / p.g, g }; }
  if (g) return { u: 'g', q: 1, g };
  const p = portionsOf(f)[0]; return { u: p.n, q: 1, g: p.g };
}
const amtLabel = (a, unit) => a.u === 'g' ? `${fmtG(a.g)} ${unit || 'g'}` : `${fmtQ(a.q)} ${a.u}`;
function quickRow(f, d, ml) {
  const a = lastAmount(f), kc = f.n[0]==null?null:f.n[0] * a.g / 100;
  return `<div class="row food"><a class="listtext" href="#/menge/${d}/${ml}/${encodeURIComponent(f.id)}"><span class="fname">${f.fav ? '<span class="star on">★</span> ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${esc(amtLabel(a, f.unit))} · ${fmtK(kc)} kcal</span></a>
    <button class="qadd" data-act="quickAdd" data-id="${esc(f.id)}" aria-label="${esc(f.name)}, ${esc(amtLabel(a, f.unit))} eintragen">${I.plus}</button></div>`;
}
const foodRow = (f, d, ml) => `<a class="row food" href="#/menge/${d}/${ml}/${encodeURIComponent(f.id)}">
  <span class="listtext"><span class="fname">${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span><span class="chev">${I.chev}</span></a>`;
function quickList(d, ml) {
  const tab = lsGet('tab', 'fav'), mine = myFoods();
  const forMeal = f => (f.byMeal || {})[ml] || 0;
  let list;
  if (tab === 'fav') list = mine.filter(f => f.fav).sort((a, b) => forMeal(b) - forMeal(a) || a.name.localeCompare(b.name, 'de'));
  else if (tab === 'recent') list = mine.filter(f => f.last).sort((a, b) => String(b.last).localeCompare(String(a.last))).slice(0, 25);
  else list = mine.filter(f => f.used).sort((a, b) => (forMeal(b) * 3 + (b.used || 0)) - (forMeal(a) * 3 + (a.used || 0))).slice(0, 25);
  const empty = { fav: 'Noch keine Favoriten. Tippe beim Eintragen auf den Stern.', recent: 'Noch nichts eingetragen.', often: 'Noch nichts eingetragen.' }[tab];
  return `${comboList(d, ml)}<div class="seg3" role="tablist">${[['fav', 'Favoriten'], ['recent', 'Zuletzt'], ['often', 'Häufig']].map(([id, n]) => `<button role="tab" aria-selected="${tab === id}" class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${n}</button>`).join('')}</div>
    ${list.length ? `<div class="card">${list.map(f => quickRow(f, d, ml)).join('')}</div><p class="hint center">Plus trägt die zuletzt gegessene Menge ein.</p>` : `<div class="card"><div class="empty">${empty}</div></div>`}`;
}
function historySearch(tokens, mine) {
  const log = view.log[who()] || {}, found = [];
  const shown = new Set(mine.map(f => norm(f.name + (f.brand ? ' (' + f.brand + ')' : ''))));
  for (const day of Object.keys(log).sort().reverse()) {
    for (const item of groupItems(log[day]).reverse()) {
      const photoGroup = item.grp?.startsWith('f-') && item.grpName && matchesSearch(item.grpName, tokens);
      const group = Boolean(item.items || photoGroup);
      const name = photoGroup ? item.grpName : item.name;
      if ((!group && view.foods[item.food]?.hidden) || !matchesSearch(name, tokens)) continue;
      const key = norm(name);
      if (shown.has(key)) continue;
      shown.add(key);
      const items = photoGroup ? log[day].filter(e => e.grp === item.grp) : item.items || [item];
      found.push({ day, name, group, id: group ? item.grp : item.id, items });
      if (found.length === 12) return found;
    }
  }
  return found;
}
function historySearchRow(hit) {
  const { day, name, group, id, items } = hit;
  const g = items.reduce((total, e) => total + (e.g || 0), 0);
  const amount = group ? (g ? fmtG(g) + ' g' : items[0].grpAmt || '') : amountText(items[0]);
  const info = [dayLabel(day), amount, (items.some(e => e.est) ? '≈ ' : '') + nutrientText(sumVals(items),'kcal',fmtK) + ' kcal'].filter(Boolean).join(' · ');
  return `<button class="row food estrow" data-act="historySearchAdd" data-day="${esc(day)}" data-id="${esc(id)}" data-group="${group ? '1' : '0'}" aria-label="${esc(name + ', ' + info + ', erneut eintragen')}"><span class="listtext"><span class="fname">${esc(name)}</span><span class="liststat">${esc(info)}</span></span><span class="chev">${I.plus}</span></button>`;
}
function repeatHistoryEntry(to, ml, from, id, group) {
  const items = dayEntries(from).filter(e => group ? e.grp === id : e.id === id);
  if (!items.length) return false;
  const sourceId = group ? id.split('~')[0] : '';
  const grp = group ? sourceId + '~' + uid() : undefined;
  const es = items.map(e => ({ ...e, id: uid(), meal: ml, grp }));
  commit({ t: 'addCombo', p: who(), day: to, meal: ml, id: sourceId, es }, true);
  toast(`${(group ? items[0].grpName : items[0].name) || 'Mahlzeit'} erneut eingetragen`);
  return true;
}
/* Abschnitt Markenprodukte (Open Food Facts online), unverändert aus V58 */
const offSection = (q, d, ml) => `<section class="group"><div class="grouphead"><span class="grouptitle">Markenprodukte (Open Food Facts)</span></div>
      ${offRes && offRes.q === q ? (offRes.list.length ? `<div class="card">${offRes.list.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Kein Produkt gefunden</div></div>')
        : offBusy && offQ === q ? '<div class="card"><div class="empty"><span class="spinner"></span> Suche bei Open Food Facts …</div></div>'
        : q.length < 3 ? '<div class="card"><div class="empty">Ab 3 Buchstaben wird hier mitgesucht</div></div>'
        : `<button class="dashed" data-act="offSearch">${I.search} ${offErr ? 'Nochmal versuchen' : `„${esc(q)}“ bei Open Food Facts suchen`}</button>`}
      ${offErr ? `<p class="hint">${esc(offErr)}</p>` : ''}</section>`;
function addResults(d, ml) {
  const q = searchText.trim();
  if (!q) return quickList(d, ml);
  const tokens = norm(q).split(' ').filter(Boolean);
  const mine = searchMine(q), bls = searchBls(q), recent = historySearch(tokens, mine);
  const drinks = Object.values(DRINKS).filter(f => matchesSearch(f.name, tokens));
  const estimates = estimateMatches(tokens);
  if (!rezepte && !rezErr && !rezLoading) startRecipeSearch();
  const recipes = recipeMatches(tokens).slice(0, 12);
  return `${recent.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Schon eingetragen</span></div><div class="card">${recent.map(historySearchRow).join('')}</div></section>` : ''}
    ${comboList(d, ml, q)}${mine.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Unsere Lebensmittel</span></div><div class="card">${mine.map(f => quickRow(f, d, ml)).join('')}</div></section>` : ''}
    ${recipes.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Rezepte</span></div><div class="card">${recipes.map(x => recipeSearchRow(x, d, ml)).join('')}</div></section>`
      : rezErr ? '<button class="dashed" data-act="recipeSearchRetry">Rezepte erneut laden</button>'
        : !rezepte ? '<p class="hint">Rezepte werden geladen …</p>' : ''}
    ${drinks.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Getränke</span></div><div class="card">${drinks.map(f => foodRow(f, d, ml)).join('')}</div></section>` : ''}
    <section class="group"><div class="grouphead"><span class="grouptitle">Bundeslebensmittelschlüssel</span></div>
      ${!BLS ? '<div class="card"><div class="empty">Lebensmittel werden geladen …</div></div>' : bls.length ? `<div class="card">${bls.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Nichts gefunden</div></div>'}</section>
    ${typeof katalogAktiv === 'function' && katalogAktiv() ? katalogSection(q, d, ml) : offSection(q, d, ml)}
    ${estimates.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Gericht-Schätzwerte</span></div><div class="card">${estimates.map(([g, i]) => `<button class="row food estrow" data-act="searchEstimate" data-i="${i}"><span class="listtext"><span class="fname">${esc(g[0])}</span></span><span class="chev">${I.chev}</span></button>`).join('')}</div></section>` : ''}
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
  if (w.dataset.wheel === 'addMeal') { const r = route(); history.replaceState(null, '', `#/neu/${r.d}/${id}${r.grp ? '/' + encodeURIComponent(r.grp) : ''}`); lastRouteKey = JSON.stringify(route()); document.querySelectorAll('.tools a').forEach(a => { a.href = a.getAttribute('href').replace(/\/[a-z]+$/, '/' + id); }); }
  else if (w.dataset.wheel === 'grpMeal') { const r = route(); if (r.v === 'group') { const items = grpEntries(r.d, r.id); items.forEach((e, i) => commit({ t: 'set', p: who(), day: r.d, id: e.id, patch: { meal: id } }, true)); toast('In ' + meal(id).name + ' verschoben'); } }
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
      <div class="titlerow entrytitle"><h1>Eintragen</h1><div class="mealpick entrymeal"><select data-act="addMeal" aria-label="Mahlzeit">${MEALS.map(m=>`<option value="${m.id}"${m.id===ml?' selected':''}>${m.name}</option>`).join('')}</select><span aria-hidden="true">${I.chev}</span></div></div>
      <form class="addform entrylookup" data-act="search" role="search">${I.search}<input id="q" type="search" placeholder="Lebensmittel, Rezepte suchen" value="${esc(searchText)}" autocomplete="off" autocorrect="off" enterkeyhint="search"></form>
      <div class="tools entrytools"><a class="tool" href="#/scan/${d}/${ml}">${I.barcode}<span>Strichcode</span></a><a class="tool" href="#/rezepte/${d}/${ml}">${I.book}<span>GutKochen</span></a><a class="tool" href="#/schaetzen/${d}/${ml}">${I.dish}<span>Schätzen KI</span></a><a class="tool" href="#/lebensmittel/neu/${d}/${ml}">${I.own}<span>Eigenes</span></a></div>
    </header>
    <main class="content" id="results">${addResults(d, ml)}</main>
  </div>`;
}

/* ---------- Menge ---------- */
let amt = null, amtMeal = null, amtDay = null, delAsk = false, dayDelAsk = false;
/* V62: „Wie gestern“ mit Auswahl. ids der neuen Einträge stehen beim Öffnen fest (Schutz vor Mehrfachübernahme). */
let likeY = null;
function likeYesterdayBox(d, m, ys) {
  const sel = ys.filter(e => likeY.sel.includes(e.id)), v = sumVals(sel), n = sel.length;
  return `<div class="likey" role="group" aria-label="Von gestern übernehmen">
    <div class="likeyhead"><b>Von gestern übernehmen</b><span><button type="button" class="linkish" data-act="likeYAll">Alle auswählen</button> · <button type="button" class="linkish" data-act="likeYNone">Alle abwählen</button></span></div>
    ${ys.map(e => `<label class="likeyrow"><input type="checkbox" data-act="likeYPick" data-id="${esc(e.id)}" ${likeY.sel.includes(e.id) ? 'checked' : ''}><span class="listtext"><span class="fname">${esc(e.name)}</span><span class="liststat">${e.grpName ? esc(e.grpName) + ' · ' : ''}${esc(amountText(e))}</span></span><span class="kcal">${e.est ? '≈ ' : ''}${nutrientText(entryVals(e), 'kcal', fmtK)}</span></label>`).join('')}
    <div class="likeysum">${n} von ${ys.length} ausgewählt · ${n ? nutrientText(v, 'kcal', fmtK) : 0} kcal</div>
    <div class="btnrow" style="padding:0"><button type="button" class="primary" data-act="likeYGo" ${n ? '' : 'disabled'}>${n ? `${n} übernehmen` : 'Nichts ausgewählt'}</button><button type="button" class="secondary" data-act="likeYNo">Abbrechen</button></div></div>`;
}
function initAmt(f, entry) {
  if (amt) return amt;
  if (entry && entry.g != null) amt = { u: entry.u || 'g', q: entry.q || 1, g: entry.g };
  else amt = lastAmount(f);
  return amt;
}
function photoEntryFood(e) { return amt && amt.photoName && amt.photoName.trim() !== e.name ? null : e.food; }
function previewRows(d, f, g, entry) { return previewRowsVals(d, entryVals({ n: f.n, g, unit: f.unit || 'g', ...(entry && entry.photo ? {food:photoEntryFood(entry),name:amt.photoName||entry.name} : {food:entry?.food||f.id,name:entry?.name||f.name}) }), entry && !isDup() ? entry.id : null); } // beim Duplizieren bleibt das Original in der Tagessumme
function previewRowsVals(d, add, skipId) {
  const go = goalsOf(), base = sumVals(dayEntries(d).filter(e => e.id !== skipId));
  const combined=coverage([base,add]);
  return incomplete(combined)+['kcal', 'f', 'c', 'sugar', 'fiber', 'p', 'salt'].map(k => {
    const b = base[k], a = b + add[k], cb = barColor(k, b, go[k]), ca = barColor(k, a, go[k]);
    const wb = pctW(b, go[k]), wa = Math.max(0, pctW(a, go[k]) - wb), fmt = k === 'salt' ? fmtG : fmtK;
    return `<div class="prow"><span class="nic">${nIcon(k, 14)}</span><span class="track"><span style="width:${wb}%;background:${cb}"></span><span style="width:${wa}%;background:${ca};opacity:.85"></span><i style="left:${100 / SCALE}%"></i></span>
      <span class="pval">${nutrientText(base,k,fmt)} → <b style="color:${textColor(ca)}">${nutrientText({...combined,[k]:a},k,fmt)}</b></span></div>`;
  }).join('');
}
const nutGridInner = v => incomplete(v)+`<div><b>${nutrientText(v,'kcal',fmtK)}</b><span>kcal</span></div><div><b>${nutrientText(v,'f',fmtNutG)}</b><span>Fett g</span></div><div><b>${nutrientText(v,'c',fmtNutG)}</b><span>KH g</span></div><div><b>${nutrientText(v,'sugar',fmtNutG)}</b><span>Zucker g</span></div><div><b>${nutrientText(v,'fiber',fmtNutG)}</b><span>Ballast. g</span></div><div><b>${nutrientText(v,'p',fmtNutG)}</b><span>Eiweiß g</span></div>`;
const fullNutGrid = v => nutGridInner(v) + '<div><b>' + nutrientText(v,'salt',fmtNutG) + '</b><span>Salz g</span></div><div><b>' + (v.drink>0?nutrientText(v,'drink',fmtNutG):nutrientText(v,'foodWater',fmtNutG)) + '</b><span>' + (v.drink > 0 ? 'Getränk ml' : 'Wasser g') + '</span></div>';
function amountInner(d, f, entry) {
  const a = amt, unit = f.unit || 'g', v = entryVals({ n: f.n, g: a.g, unit, ...(entry && entry.photo ? {food:photoEntryFood(entry),name:amt.photoName||entry.name} : {food:entry?.food||f.id,name:entry?.name||f.name}) });
  return `<section class="units">${[...portionsOf(f), { n: 'g', g: null }].map(p => `<button class="unitbtn ${a.u === p.n ? 'on' : ''}" data-act="unit" data-u="${esc(p.n)}" data-g="${p.g || ''}">${p.n === 'g' ? (unit === 'ml' ? 'Milliliter' : 'Gramm') : esc(p.n)}<small>${p.g ? fmtG(p.g) + ' ' + unit : 'frei'}</small></button>`).join('')}</section>
    <section class="counter card">
      <button class="cbtn" data-act="step" data-dir="-1" aria-label="Weniger">−</button>
      <div class="cval">${a.u === 'g' ? `<input id="grams" inputmode="decimal" value="${esc(editNumber(a.g))}" aria-label="Menge in ${unit}"><small>${unit}</small>` : `<b>${fmtQ(a.q)}</b><small>${esc(a.u)} · ${fmtG(a.g)} ${unit}</small>`}</div>
      <button class="cbtn" data-act="step" data-dir="1" aria-label="Mehr">+</button></section>
    <section class="nutgrid card">${entry && entry.photo ? fotoNutSummary(v) : fullNutGrid(v)}</section>
    <section class="card preview"><div class="ahead">Danach</div>${previewRows(amtDay || d, f, a.g, entry)}</section>
    ${entry && entry.photo ? photoEntryFields(entry, a) : ''}`;
}
function photoEntryFields(entry,a) {
  return `<section class="card"><div class="field"><label for="photoEntryName">Name dieses Eintrags</label><input id="photoEntryName" value="${esc(a.photoName ?? entry.name)}"></div><div class="field three">${FOTO_NUTRIENTS.map((label,j)=>`<div><label for="pen${j}">${label} je 100 g</label><input id="pen${j}" class="photoEntryN" data-n="${j}" inputmode="decimal" value="${esc(editNumber((a.photoN || nOf(entry))[j]))}"></div>`).join('')}</div><p class="hint">Änderungen gelten nur für diesen Tagebucheintrag, nicht für die Datenbank.</p></section>`;
}
function vAmount(d, ml, fid, entry, dup) {
  const f = entry ? (foodAny(entry.food) || { id: entry.food, name: entry.name, n: nOf(entry), unit: entry.unit || 'g', portions: [] }) : foodAny(fid);
  if (!f) { if (!BLS && /^bls-/.test(fid || '')) { loadBls().then(render); return `<div class="screen"><div class="login"><p class="sub">Wird geladen …</p></div></div>`; } return vMissing(dayHref(d)); }
  const fv = entry ? { ...f, n: dup ? dupN(entry) : nOf(entry), unit: entry.unit || f.unit } : { ...f, n: f.n.slice() };
  initAmt(fv, entry);
  if(entry && entry.photo){if(!amt.photoN)amt.photoN=entry.n.slice(); if(amt.photoName==null)amt.photoName=entry.name;fv.n=amt.photoN;}
  const cur = amtMeal || (entry ? entry.meal : ml), inMine = !!view.foods[f.id], fav = inMine && view.foods[f.id].fav;
  const src = entry && entry.photo && !entry.food ? 'Foto-Schätzung / eigene Werte' : f.src === 'off' ? 'Open Food Facts' : f.src === 'bls' ? 'BLS' : f.drink ? 'Getränk' : 'Eigenes';
  return `<div class="screen">
    ${miniBar(amtDay || d)}
    <header class="top">${topBar(entry ? dayHref(d) : '#/neu/' + d + '/' + ml, f.id && !f.drink ? `<button class="iconbtn star ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(f.id)}" aria-label="Favorit">${fav ? '★' : '☆'}</button>` : '')}
      ${dup ? '<h1>Eintrag duplizieren</h1><div class="foodtitle dupname">' + esc(entry.name) + '</div>' : `<h1 class="foodtitle">${esc(entry ? entry.name : f.name)}</h1>`}<div class="sub">${src} · ${r0(fv.n[0])} kcal je 100 ${fv.unit || 'g'}</div>${!entry && typeof katalogNote === 'function' ? katalogNote(f.id) : ''}${dup ? dupTarget(cur, entry, d) : ''}</header>
    <main class="content" id="amount" data-fid="${esc(f.id)}">${amountInner(d, fv, entry)}</main>
    <div class="bottom">
      ${dup ? '' : `<div class="whenrow">${mealSelect(cur, 'amtMeal')}${entry ? `<label class="datepick"><span class="sr">Tag</span><input type="date" data-act="amtDay" value="${amtDay || d}" max="${dkey()}"></label>` : ''}</div>`}
      <button class="primary" data-act="${dup ? 'dupSave' : entry ? 'saveEntry' : 'addEntry'}" data-id="${esc(entry ? entry.id : f.id)}">${amtBtnWord(entry)} · ${fmtK(fv.n[0]==null?null:fv.n[0] * amt.g / 100)} kcal</button>
      ${dup ? (!entry.photo && f.id && foodAny(f.id) && !f.drink ? `<a class="textbtn center" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : '')
        : entry ? (delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(entry.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>`
        : `<div class="btnrow" style="padding:0">${!entry.photo && f.id && foodAny(f.id) && !f.drink ? `<a class="textbtn" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : ''}<button class="smallbtn" data-act="delAsk">Löschen</button></div>`)
        : (f.id && foodAny(f.id) && !f.drink ? `<a class="textbtn center" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : '')}
    </div>
  </div>`;
}
/* ---------- V60: Eintrag duplizieren (dieselbe Eingabemaske, Original bleibt unverändert) ---------- */
const isDup = () => route().v === 'dup';
const amtBtnWord = entry => isDup() ? 'Duplikat speichern' : entry ? 'Speichern' : 'Eintragen';
let dupNew = null, dupKeep = null, dupFood = null; // Kennung des Duplikats (doppeltes Tippen speichert es nur einmal), Zwischenstand während „Werte ändern“, dort korrigiertes Lebensmittel
// Nährwerte des Duplikats: die des Originals; nur wenn während des Duplizierens „Werte ändern“ gespeichert wurde, die korrigierten Werte
function dupN(e) { const f = dupFood && dupFood === e.food && !e.photo ? foodAny(e.food) : null; return f ? f.n.slice() : nOf(e); }
function dupTarget(cur, e, d) {
  return `<section class="card duptarget"><div class="ahead">Ziel des Duplikats</div><div class="whenrow">${mealSelect(cur, 'amtMeal')}<label class="datepick"><span class="sr">Tag</span><input type="date" data-act="amtDay" value="${amtDay}" max="${dkey()}"></label></div>
    <p class="hint">Kopie von ${esc(meal(e.meal).name)} · ${esc(dayLabel(d))}. Der ursprüngliche Eintrag bleibt unverändert.</p></section>`;
}
function dupView(r) {
  const e = dayEntries(r.d).find(x => x.id === r.id);
  if (!e) return vMissing(dayHref(r.d));
  if (!dupNew) dupNew = uid();
  if (amtDay == null) amtDay = dkey(); // Ziel standardmäßig heute
  const recipe=recipeDiaryView(r,e,true); if(recipe)return recipe;
  if (e.g == null) return vQuick(r.d, e.meal, e, true);
  return vAmount(r.d, e.meal, e.food, e, true);
}
// Neuer, eigenständiger Eintrag aus dem Original; Gerichtszugehörigkeit wird nicht übernommen, damit das Gericht des Originals unverändert bleibt
function dupEntry(e, patch) {
  const x = { ...clone(e), ...patch, id: dupNew || uid() };
  ['grp', 'grpName', 'grpAmt', 'grpQ'].forEach(k => delete x[k]);
  return x;
}
function dupCommit(e, x) {
  const day = amtDay && isDay(amtDay) ? (amtDay <= dkey() ? amtDay : dkey()) : dkey(), f = x.food ? foodAny(x.food) : null;
  commit({ t: 'add', p: who(), day, e: x, copy: f && !f.drink && !(view.foods[f.id] && !view.foods[f.id].hidden) ? foodCopy(f) : null }, true);
  toast(`Duplikat gespeichert: ${meal(mealId(x.meal)).name} · ${dayLabel(day)}`);
  dupNew = null; dupKeep = null; dupFood = null;
  location.hash = dayHref(day);
}
const vMissing = back => `<div class="screen"><header class="top">${topBar(back)}<h1>Nicht gefunden</h1></header><main class="content"><p class="sub">Dieser Eintrag existiert nicht mehr.</p></main></div>`;

function quickNumber(x,i) { return x==null?'':i===0?editNumber(Math.round(x)):x>0&&x<0.1?'< 0,1':editNumber(Number(x.toFixed(1))); }
function vQuick(d, ml, e, dup) {
  const n = e?.n, v = i => n ? esc(quickNumber(n[i],i)) : '';
  return `<div class="screen">
    ${miniBar(dup ? amtDay : d)}
    <header class="top">${topBar(e ? dayHref(d) : '#/neu/' + d + '/' + ml)}${dup ? '<h1>Eintrag duplizieren</h1><div class="sub">Schätzung</div>' + dupTarget(amtMeal || e.meal, e, d) : `<div class="titlerow"><h1>${e ? 'Schätzung' : 'kcal selbst schätzen'}</h1>${mealSelect(amtMeal || (e ? e.meal : ml), 'amtMeal')}</div>`}</header>
    <main class="content"><form class="card" id="quickform" data-act="quick">
      <div class="field"><label for="qn">Was war es?</label><input id="qn" name="name" value="${e ? esc(e.name) : ''}" placeholder="z. B. Stück Kuchen beim Bäcker" autocomplete="off"></div>
      <div class="field"><label for="qk">Kalorien (kcal)</label><input id="qk" name="kcal" inputmode="decimal" value="${v(0)}" autocomplete="off"></div>
      <div class="field three"><div><label for="qs">Zucker g</label><input id="qs" name="sugar" inputmode="decimal" value="${v(4)}"></div><div><label for="qf">Fett g</label><input id="qf" name="f" inputmode="decimal" value="${v(2)}"></div><div><label for="qp">Eiweiß g</label><input id="qp" name="p" inputmode="decimal" value="${v(1)}"></div></div>
      <p class="hint" style="padding:0 14px 12px">Nur die Kalorien sind nötig. Der Eintrag wird mit „≈“ als geschätzt markiert.</p>
    </form>${e?`<section class="nutgrid card">${fullNutGrid(entryVals(e))}</section>`:''}</main>
    <div class="bottom"><button class="primary" data-act="${dup ? 'quickDup' : e ? 'quickUpdate' : 'quickSave'}" data-id="${e ? esc(e.id) : ''}" data-meal="${ml}">${dup ? 'Duplikat speichern' : e ? 'Speichern' : 'Eintragen'}</button>
      ${dup ? '' : e ? (delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(e.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>` : `<button class="smallbtn" data-act="delAsk">Löschen</button>`) : ''}</div>
  </div>`;
}

/* ---------- Lebensmittel ---------- */
function vFoods() {
  const list = Object.values(view.foods).filter(f => !f.hidden && f.n).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return `<div class="screen">${miniBar(dkey())}
    ${miniBar(dkey())}
    <header class="top">${topBar('#/bearbeiten')}<h1>Unsere Lebensmittel</h1><div class="sub">Eigene, gescannte und schon gegessene</div></header>
    <main class="content">
      <a class="dashed" href="#/lebensmittel/neu">${I.plus} Neues Lebensmittel anlegen</a>
      <a class="dashed" href="#/lebensmittel/sammelimport">${I.plus} Mehrere Lebensmittel importieren</a>
      ${list.length ? `<div class="card">${list.map(f => `<a class="row food" href="#/lebensmittel/${encodeURIComponent(f.id)}"><span class="listtext"><span class="fname">${f.fav ? '<span class="star on">★</span> ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span><span class="chev">${I.chev}</span></a>`).join('')}</div>`
        : '<div class="card"><div class="empty">Noch nichts. Alles, was du einträgst, landet automatisch hier.</div></div>'}
    </main></div>`;
}
// V71: Entwurf nur im Arbeitsspeicher; keine Änderung ohne ausdrückliche Bestätigung.
let batchDraft=null;
function batchState(){
  if(!batchDraft || batchDraft.session!==session || batchDraft.owner!==store.owner)
    batchDraft={session,owner:store.owner,text:'',preview:null,reading:false,error:''};
  return batchDraft;
}
function batchPreviewHtml(d){
  const res=d.preview;
  if(!res) return '';
  const rowHtml=res.rows.map(r=>{
    const f=r.food, status=r.status==='new'?'Neu':r.status==='skip'?'Vorhanden / übersprungen':'Fehler';
    return `<div class="row"><div class="listtext"><span class="fname">${esc(r.name)}</span><span class="liststat"><b>${status}</b>${r.info?' ('+esc(r.info)+')':''}${f&&f.brand?' · '+esc(f.brand):''}</span>
      ${f?`<span class="liststat">Je 100 ${esc(f.unit)}: ${TextImport.KEYS.map((k,i)=>esc(TextImport.LABEL[k])+': '+(f.n[i]===null?'unbekannt':editNumber(f.n[i])+(i===0?' kcal':' g'))).join(' · ')}</span>
      ${f.portions.length?`<span class="liststat">${f.portions.map(p=>esc(p.n)+': '+editNumber(p.g)+' '+esc(f.unit)).join(' · ')}</span>`:''}`:''}
      ${r.errors.length?`<span class="liststat txtstat bad">${esc(r.errors.join(' · '))}</span>`:''}</div></div>`;
  }).join('');
  return `<div class="card"><div class="field" role="status"><b>${res.rows.length} erkannt · ${res.additions.length} neu · ${res.skipped} übersprungen</b>
    ${res.errors.length?`<p class="hint txtstat bad">Kein Import möglich. Bitte alle Fehler korrigieren.</p>${!res.rows.length?`<p class="hint">${esc(res.errors.join(' '))}</p>`:''}`:'<p class="hint">Bitte Angaben prüfen. Vorhandene Lebensmittel werden nicht verändert. Unbekannte Werte bleiben unbekannt.</p>'}
    </div>${rowHtml}</div>`;
}
function vBatchImport(){
  const d=batchState(), n=d.preview?.additions.length||0;
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar('#/lebensmittel')}<h1>Sammelimport</h1></header>
    <main class="content">
      <div class="card"><div class="field"><label for="batchFile">Textdatei auswählen (.txt)</label><input id="batchFile" type="file" accept=".txt,text/plain" ${d.reading?'disabled':''}>
      <label for="batchText">Oder Importtext einfügen</label>
      <textarea id="batchText" rows="8" placeholder="GutEssen-Import 1&#10;Name: …&#10;Bezug: 100 g" ${d.reading?'disabled':''}>${esc(d.text)}</textarea>
      <p class="hint">Je Lebensmittel ein Block mit „GutEssen-Import 1“. Bis zu 250 Lebensmittel auf einmal.</p>
      ${d.error?`<p role="alert" class="hint txtstat bad">${esc(d.error)}</p>`:''}
      <button class="secondary" data-act="batchPreview" ${d.reading?'disabled':''}>Vorschau prüfen</button>
      </div></div>
      <div id="batchPreview">${batchPreviewHtml(d)}</div>
      <p class="hint">Die Lebensmittel werden gemeinsam für beide Profile gespeichert, nicht ins Tagebuch eingetragen.</p>
      <button class="primary" data-act="batchSave" ${!n||d.preview.errors.length||d.reading?'disabled':''}>${n?n+' ':''}Lebensmittel importieren</button>
      <a class="dashed" href="#/lebensmittel">Abbrechen</a>
    </main></div>`;
}
function previewBatch(){
  const d=batchState(); if(d.reading)return;
  d.text=$('#batchText').value; d.error=''; d.preview=TextImport.parseBatch(d.text,view.foods);
  render(); $('#batchPreview')?.scrollIntoView({block:'start'});
}
function saveBatch(){
  const d=batchState();
  if(!d.preview || d.reading || d.preview.errors.length || !d.preview.additions.length) return;
  if(!connected() || !person() || !store.rev || store.blocked || store.missing || memoryOnly ||
    store.pending.some(o=>o.t==='restore')) { toast('Bitte zuerst die Datensicherung und den Dropbox-Abgleich prüfen.'); return; }
  // Ansicht kann sich seit der Vorschau (z.B. durch einen Abgleich) verändert haben.
  const text=$('#batchText').value, latest=TextImport.parseBatch(text,view.foods);
  if(text!==d.text || JSON.stringify(latest)!==JSON.stringify(d.preview)) {
    d.text=text; d.preview=latest; render(); toast('Stand hat sich geändert – bitte Vorschau erneut prüfen.'); return;
  }
  const ops=latest.additions.map(f=>({t:'food',f,insertOnly:true,at:new Date().toISOString()}));
  const next={...store,pending:store.pending.concat(ops)};
  try{
    const wanted=clone(view); ops.forEach(op=>applyOp(wanted,op)); Journal.validate(wanted);
    // Ein atomarer Journalschreibvorgang: erst nach dessen Erfolg wird der Entwurf
    // zur sichtbaren, synchronisierbaren Änderung. Bei Fehler keine Teilübernahme.
    Journal.write(localStorage,LS,next);
    store.pending=next.pending; view=wanted;
  }catch(err){
    toast('Import nicht gespeichert. Bitte lokalen Speicher prüfen.'); return;
  }
  offMem.clear(); offRes=null; batchDraft=null;
  scheduleSync();
  toast(ops.length+' Lebensmittel lokal gespeichert – Dropbox-Abgleich folgt.');
  location.hash='#/lebensmittel';
}
let foodDel = false, foodBack = '';
function vFood(id, d, ml, ean) {
  const isNew = id === 'neu', f = isNew ? { name: d ? searchText.trim() : '', brand: '', n: ['', '', '', '', '', '', '', ''], unit: 'g', portions: [], ean } : foodAny(id);
  if (!f) return vMissing('#/lebensmittel');
  const n = nOf(f), back = isNew && d ? '#/neu/' + d + '/' + ml : (foodBack || '#/lebensmittel');
  const val = i => isNew ? '' : editNumber(f.n[i]);
  const tf = isNew && txtImp && txtImp.key === who() + location.hash && txtImp.res ? txtImp.res.flags : {};
  const fld = (nm, lb, i) => `<div${tf[TextImport.KEYS[i]] ? ' class="txtchk"' : ''}><label for="f${nm}">${lb}</label><input id="f${nm}" name="${nm}" inputmode="decimal" value="${val(i)}"></div>`;
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar(back)}<h1>${isNew ? 'Neues Lebensmittel' : 'Werte ändern'}</h1>${!isNew && f.src === 'bls' ? '<div class="sub">Aus dem BLS – deine Änderung gilt nur für euch</div>' : ''}</header>
    <main class="content">${isNew ? (!kiAn() ? '' : gutessenToken ? `<div class="sub" style="margin:0 0 6px">Nährwerttabelle der Packung ablesen lassen:</div>${photoBtns('label', 'Foto machen', 'Aus Fotos wählen')}<div class="hint" id="labelstat" hidden></div>`
      : `<p class="hint">Tipp: Mit dem Zugangscode in den <a href="#/einstellungen">Einstellungen</a> kann die App die Nährwerttabelle einer Packung vom Foto ablesen.</p>`) + txtImportBox() : ''}
    <form class="card" id="foodform" data-act="foodSave">
      <div class="field"><label for="fn">Name</label><textarea id="fn" name="name" rows="2" autocomplete="off">${esc(f.name)}</textarea></div>
      <div class="field"><label for="fb">Marke (freiwillig)</label><input id="fb" name="brand" value="${esc(f.brand || '')}" autocomplete="off"></div>
      <div class="field"><label>Werte je 100</label><div class="seg" style="padding:0"><button type="button" class="${f.unit !== 'ml' ? 'on' : ''}" data-act="funit" data-unit="g">Gramm</button><button type="button" class="${f.unit === 'ml' ? 'on' : ''}" data-act="funit" data-unit="ml">Milliliter (Getränk)</button></div><input type="hidden" name="unit" value="${f.unit === 'ml' ? 'ml' : 'g'}"></div>
      <div class="field three">${fld('kcal', 'kcal', 0)}${fld('f', 'Fett g', 2)}${fld('c', 'KH g', 3)}</div>
      <div class="field three">${fld('sugar', 'Zucker g', 4)}${fld('fiber', 'Ballast. g', 5)}${fld('p', 'Eiweiß g', 1)}</div>
      <div class="field three">${fld('salt', 'Salz g', 6)}${fld('water', 'Wasser g', 7)}<div></div></div>
      <p class="hint" style="padding:0 14px 8px">Bleibt kcal leer, rechnet die App sie aus Fett, KH, Eiweiß und Ballaststoffen aus (grau angezeigt).</p>
      <div class="field"><label for="fpo">Eigene Einheiten (freiwillig), eine pro Zeile: Name und Menge in g bzw. ml, z. B. „Becher 150“. Nur eine erkennbare Portionsgröße übernehmen; Packungsinhalt ist nicht automatisch eine Portion.</label><textarea id="fpo" name="portions" rows="3" placeholder="Keine eigene Einheit hinterlegt">${esc((f.portions || []).map(p => p.n + ' ' + editNumber(p.g)).join('\n'))}</textarea></div>
      <div class="field"><label for="fe">Strichcode (freiwillig)</label><div class="eanrow"><input id="fe" name="ean" inputmode="numeric" pattern="[0-9]*" value="${esc(f.ean || '')}" autocomplete="off"><button type="button" class="secondary eanscan" data-act="eanScan" aria-label="Strichcode scannen">${I.barcode} Scannen</button></div></div>
    </form>
    ${!isNew && view.foods[id] ? (foodDel ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="foodDelYes" data-id="${esc(id)}">Wirklich entfernen</button><button class="secondary" data-act="foodDelNo">Behalten</button></div>`
      : `<button class="smallbtn" data-act="foodDel">Aus „Unsere Lebensmittel“ entfernen</button>`) : ''}
    </main>
    <div class="bottom"><button class="primary" data-act="foodSave" data-id="${esc(id)}" data-d="${d}" data-ml="${ml}">${isNew && d ? 'Speichern und eintragen' : 'Speichern'}</button></div>
  </div>`;
}

/* ---------- V66: Lebensmittel aus Text (lokal, ohne KI) ---------- */
let txtImp = null; // { key, open, res, set: [Feld-IDs aus dem letzten Import] }
const TXT_FIELDS = ['fkcal', 'fp', 'ff', 'fc', 'fsugar', 'ffiber', 'fsalt', 'fwater']; // Reihenfolge wie n[]
const TXT_PROMPT = `Gib die Nährwerte für das folgende Lebensmittel genau in diesem Format aus, ohne weitere Erklärungen.
Nur Werte angeben, die auf der Verpackung oder in einer verlässlichen Quelle stehen. Fehlende Werte als „unbekannt“ angeben, nicht schätzen.
Werte immer je 100 g (feste Lebensmittel) bzw. je 100 ml (Getränke), nie je Portion. Dezimalkomma verwenden.

GutEssen-Import 1
Name: …
Marke: … (oder unbekannt)
Bezug: 100 g (oder 100 ml)
Energie: … kcal
Fett: … g
Kohlenhydrate: … g
davon Zucker: … g
Ballaststoffe: … g
Eiweiß: … g
Salz: … g
Wasser: … g
Portion: Bezeichnung = … g (nur wenn angegeben, eine Zeile je Einheit)

Lebensmittel: `;
function txtImportBox() {
  const t = txtImp && txtImp.key === who() + location.hash ? txtImp : null;
  if (!t || !t.open) return `<button type="button" class="dashed txtbtn" data-act="txtOpen">${I.clip} Text einfügen</button>${t && t.res ? txtStatus(t.res) : ''}`;
  return `<section class="card txtbox"><div class="field"><label for="ftxt">Nährwerttext hier einfügen (z. B. von der Packung, einer Webseite, ChatGPT oder Claude)</label>
    <textarea id="ftxt" rows="8" autocomplete="off" placeholder="z. B.&#10;Nährwerte je 100 g&#10;Energie 377 kcal&#10;Fett 6,8 g …"></textarea></div>
    <div class="btnrow">${navigator.clipboard && navigator.clipboard.readText ? `<button type="button" class="secondary" data-act="txtPaste">${I.clip} Aus Zwischenablage</button>` : ''}<button type="button" class="secondary" data-act="txtApply">Übernehmen</button></div>
    <div class="btnrow"><button type="button" class="smallbtn" data-act="txtPrompt">Vorlage für ChatGPT/Claude kopieren</button><button type="button" class="smallbtn" data-act="txtClose">Schließen</button></div>
    ${t.res ? txtStatus(t.res) : ''}</section>`;
}
function txtStatus(r) {
  if (!r.recognized) return '<div class="hint txtstat bad" role="status">Keine Nährwertangaben erkannt. Es wurde nichts übernommen.</div>';
  const L = TextImport.LABEL, KK = TextImport.KEYS;
  const took = [r.nameSure || r.name ? 'Name' : '', r.brand ? 'Marke' : '', r.basisOk ? 'je 100 ' + r.unit : ''].filter(Boolean)
    .concat(KK.filter((k, i) => r.n[i] != null).map(k => L[k]), r.portions.length ? [r.portions.length === 1 ? '1 Einheit' : r.portions.length + ' Einheiten'] : []);
  const unk = r.basisOk ? KK.filter((k, i) => r.n[i] == null && !r.flags[k]).map(k => L[k]) : [];
  const chk = Object.entries(r.flags).map(([k, m]) => `<li><b>${esc(L[k])}:</b> ${esc(m)}</li>`).concat(r.notes.map(m => `<li>${esc(m)}</li>`));
  return `<div class="hint txtstat${chk.length ? ' warn' : ''}" role="status">${took.length ? `<p>Übernommen: ${esc(took.join(', '))}. Noch nicht gespeichert – bitte prüfen und dann speichern.</p>` : '<p>Keine Werte übernommen.</p>'}
    ${unk.length ? `<p>Nicht im Text, bleibt unbekannt: ${esc(unk.join(', '))}.</p>` : ''}${chk.length ? `<p><b>Bitte prüfen:</b></p><ul>${chk.join('')}</ul>` : ''}</div>`;
}
/* Ergebnis in die bestehende Maske schreiben. Nichts wird gespeichert. Ohne erkannte Angaben bleibt alles unverändert. */
function txtApply(text) {
  const r = TextImport.parse(text), key = who() + location.hash;
  const prev = txtImp && txtImp.key === key ? txtImp.set || [] : [], prevPo = txtImp && txtImp.key === key ? txtImp.po || [] : [];
  txtImp = { key, open: !r.recognized, res: r, set: [], po: r.recognized ? [] : prevPo };
  if (!r.recognized) { render(); return r; }
  const put = (id, v) => { const el = $('#' + id); if (el) { el.value = v; txtImp.set.push(id); } };
  if (r.name && (r.nameSure || !$('#fn').value.trim())) put('fn', r.name);
  if (r.brand) put('fb', r.brand);
  if (r.basisOk) {
    prev.filter(id => TXT_FIELDS.includes(id)).forEach(id => { const el = $('#' + id); if (el) el.value = ''; }); // Werte des vorigen Imports nicht stehen lassen
    const form = $('#foodform'); form.querySelectorAll('[data-act="funit"]').forEach(b => b.classList.toggle('on', b.dataset.unit === r.unit)); form.querySelector('input[name="unit"]').value = r.unit;
    TextImport.KEYS.forEach((k, i) => { if (r.n[i] != null) put(TXT_FIELDS[i], editNumber(r.n[i])); else if (r.got[k] || r.flags[k]) put(TXT_FIELDS[i], ''); });
  }
  { // Einheiten ergänzen; Zeilen aus dem vorigen Import werden ersetzt, eigene Zeilen bleiben
    const po = $('#fpo'), keep = po.value.split('\n').map(l => l.trim()).filter(l => l && !prevPo.includes(l)), have = parsePortions(keep.join('\n')).map(p => norm(p.n));
    const add = r.portions.filter(p => !have.includes(norm(p.n))).map(p => p.n + ' ' + editNumber(p.g));
    txtImp.po = add; po.value = keep.concat(add).join('\n');
  }
  render(); foodKcalHint();
  return r;
}

/* ---------- Verlauf ---------- */
const counts = (k, p = who()) => dayEntries(k, p).length > 0 && !isPause(k, p);
function inGoal(k) { const g = goalsOf(), s = dayVals(k); return !s.missing.kcal && !s.missing.sugar && s.kcal <= g.kcal && s.sugar <= g.sugar; }
function streak(end=dkey()) {
  let n = 0, k = end;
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
  const used = sums.filter(x => x.on), avg = used.length ? Object.fromEntries(ANALYSE_ORDER.map(k => [k, used.reduce((a, x) => a + x.s[k], 0) / used.length])) : null;
  if(avg)Object.assign(avg,coverage(used.map(x=>x.s)));
  const max = Math.max(g.kcal * SCALE, ...sums.map(x => x.s.kcal)) || 1;
  const bal = used.reduce((a, x) => a + (g.kcal - x.s.kcal), 0), st = streak(end), fc = forecast();
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar('#/')}<h1>Verlauf</h1>
      <div class="daynav small"><a class="iconbtn" href="#/verlauf/${dadd(end, -7)}" aria-label="Woche davor">${I.back}</a><span class="sub">${dayShort(days[0])} – ${dayShort(days[6])}</span>
      ${end < dkey() ? `<a class="iconbtn" href="#/verlauf/${dadd(end, 7)}" aria-label="Woche danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      <section class="card chartcard">
        <div class="chart" role="img" aria-label="Kalorien je Tag">
          <div class="goalline" style="bottom:${g.kcal / max * 100}%"><span>Ziel ${fmtK(g.kcal)}</span></div>
          ${sums.map(x => `<a class="col" href="#/analyse/${x.k}" aria-label="${esc(dayShort(x.k))}: ${x.pause ? 'Pause' : nutrientText(x.s,'kcal',fmtK) + ' kcal'}"><span class="val">${x.pause ? 'P' : x.on ? nutrientText(x.s,'kcal',fmtK) : ''}</span><span class="barv" style="height:${x.s.kcal / max * 100}%;background:${barColor('kcal', x.s.kcal, g.kcal)}"></span></a>`).join('')}
        </div>
        <div class="chartlabels">${sums.map(x => `<span>${esc(dparse(x.k).toLocaleDateString('de-DE', { weekday: 'short' }))}</span>`).join('')}</div>
      </section>
      <section class="card">
        <div class="kpis"><div><b>${used.length && !avg.missing.kcal ? (bal >= 0 ? '−' : '+') + fmtK(Math.abs(bal)) : '–'}</b><span>kcal Bilanz der Woche</span></div><div><b>${st}</b><span>${st === 1 ? 'Tag' : 'Tage'} in Folge im Soll${avg?.missing.sugar||avg?.missing.kcal?' (nur prüfbare Tage)':''}</span></div></div>
        ${avg ? `<div class="nutgrid">${nutGridInner(avg)}</div><p class="hint" style="padding:0 14px">Salz ${nutrientText(avg,'salt',fmtG)} g · Flüssigkeit ${nutrientText(avg,'fluid',fmtG)} l im Schnitt</p>
          <p class="hint" style="padding:0 14px 12px">Durchschnitt aus ${used.length} ${used.length === 1 ? 'Tag' : 'Tagen'} mit Einträgen; Pausentage zählen nicht. Vergleich mit heutigen Zielen. Auch reine Trinktage zählen. „Im Soll“ heißt: Kalorien und Zucker nicht über dem Ziel.</p>` : '<div class="empty">Diese Woche noch nichts eingetragen</div>'}
      </section>
      <a class="dashed" href="#/bericht/${d.slice(0, 7)}">${I.chart} Monatsbericht (zum Drucken oder als PDF)</a>
      <a class="dashed" href="#/protokoll/${dadd(d, -6)}/${d}">${I.book} Ernährungsprotokoll für einen Zeitraum (PDF)</a>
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
  const goalField = (k, lb) => `<div><label for="g${k}">${lb}</label><input id="g${k}" name="c_${k}" inputmode="decimal" value="${c[k] ? esc(editNumber(c[k])) : ''}" placeholder="${esc(k === 'fluid' ? fmtG(g.auto[k]) : fmtK(g.auto[k] ?? g[k]))}"></div>`;
  return `<div class="screen">
    ${miniBar(dkey())}
    <header class="top">${topBar('#/')}<h1>Bearbeiten</h1></header>
    <main class="content">
      <section class="group"><div class="grouphead"><span class="grouptitle">Schriftgröße für ${esc(p.name)}</span></div>
        <div class="card"><div class="seg">${FONT_SIZES.map(([z, l]) => `<button type="button" class="${fontZoom() === z ? 'on' : ''}" data-act="font" data-z="${z}">${l}</button>`).join('')}</div></div></section>
    <form id="profform" data-act="profile">
      <section class="group"><div class="grouphead"><span class="grouptitle">Profil von ${esc(p.name)}</span></div>
        <div class="card">
          <div class="field"><label>Geschlecht</label><div class="seg" style="padding:0">${[['m', 'Mann'], ['w', 'Frau']].map(([v, l]) => `<button type="button" class="${pr.sex === v ? 'on' : ''}" data-act="pset" data-k="sex" data-v="${v}">${l}</button>`).join('')}</div><input type="hidden" name="sex" value="${pr.sex}"></div>
          <div class="field three"><div><label for="pb">Geburtsjahr</label><input id="pb" name="born" inputmode="numeric" value="${esc(pr.born)}"></div><div><label for="pc">Größe cm</label><input id="pc" name="cm" inputmode="numeric" value="${esc(pr.cm)}"></div><div><label for="pk">Gewicht kg</label><input id="pk" name="kg" inputmode="decimal" value="${esc(editNumber(g.kg))}"></div></div>
          ${h && h.weightKg ? `<p class="hint" style="padding:0 14px 8px">Gewicht kommt aus Apple Health (${esc(fmtG(num(h.weightKg)))} kg${h.weightDate ? ', ' + esc(dayShort(h.weightDate)) : ''}).</p>` : ''}
          <div class="field"><label>Aktivität (PAL)</label><div class="seg4">${PALS.map(([v, l]) => `<button type="button" class="${num(pr.pal) === v ? 'on' : ''}" data-act="pset" data-k="pal" data-v="${v}">${String(v).replace('.', ',')}<small>${l}</small></button>`).join('')}</div><input type="hidden" name="pal" value="${pr.pal}"></div>
          <div class="field three"><div><label for="pd">Unterdeckung %</label><input id="pd" name="deficit" inputmode="numeric" value="${esc(pr.deficit)}"></div><div><label for="pt">Zielgewicht kg</label><input id="pt" name="targetKg" inputmode="decimal" value="${num(pr.targetKg) ? esc(editNumber(pr.targetKg)) : ''}"></div><div></div></div>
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
          <div class="field"><label>Balkenfarben (fest, Orientierung für den Alltag, keine medizinischen Grenzwerte): ${esc(rateRulesText())}</label></div>
          <div class="field"><label for="pdr">Trink-Tasten in ml (mit Komma getrennt, z. B. 150, 200, 250)</label><input id="pdr" name="drinks" inputmode="decimal" value="${esc((pr.drinks || DRINK_SIZES).join(', '))}"></div>
        </div></section>
      <button class="primary">Speichern</button>
    </form>
      <section class="group"><div class="grouphead"><span class="grouptitle">Lebensmittel</span></div>
        <div class="card"><a class="row" href="#/lebensmittel"><span class="label">Unsere Lebensmittel und Favoriten</span><span class="chev">${I.chev}</span></a>
        <a class="row" href="#/lebensmittel/neu"><span class="label">Neues Lebensmittel anlegen</span><span class="chev">${I.chev}</span></a>
        <a class="row" href="#/mahlzeiten"><span class="label">Unsere Mahlzeiten</span><span class="chev">${I.chev}</span></a></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Weitere Einstellungen</span></div>
        <div class="card"><a class="row" href="#/einstellungen"><span class="label">Person, Dropbox, Foto-Schlüssel, Kurzbefehle …</span><span class="chev">${I.chev}</span></a></div></section>
    </main>
    ${foot()}</div>`;
}

function vLogin() {
  const code = isStandalone() || (lsGet('verifier', null) && !lsGet('withRedirect', false));
  return `<div class="screen"><div class="login">
    <img src="apple-touch-icon.png?v=gut20270101" alt="" style="width:96px;height:96px;border-radius:22px">
    <h2 style="margin:0;font-size:28px">${APP_NAME}</h2>
    ${store.pending.length?'<p>Offene Einträge bleiben auf diesem Gerät. Mit demselben Konto anmelden.</p><button class="secondary" data-act="backup">Lokal sichern</button>':''}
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
function trashSection() {
  const L = trashOf();
  return `<section class="group" id="trash"><div class="grouphead"><span class="grouptitle">Zuletzt gelöscht · ${esc(person().name)}</span></div>
    <div class="card">${L.length ? L.map(x => `<div class="row trashrow"><span class="listtext"><span class="fname">${esc(x.e.name)}</span><span class="liststat">${esc(dayShort(x.day))} · ${esc(meal(x.e.meal).name)} · ${esc(amountText(x.e))}${x.e.grpName ? ' · ' + esc(x.e.grpName) : ''}</span></span><span class="kcal">${x.e.est ? '≈ ' : ''}${nutrientText(entryVals(x.e), 'kcal', fmtK)}</span><button type="button" class="secondary small" data-act="trashRestore" data-id="${esc(x.e.id)}">Wiederherstellen</button></div>`).join('')
      : '<div class="para">Keine gelöschten Einträge.</div>'}
      <p class="hint" style="padding:0 14px 12px">Die letzten ${TRASH_MAX} gelöschten Einträge von ${esc(person().name)} bleiben hier. Wiederhergestellt wird mit Datum, Mahlzeit, Menge und allen Werten.</p></div></section>`;
}
function vSettings() {
  const pendingCode = lsGet('verifier', null) && !lsGet('withRedirect', false), conn = connected(), h = healthOf(who());
  return `<div class="screen">${miniBar(dkey())}
    <header class="top">${topBar('#/', `<button class="iconbtn" data-act="refresh" aria-label="Aktualisieren">${I.refresh}</button>`)}<h1>Einstellungen</h1></header>
    <main class="content">
      <section class="group"><div class="grouphead"><span class="grouptitle">Dieses iPhone</span></div>
        <div class="card"><div class="para">Wer benutzt es?</div>
          <div class="seg">${view.people.map(p => `<button class="${who() === p.id ? 'on' : ''}" data-act="who" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Schriftgröße${person() ? ' für ' + esc(person().name) : ''}</span></div>
        <div class="card"><div class="seg">${FONT_SIZES.map(([z, l]) => `<button class="${fontZoom() === z ? 'on' : ''}" data-act="font" data-z="${z}">${l}</button>`).join('')}</div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Dropbox</span></div>
        <div class="card">
          <div class="para">${conn ? '<b>Verbunden.</b> Das Tagebuch liegt in eurer Dropbox unter <b>Apps › Wohnmobil-Checkliste › naehrwerte.json</b>.'
            : 'Meldet euch auf jedem iPhone einmal mit eurem <b>gemeinsamen Dropbox-Konto</b> an.'}</div>
          <div class="para" data-status style="display:flex;align-items:center;gap:8px;padding-top:0"></div>
                    ${store.blocked?'<p class="para">Offene Änderungen konnten nicht zusammengeführt werden. Die lokale Fassung sichern und vor der Übernahme des Dropbox-Stands vergleichen.</p><button class="secondary" data-act="resolve">Lokal sichern und Dropbox-Stand wählen</button>':''}
${conn ? `<div class="btnrow"><button class="secondary" data-act="refresh">Jetzt abgleichen</button><button class="secondary danger" data-act="logout">Abmelden</button></div>`
          : `<div class="btnrow"><a class="primary" data-act="login" href="${esc(loginHref(!isStandalone()))}" ${isStandalone() ? 'target="_blank" rel="noopener"' : ''}>Mit Dropbox anmelden</a></div>
            ${pendingCode || isStandalone() ? `<form class="field" data-act="code"><label for="code">Code von Dropbox:</label>
              <input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Code einfügen"><button class="secondary" style="margin-top:6px">Code bestätigen</button></form>` : ''}`}
        </div>
        ${store.error && conn ? `<p class="hint">Letzter Fehler: ${esc(store.error)}</p>` : ''}</section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Apple Health</span></div>
        <div class="card"><div class="para">${esc(healthWarning[who()]||'')} ${h?.date&&h.date!==dkey()?'Letzter Stand ist nicht von heute. ':''}${h?.src==='txt'?'Datum nach Datei-Upload. ':''}${h ? `Zuletzt übernommen: aktive Energie ${fmtK(num(h.activeKcal))} kcal${h.weightKg ? ', Gewicht ' + esc(fmtG(num(h.weightKg))) + ' kg' : ''} (${esc(h.date || '')}).${h.raw != null && !num(h.activeKcal) && !num(h.weightKg) ? `<br><span class="hint">In der Datei naehrwerte-health-${esc(who())}.txt wurden keine Werte gefunden. Inhalt: „${esc(h.raw.slice(0, 120)) || 'leer'}“</span>` : ''}` : 'Noch keine Daten. Ein Kurzbefehl schreibt aktive Energie und Gewicht in die Dropbox-Datei <b>naehrwerte-health-' + esc(who()) + '.txt</b>.'}</div>
          <a class="row" href="#/kurzbefehle"><span class="label">Kurzbefehle einrichten (Health, Trink-Erinnerung)</span><span class="chev">${I.chev}</span></a></div></section>
      ${kiEinstellungen()}
      ${person() ? trashSection() : ''}
      <section class="group"><div class="grouphead"><span class="grouptitle">Sicherung</span></div>
        <div class="card"><div class="para">Dropbox hebt frühere Versionen von <b>naehrwerte.json</b> auf. Zusätzlich als Datei sichern:</div>
          <div class="btnrow"><button class="secondary" data-act="backup">Verschlüsselt sichern</button><button class="secondary" data-act="restoreFile">Wiederherstellen</button></div>
          <input type="file" id="restoreInput" accept=".json,application/json" hidden>
          <div class="para">Sicherung umfasst beide Profile. Passwort getrennt aufbewahren. Alte JSON-Exporte sind ebenfalls lesbar.</div>
          <div class="btnrow"><button class="secondary" data-act="export">JSON exportieren (unverschlüsselt)</button></div></div></section>
      ${typeof katalogSettings === 'function' ? katalogSettings() : ''}
      <section class="group"><div class="grouphead"><span class="grouptitle">Quellen</span></div>
        <div class="card"><div class="para">Lebensmittel: <b>Bundeslebensmittelschlüssel (BLS) 4.0</b>, Max Rubner-Institut, Lizenz CC BY 4.0 (DOI 10.25826/Data20251217-134202-0).<br>
          Markenprodukte: <b>Open Food Facts</b> (openfoodfacts.org), Datenbank unter Open Database License (ODbL). Aufbereitet im Lebensmittelbestand von GutEssen Data.<br>
          Strichcode-Erkennung: ZXing (Apache-Lizenz 2.0).</div></div></section>
      <p class="hint center">${APP_NAME} · Version ${APP_VERSION}</p>
    </main></div>`;
}

/* ---------- Zeichnen ---------- */
let lastRouteKey = '';
function entryView(r) {
  const e = dayEntries(r.d).find(x => x.id === r.id);
  if (!e) return vMissing(dayHref(r.d));
  const recipe=recipeDiaryView(r,e,false); if(recipe)return recipe;
  if (e.g == null) return vQuick(r.d, e.meal, e);
  return vAmount(r.d, e.meal, e.food, e);
}
/* Beim Neu-Zeichnen derselben Seite (z. B. nach dem Dropbox-Abgleich) dürfen angefangene Eingaben nie verloren gehen */
function fieldKey(el) { return el.id ? '#' + el.id : el.name ? (el.form && el.form.id ? el.form.id + '/' : '') + el.name + '|' + [...document.getElementsByName(el.name)].indexOf(el) : ''; }
function saveFields() {
  const out = [], act = document.activeElement;
  document.querySelectorAll('#app input, #app textarea, #app select').forEach(el => {
    if (el.type === 'file' || el.type === 'button' || el.type === 'submit') return;
    const k = fieldKey(el); if (!k) return;
    const changed = el.type === 'checkbox' || el.type === 'radio' ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? [...el.options].some(o => o.selected !== o.defaultSelected) : el.value !== el.defaultValue;
    if (changed || el === act || el.type === 'hidden') out.push({ k, v: el.value, c: el.checked, f: el === act, s: el === act && typeof el.selectionStart === 'number' ? [el.selectionStart, el.selectionEnd] : null });
  });
  return out;
}
function restoreFields(list) {
  const all = [...document.querySelectorAll('#app input, #app textarea, #app select')], by = new Map(all.map(el => [fieldKey(el), el]));
  list.forEach(x => { const el = by.get(x.k); if (!el) return;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = x.c; else el.value = x.v;
    if (x.f) { try { el.focus({ preventScroll: true }); if (x.s) el.setSelectionRange(x.s[0], x.s[1]); } catch (e) {} } });
  const ff = $('#foodform'); if (ff) { const u = ff.querySelector('[name="unit"]'); if (u) ff.querySelectorAll('[data-act="funit"]').forEach(b => b.classList.toggle('on', b.dataset.unit === u.value)); if (typeof foodKcalHint === 'function') foodKcalHint(); }
  const pf = $('#profform'); if (pf) { pf.querySelectorAll('[data-act="pset"]').forEach(b => { const h = pf.querySelector(`[name="${b.dataset.k}"]`); if (h) b.classList.toggle('on', h.value === b.dataset.v || (/^[\d.,]+$/.test(h.value) && /^[\d.,]+$/.test(b.dataset.v) && num(h.value) === num(b.dataset.v))); }); if (typeof profPreview === 'function') profPreview(); }
}
/* Schriftgröße je Person (auf diesem Gerät): vergrößert die ganze Ansicht, das Layout passt sich an */
const FONT_SIZES = [[1, 'Normal'], [1.15, 'Groß'], [1.3, 'Sehr groß']];
const fontZoom = () => num(lsGet('font.' + who(), 1)) || 1;
function applyFont() { const z = fontZoom(); document.body.style.zoom = z === 1 ? '' : String(z); }
function render() {
  if(!writer || startupError)return;
  applyFont();
  const r = route(), key = JSON.stringify(r);
  if (r.v === 'scan' && key === lastRouteKey && $('#scanvideo')) { renderStatus(); return; } // Kamera nicht unterbrechen
  const sy = key === lastRouteKey ? window.scrollY : 0;
  if (r.v !== 'scan') stopScan();
  const html = !connected() ? vLogin() : !person() ? vWho()
    : r.v === 'add' ? vAdd(r.d, r.ml) : r.v === 'amount' ? vAmount(r.d, r.ml, r.food) : r.v === 'entry' ? entryView(r) : r.v === 'dup' ? dupView(r) : r.v === 'group' ? vGroup(r.d, r.id)
    : r.v === 'quick' ? vQuick(r.d, r.ml) : r.v === 'scan' ? vScan(r.d, r.ml) : r.v === 'katalog' && typeof vKatalog === 'function' ? vKatalog(r) : r.v === 'foods' ? vFoods() : r.v === 'batchImport' ? vBatchImport() : r.v === 'food' ? vFood(r.id, r.d, r.ml, r.ean)
    : r.v === 'combo' ? vCombo(r) : r.v === 'combos' ? vCombos() : r.v === 'rezepte' ? vRezepte(r.d, r.ml) : r.v === 'rezept' ? vRezept(r.d, r.ml, r.id)
    : r.v === 'estimate' ? vEstimate(r.d, r.ml) : r.v === 'foto' ? vFoto(r.d, r.ml) : r.v === 'report' ? vReport(r.mon) : r.v === 'protocol' ? vProtocol(r.von, r.bis) : r.v === 'shortcuts' ? vShortcuts() : r.v === 'zutat' ? vZutat(r.d, r.ml)
    : r.v === 'history' ? vHistory(r.d) : r.v === 'analyse' ? vAnalyse(r.d) : r.v === 'edit' ? vEdit() : r.v === 'settings' ? vSettings() : vDay(r.d);
  const keep = key === lastRouteKey ? saveFields() : null, osw = key === lastRouteKey && document.querySelector('.swipe.open'), openSw = osw ? osw.dataset.id : '';
  // V71: Dateifeld behalten. Sonst ginge die Auswahl verloren, wenn währenddessen abgeglichen und neu gezeichnet wird.
  const picker = key === lastRouteKey && $('#batchFile');
  $('#app').innerHTML = html;
  if (picker && $('#batchFile')) { picker.disabled = $('#batchFile').disabled; $('#batchFile').replaceWith(picker); }
  renderStatus(); initWheels();
  document.querySelectorAll('#app input:not([autocomplete]), #app textarea:not([autocomplete]), #app form:not([autocomplete])').forEach(el => el.setAttribute('autocomplete', 'off'));
  if (keep) { restoreFields(keep); if (['rezept','entry','dup'].includes(r.v) && $('#rzPortions')) rzPortRefresh(); }
  if (openSw) { const el = document.querySelector(`.swipe[data-id="${CSS.escape(openSw)}"]`); if (el) { const a = el.lastElementChild; a.style.transition = 'none'; el.classList.add('open'); a.style.transform = `translateX(-${swW(el)}px)`; requestAnimationFrame(() => { a.style.transition = ''; }); } }
  window.scrollTo(0, sy);
  if (r.v === 'scan' && connected() && person() && key !== lastRouteKey && !scanBusy) startScan();
  lastRouteKey = key;
}


/* =====================================================================
   Teil 2: eigene Mahlzeiten, Rezepte, Gericht-Schätzer, Foto-Schätzung,
   Wischen, Monatsbericht, Kurzbefehle
   ===================================================================== */

/* ---------- Eigene Mahlzeiten ---------- */
// doc.combos.alle[id] = (gemeinsam für alle) { id, name, items: [{ food, name, g, u, q, unit, n }], src, used, last, byMeal }
const combosOf = () => Object.values((view.combos || {}).alle || {});
const comboVals = (c, fac = 1) => sumVals(c.items.map(it => ({ ...it, g: it.g * fac })));
function comboList(d, ml, q) {
  let list = combosOf();
  if (q) { const toks = norm(q).split(' ').filter(Boolean); list = list.filter(c => matchesSearch(c.name, toks)); }
  const cs = myComboStats(), sc = c => { const x = cs[c.id] || {}; return ((x.byMeal || {})[ml] || 0) * 3 + (x.used || 0); }; // Reihenfolge nach eigener Nutzung der aktiven Person
  list.sort((a, b) => sc(b) - sc(a) || a.name.localeCompare(b.name, 'de'));
  if (!list.length && q) return '';
  const neu = q ? '' : `<a class="row newcombo" href="#/mahlzeit/${d}/${ml}/leer"><span class="label">${I.plus} Neue Mahlzeit zusammenstellen</span><span class="chev">${I.chev}</span></a>`;
  return `<section class="group"><div class="grouphead"><span class="grouptitle">Unsere Mahlzeiten</span></div><div class="card">${list.map(c => `<div class="row food"><a class="listtext" href="#/mahlzeit/${d}/${ml}/${encodeURIComponent(c.id)}"><span class="fname">${I.bowl} ${esc(c.name)}</span><span class="liststat">${c.items.length} ${c.items.length === 1 ? 'Zutat' : 'Zutaten'} · ${fmtK(comboVals(c).kcal)} kcal</span></a>
    <button class="qadd" data-act="comboAdd" data-id="${esc(c.id)}" aria-label="${esc(c.name)} eintragen">${I.plus}</button></div>`).join('')}${neu}</div></section>`;
}
let combo = null; // Entwurf auf der Mahlzeit-Seite
function comboDraft(r) {
  const key = r.d + '/' + r.ml + '/' + r.id;
  if (combo && combo.key === key) return combo;
  if (r.id === 'neu') {
    const all=dayEntries(r.d).filter(e=>mealId(e.meal)===mealId(r.ml));
    const es=all.filter(e=>e.g!=null);
    if(es.length<all.length)toast('Schätzungen ohne Gewicht wurden nicht in die Vorlage übernommen.');
    combo = { key, id: 'c-' + uid(), isNew: true, fromDay: true, name: '', fac: 1, items: es.map(e => ({ food: e.food, name: e.name, g: e.g, u: e.u || 'g', q: e.q || 1, unit: e.unit || 'g', n: e.n.slice() })) };
    return combo;
  }
  if (r.id === 'leer') { combo = { key, id: 'c-' + uid(), isNew: true, name: '', fac: 1, items: [] }; return combo; }
  const c = ((view.combos || {}).alle || {})[r.id];
  if (!c) return null;
  combo = { key, ...clone(c), fac: 1, isNew: false };
  return combo;
}
const comboTotalG = c => c.items.reduce((a, it) => a + (num(it.g) || 0), 0);
function comboItemRow(c, it, i) {
  const v = entryVals({ ...it, g: it.g * c.fac });
  return `<div class="row citem"><span class="listtext"><span class="fname">${esc(it.name)}</span><span class="liststat" id="ck${i}">${nutrientText(v,'kcal',fmtK)} kcal</span></span>
    <input class="cg" data-i="${i}" inputmode="decimal" value="${esc(editNumber(it.g * c.fac))}" aria-label="Menge ${esc(it.name)}"><small>${esc(it.unit || 'g')}</small>
    <button class="iconbtn small" data-act="comboDelItem" data-i="${i}" aria-label="${esc(it.name)} entfernen">${I.x}</button></div>`;
}
function vCombo(r) {
  const c = comboDraft(r); if (!c) return vMissing('#/neu/' + r.d + '/' + r.ml);
  const v = comboVals(c, c.fac), canEnter = !c.fromDay; c.href = location.hash;
  return `<div class="screen">${miniBar(r.d)}
    <header class="top">${topBar(c.fromDay ? dayHref(r.d) : '#/neu/' + r.d + '/' + r.ml)}<div class="titlerow"><h1>${c.isNew ? 'Neue Mahlzeit' : 'Mahlzeit'}</h1>${canEnter ? mealSelect(amtMeal || r.ml, 'amtMeal') : ''}</div></header>
    <main class="content" id="combo">
      <div class="card"><div class="field"><label for="cn">Name</label><input id="cn" value="${esc(c.name)}" placeholder="z. B. Müsli mit Obst" autocomplete="off"></div></div>
      ${canEnter ? `<div class="seg4 facs" role="group" aria-label="Menge">${[[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2']].map(([f, l]) => `<button type="button" class="${c.fac === f ? 'on' : ''}" data-act="comboFac" data-f="${f}">${l}×<small>${f === 1 ? 'wie gespeichert' : f < 1 ? 'halb' : 'mehr'}</small></button>`).join('')}</div>` : ''}
      ${canEnter && c.items.length ? `<div class="card"><div class="field cgfield"><label for="cfg">Oder: so viel Gramm davon gegessen</label><div class="cgline"><input id="cfg" inputmode="decimal" value="${c.facG ? esc(fmtG(c.facG)) : ''}" placeholder="z. B. 80" autocomplete="off"><span>g von <b id="cfgtot">${fmtG(comboTotalG(c))}</b> g</span></div></div></div>` : ''}
      <section class="card">${c.items.map((it, i) => comboItemRow(c, it, i)).join('') || '<div class="empty">Noch keine Zutaten</div>'}</section>
      <a class="dashed" href="#/zutat/${r.d}/${r.ml}">${I.plus} Zutat hinzufügen</a>
      <section class="nutgrid card" id="cgrid">${nutGridInner(v)}</section>
      ${canEnter ? `<section class="card preview" id="cprev"><div class="ahead">Danach</div>${previewRowsVals(r.d, v)}</section>` : '<p class="hint">Die Zutaten bleiben im Tagebuch wie eingetragen. Gespeichert wird nur die Vorlage, die du künftig mit einem Tipp eintragen kannst.</p>'}
    </main>
    <div class="bottom">
      ${canEnter ? `<button class="primary" data-act="comboEnter" id="cbtn">Eintragen · ${nutrientText(v,'kcal',fmtK)} kcal</button>` : ''}
      <div class="btnrow" style="padding:0"><button class="${canEnter ? 'smallbtn' : 'primary'}" data-act="comboSave">${c.isNew ? 'Als Mahlzeit speichern' : 'Änderungen speichern'}</button>${!c.isNew ? (delAsk ? `<button class="smallbtn danger" data-act="comboDel">Wirklich löschen</button>` : `<button class="smallbtn" data-act="delAsk">Löschen</button>`) : ''}</div>
    </div></div>`;
}
/* Zutat für eine Mahlzeit wählen: aus bereits Eingetragenem oder per Suche */
let zutatQ = '';
function zutatListHtml(d, ml) {
  const q = zutatQ.trim();
  const mine = myFoods();
  const list = q ? [...searchMine(q), ...searchBls(q).slice(0, 25)] : mine.filter(f => f.last).sort((a, b) => String(b.last).localeCompare(String(a.last))).slice(0, 40);
  const row = f => { const a = lastAmount(f); return `<button class="row food estrow" data-act="comboPick" data-id="${esc(f.id)}"><span class="listtext"><span class="fname">${f.fav ? '<span class="star on">★</span> ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${esc(amtLabel(a, f.unit))} · ${fmtK(f.n[0]==null?null:f.n[0] * a.g / 100)} kcal</span></span><span class="chev">${I.plus}</span></button>`; };
  return list.length ? `<div class="card">${list.map(row).join('')}</div>` : `<div class="card"><div class="empty">${q ? 'Nichts gefunden' : 'Noch nichts eingetragen. Such oben nach einem Lebensmittel.'}</div></div>`;
}
function vZutat(d, ml) {
  if (!combo) return vMissing('#/neu/' + d + '/' + ml);
  if (!BLS) loadBls().then(() => { const el = $('#zlist'); if (el) el.innerHTML = zutatListHtml(d, ml); }).catch(() => {});
  return `<div class="screen"><header class="top">${topBar(combo.href || '#/neu/' + d + '/' + ml)}<h1>Zutat hinzufügen</h1>
      <form class="addform" data-act="search" role="search">${I.search}<input id="zq" type="search" placeholder="Suchen oder unten aus Zuletzt wählen" value="${esc(zutatQ)}" autocomplete="off"></form></header>
    <main class="content"><div class="grouphead"><span class="grouptitle">${zutatQ ? 'Treffer' : 'Zuletzt eingetragen'}</span></div><div id="zlist">${zutatListHtml(d, ml)}</div>
      <p class="hint">Die Menge kannst du danach auf der Mahlzeit-Seite ändern.</p></main></div>`;
}
function comboRefresh() {
  const c = combo; if (!c) return; const r = route(), v = comboVals(c, c.fac);
  c.items.forEach((it, i) => { const el = $('#ck' + i); if (el) el.textContent = fmtK(entryVals({ ...it, g: it.g * c.fac }).kcal) + ' kcal'; });
  const g = $('#cgrid'); if (g) g.innerHTML = nutGridInner(v);
  const p = $('#cprev'); if (p) p.innerHTML = '<div class="ahead">Danach</div>' + previewRowsVals(r.d, v);
  const b = $('#cbtn'); if (b) b.textContent = 'Eintragen · ' + nutrientText(v,'kcal',fmtK) + ' kcal';
}
function comboEntries(c, ml, fac, amt, q) {
  const grp = (c.id || 'c') + '~' + uid(), gq = amt || fmtQ(fac) + ' Portion' + (fac > 1 ? 'en' : '');
  return c.items.filter(it => it.g > 0).map(it => ({ id: uid(), meal: ml, food: it.food, name: it.name, g: it.g * fac, u: it.u && it.u !== 'g' ? it.u : 'g', q: it.u && it.u !== 'g' ? (it.q || 1) * fac : 1, unit: it.unit || 'g', n: it.n, grp, grpName: c.name || 'Mahlzeit', grpQ: q === null ? 1 : q === undefined ? fac : q, grpU: q === null ? 'x' : 'p', grpAmt: gq }));
}
function comboEnter(c, d, ml, fac = 1, amt, q) {
  const es = comboEntries(c, ml, fac, amt, q); if (!es.length) { toast('Keine Zutaten mit Menge'); return false; }
  commit({ t: 'addCombo', p: who(), day: d, meal: ml, id: c.id, es }, true);
  toast(`${c.name || 'Mahlzeit'}: ${nutrientText(sumVals(es),'kcal',fmtK)} kcal eingetragen`);
  return true;
}
function comboStore(c) {
  const name = ($('#cn') ? $('#cn').value : c.name).trim();
  if (!name) { toast('Bitte einen Namen eingeben'); return null; }
  c.name = name;
  const items = c.items.filter(it => it.g > 0).map(it => ({ ...it, g: it.g * c.fac, q: it.u && it.u !== 'g' ? (it.q || 1) * c.fac : 1 }));
  if (!items.length) { toast('Die Mahlzeit braucht mindestens eine Zutat'); return null; }
  const saved = { id: c.id, name, items, src: c.src || '' };
  commit({ t: 'combo', p: who(), combo: saved }, true);
  return saved;
}
function vCombos() {
  const d = dkey(), ml = mealNow(), list = comboList(d, ml);
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/bearbeiten')}<h1>Unsere Mahlzeiten</h1></header>
    <main class="content">${list || '<div class="card"><div class="empty">Noch keine eigenen Mahlzeiten. Trag die Zutaten einmal ganz normal ein, zum Beispiel ins Frühstück. Dann tippst du auf der Tagesseite bei der Mahlzeit auf „Als Mahlzeit speichern“.</div></div>'}
      <a class="dashed" href="#/mahlzeit/${d}/${ml}/leer">${I.plus} Neue Mahlzeit zusammenstellen</a>
      <a class="dashed" href="#/rezepte/${d}/${ml}">${I.book} Aus der Rezepte-App übernehmen</a></main>${foot()}</div>`;
}

/* ---------- Rezepte aus der Rezepte-App (nur lesen) ---------- */
let rezepte = null, rezLoading = null, rezErr = '', rezQ = '', rz = null, rzRead = null;
function loadRezepte() {
  if (!rezLoading) { const stamp=session; rezLoading = dbxDownload('/rezepte.json').then(r => {
    if(stamp!==session)throw Error('Sitzung beendet.');
    if (!r?.data?.recipes || typeof r.data.recipes !== 'object') throw Error('Rezeptdatei fehlt oder ist ungültig.');
    const all = Object.values(r.data.recipes);
    rezepte = all.filter(x => x && x.kind !== 'notiz' && Array.isArray(x.ingredients) && x.ingredients.some(t => !/:\s*$/.test(t))).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
  }).finally(() => { rezLoading = null; }); }
  return rezLoading;
}
// GutKochen legt ab V80 zu jedem Eintrag in recipe.varianten ein fertiges Rezept „<id>~<Variante>“ mit varVon ab.
// Stehen sie in der Datei, wird das Grundrezept nicht angeboten. Die Liste selbst bleibt vollständig, auch für alte Einträge.
function isVariantBase(x) {
  return Array.isArray(x?.varianten) && x.varianten.some(v => (rezepte || []).some(y => y.varVon === x.id && y.id === x.id + '~' + v?.id));
}
function startRecipeSearch() {
  rezErr = '';
  loadRezepte().catch(e => { rezErr = e.message || 'Rezepte konnten nicht geladen werden'; }).then(refreshResults);
}
function recipeMatches(tokens) {
  return (rezepte || []).filter(x => matchesSearch(x.name, tokens) && !isVariantBase(x));
}
function recipeSearchRow(x, d, ml) {
  return `<a class="row food" href="#/rezept/${d}/${ml}/${encodeURIComponent(x.id)}"><span class="listtext"><span class="fname">${esc(x.name)}</span><span class="liststat">${x.serves ? 'für ' + esc(x.serves) + ' · ' : ''}${x.ingredients.filter(t => !/:\s*$/.test(t)).length} Zutaten</span></span><span class="chev">${I.chev}</span></a>`;
}
function rezListHtml(d, ml) {
  const list = recipeMatches(norm(rezQ).split(' ').filter(Boolean));
  return rezErr ? `<div class="card"><div class="empty">Die Rezepte konnten nicht geladen werden: ${esc(rezErr)}</div></div>` : !rezepte ? '<div class="card"><div class="empty">Rezepte werden geladen …</div></div>'
      : list.length ? `<div class="card">${list.map(x => recipeSearchRow(x, d, ml)).join('')}</div>`
      : '<div class="card"><div class="empty">Kein Rezept gefunden</div></div>';
}
function vRezepte(d, ml) {
  if (!rezepte && !rezErr) loadRezepte().then(render).catch(e => { rezErr = e.message; render(); });
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/neu/' + d + '/' + ml)}<h1>GutKochen</h1>
      <form class="addform" data-act="search" role="search">${I.search}<input id="rq" type="search" placeholder="Rezept suchen" value="${esc(rezQ)}" autocomplete="off"></form></header>
    <main class="content"><div id="rzlist">${rezListHtml(d, ml)}</div>
      <p class="hint">Die Rezepte-App wird nur gelesen, dort ändert sich nichts.</p></main></div>`;
}
const UNIT_G = { g: 1, gr: 1, gramm: 1, kg: 1000, ml: 1, l: 1000, liter: 1000, cl: 10, dl: 100, el: 15, essloffel: 15, tl: 5, teeloffel: 5, prise: 0.5, prisen: 0.5, pr: 0.5, msp: 0.5, messerspitze: 0.5,
  tasse: 150, tassen: 150, becher: 200, glas: 200, dose: 400, dosen: 400, pck: 10, pckg: 10, packchen: 10, pack: 250, packung: 250, packungen: 250, bund: 50, zehe: 4, zehen: 4, scheibe: 30, scheiben: 30,
  stange: 60, stangen: 60, stuck: 0, stk: 0, handvoll: 30, schuss: 10, spritzer: 3, blatt: 0.5, blatter: 0.5, zweig: 1, zweige: 1, wurfel: 42, kopf: 1000, kopfe: 1000, schote: 5, schoten: 5 };
/* Einheiten, deren Gewicht vom Lebensmittel abhängt: [Einheit, Wort im Namen, Gramm] */
const UNIT_BY_NAME = [['stange', /lauch|porree/, 250], ['stange', /zimt|vanille/, 3], ['stange', /sellerie/, 40], ['schote', /vanille/, 3], ['schote', /chili|peperoni|pfefferschote/, 10], ['schote', /paprika/, 150],
  ['wurfel', /bruhe|bouillon/, 10], ['kopf', /knoblauch/, 50], ['kopf', /salat|eisberg|endivie|radicchio/, 300], ['dose', /tomatenmark/, 70]];
/* Stückgewichte, wenn im Rezept nur eine Anzahl steht (z. B. „3 Knoblauchzehen“) */
const PIECE_G = [[/zehe/, 4], [/pfefferkorn|pimentkorn|wacholder/, 0.05], [/nelke/, 0.1], [/lorbeer/, 0.2], [/blute/, 0.5], [/vanilleschote|vanille/, 3], [/zimtstange|zimt/, 3],
  [/(getrocknet|back|trocken|dorr)\w*\s*(pflaume|aprikose|feige)|(pflaume|aprikose|feige)\w*\s*getrocknet|backpflaume/, 8], [/dattel/, 15],
  [/gemusezwiebel/, 250], [/schalotte/, 25], [/fruhlingszwiebel|lauchzwiebel/, 20], [/zwiebel/, 80], [/lauch|porree/, 250], [/mettwurst/, 100], [/gansekeule|ganseschenkel|entenkeule|entenbrust/, 400], [/gans(?!e?schmalz|efett)/, 4000], [/ente\b/, 2000],
  [/rotkohl|blaukraut|weisskohl|weisskraut|wirsing/, 1000], [/brotchen|semmel/, 60], [/salatgurke|gurke/, 400], [/endivie|kopfsalat/, 400], [/sardelle/, 4], [/medaillon/, 60], [/beinscheibe/, 350], [/mozzarella/, 125], [/selleriestange|staudensellerie|stangensellerie|bleichsellerie/, 40], [/sellerie/, 500], [/hahnchenschenkel|hahnchenkeule/, 250], [/ei$|eier$/, 60], [/eigelb|eidotter/, 20], [/eiweiss|eiklar/, 35], [/chili|peperoni/, 10]];
function parseQty(s) {
  s = String(s).replace(',', '.').trim();
  const fr = { '½': 0.5, '¼': 0.25, '¾': 0.75 }; if (fr[s] != null) return fr[s];
  let m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (m) return +m[1] + +m[2] / +m[3];
  m = s.match(/^(\d+)\s*([½¼¾])$/); if (m) return +m[1] + fr[m[2]];
  m = s.match(/^(\d+)\/(\d+)$/); if (m) return +m[1] / +m[2];
  m = s.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/); if (m) return (+m[1] + +m[2]) / 2;
  return parseFloat(s) || null;
}
function parseIng(t) {
  let s = String(t), wt = 0;
  const pw = s.match(/\((?:[^)]*?\s)?(\d+(?:[.,]\d+)?)\s*(kg|g)\b[^)]*\)/i); if (pw) wt = num(pw[1]) * (pw[2].toLowerCase() === 'kg' ? 1000 : 1); // „1 Gans (ca. 4 kg)“
  s = s.replace(/,?\s*\(?\s*typ(?:e)?\.?\s*(\d{3,4})\s*\)?/i, ' Type $1') // Mehltype behalten: „Mehl (Typ 550)“
    .replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
  let qty = null, unit = null;
  const m = s.match(/^(?:ca\.?\s*|etwa\s+)?(\d+\s+\d+\/\d+|\d+\/\d+|\d+\s*[½¼¾]|\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?|[½¼¾])\s*(.*)$/i);
  if (m) { qty = parseQty(m[1]); s = m[2]; }
  const um = s.match(/^([A-Za-zÄÖÜäöüß.]+)\.?\s+(.+)$/);
  if (um) { const k = norm(um[1]).replace(/\./g, ''); if (k in UNIT_G) { unit = k; s = um[2]; } }
  const name = s.split(/,(?! type)(?!\d)| oder | zum | für /)[0].replace(/^(etwas|frische?[nrs]?|große?[nrs]?|kleine?[nrs]?|mittelgroße?[nrs]?|reife?[nrs]?|kalte?[nrs]?)\s+/i, '').trim();
  return { text: t, qty, unit, name, wt };
}
function unitG(p) {
  const k = norm(p.name);
  for (const [u, re, g] of UNIT_BY_NAME) if (p.unit === u || p.unit === u + 'n' || p.unit === u + 'e') { if (re.test(k)) return g; }
  return UNIT_G[p.unit] || 0;
}
function pieceG(name) { const k = norm(name); for (const [re, g] of PIECE_G) if (re.test(k)) return g; return 0; }
function ingGrams(p, f) {
  if (p.wt > 0 && !(p.unit && UNIT_G[p.unit])) return p.wt; // Gewicht in Klammern ist das Gesamtgewicht
  if (p.unit && unitG(p)) return (p.qty || 1) * unitG(p);
  if (p.qty) { const pg = pieceG(p.name); if (pg) return p.qty * pg; if (f) { const po = portionsOf(f)[0]; return p.qty * (po && po.g ? po.g : 100); } }
  return 0; // ohne Menge (Salz, Pfeffer …)
}
/* Grundzutaten: feste Zuordnung zu einfachen BLS-Einträgen (sonst landet „Butter“ beim Butterpilz) */
const BASICS = {
  'salz': 'Speisesalz/Siedesalz/Tafelsalz', 'speisesalz': 'Speisesalz/Siedesalz/Tafelsalz', 'meersalz': 'Speisesalz/Siedesalz/Tafelsalz', 'jodsalz': 'Speisesalz jodiert/Jodsalz',
  'zucker': 'Zucker weiß (Raffinadezucker/Weißzucker)', 'kristallzucker': 'Zucker weiß (Raffinadezucker/Weißzucker)', 'weisser zucker': 'Zucker weiß (Raffinadezucker/Weißzucker)', 'brauner zucker': 'Zucker braun (Kandisfarin/Rohzucker)', 'rohrzucker': 'Zucker braun (Kandisfarin/Rohzucker)',
  'gelierzucker': 'Zucker weiß (Raffinadezucker/Weißzucker)', 'gelierzucker 2 1': 'Zucker weiß (Raffinadezucker/Weißzucker)', 'gelierzucker 1 1': 'Zucker weiß (Raffinadezucker/Weißzucker)',
  'mehl': 'Weizen Mehl, Type 405', 'weizenmehl': 'Weizen Mehl, Type 405', 'vollkornmehl': 'Weizen Vollkornmehl', 'weizenvollkornmehl': 'Weizen Vollkornmehl', 'vollkorn weizenmehl': 'Weizen Vollkornmehl', 'emmer vollkornmehl': 'Emmer Vollkornmehl', 'emmervollkornmehl': 'Emmer Vollkornmehl', 'emmermehl': 'Emmer Vollkornmehl',
  'dinkelmehl': 'Dinkel Mehl, Type 630', 'dinkelvollkornmehl': 'Dinkel Vollkornmehl', 'roggenmehl': 'Roggen Mehl, Type 1150', 'roggenvollkornmehl': 'Roggen Vollkornmehl', 'gerstenmehl': 'Gerste Mehl',
  'hartweizenmehl': 'Hartweizen Grieß', 'hartweizengriess': 'Hartweizen Grieß', 'griess': 'Weichweizen Grieß', 'weichweizengriess': 'Weichweizen Grieß', 'spatzlemehl': 'Weizen Mehl, Type 405', 'dinnetemehl': 'Weizen Mehl, Type 550', 'dinnete mehl': 'Weizen Mehl, Type 550',
  'ei': 'Hühnerei roh', 'eier': 'Hühnerei roh', 'eigelb': 'Hühnerei Eigelb, roh', 'eidotter': 'Hühnerei Eigelb, roh', 'eiweiss': 'Hühnerei Eiklar, roh', 'eiklar': 'Hühnerei Eiklar, roh',
  'milch': 'Vollmilch frisch, 3,5 % Fett, pasteurisiert', 'vollmilch': 'Vollmilch frisch, 3,5 % Fett, pasteurisiert', 'milch 1 5': 'Milch fettarm, frisch, 1,5 % Fett, pasteurisiert', 'fettarme milch': 'Milch fettarm, frisch, 1,5 % Fett, pasteurisiert', 'milch 3 5': 'Vollmilch frisch, 3,5 % Fett, pasteurisiert', 'buttermilch': 'Buttermilch',
  'butter': 'Butter mild gesäuert', 'weiche butter': 'Butter mild gesäuert', 'kalte butter': 'Butter mild gesäuert',
  'hefe': 'Backhefe frisch (Frischbackhefe)', 'frische hefe': 'Backhefe frisch (Frischbackhefe)', 'frischhefe': 'Backhefe frisch (Frischbackhefe)', 'trockenhefe': 'Backhefe getrocknet (Trockenbackhefe)',
  'zwiebel': 'Speisezwiebel roh', 'zwiebeln': 'Speisezwiebel roh', 'gemusezwiebel': 'Speisezwiebel roh', 'rote zwiebel': 'Speisezwiebel roh', 'schalotte': 'Schalotte roh', 'schalotten': 'Schalotte roh', 'fruhlingszwiebel': 'Frühlingszwiebel/Lauchzwiebel, roh', 'lauchzwiebel': 'Frühlingszwiebel/Lauchzwiebel, roh',
  'sahne': 'Schlagsahne mind. 30 % Fett', 'schlagsahne': 'Schlagsahne mind. 30 % Fett', 'saure sahne': 'Sauerrahm/Saure Sahne, mind. 10 % Fett', 'schmand': 'Sauerrahm/Schmand, mind. 20 % Fett', 'creme fraiche': 'Sauerrahm/Creme fraiche, 30 % Fett',
  'quark': 'Speisequark Magerstufe, Magerquark < 10 % Fett i. Tr.', 'magerquark': 'Speisequark Magerstufe, Magerquark < 10 % Fett i. Tr.', 'speisequark 20': 'Speisequark Halbfettstufe, 20 % Fett i. Tr.', 'quark 20': 'Speisequark Halbfettstufe, 20 % Fett i. Tr.', 'speisequark 20 fett': 'Speisequark Halbfettstufe, 20 % Fett i. Tr.',
  'kartoffel': 'Kartoffel geschält, roh', 'kartoffeln': 'Kartoffel geschält, roh',
  'hackfleisch': 'Rind Hackfleisch, roh', 'hackfleisch gemischt': 'Schwein Hackfleisch, roh', 'gemischtes hackfleisch': 'Schwein Hackfleisch, roh', 'rinderhack': 'Rind Hackfleisch, roh', 'rinderhackfleisch': 'Rind Hackfleisch, roh', 'schweinehack': 'Schwein Hackfleisch, roh', 'schweinehackfleisch': 'Schwein Hackfleisch, roh',
  'gehacktes rindfleisch': 'Rind Hackfleisch, roh', 'gehacktes schweinefleisch': 'Schwein Hackfleisch, roh', 'gehacktes': 'Schwein Hackfleisch, roh', 'lammhack': 'Lamm Muskelfleisch, roh', 'lammhackfleisch': 'Lamm Muskelfleisch, roh',
  'paniermehl': 'Paniermehl/Semmelbrösel/Semmelmehl', 'semmelbrosel': 'Paniermehl/Semmelbrösel/Semmelmehl', 'backpulver': 'Backpulver', 'speisestarke': 'Mais Stärke', 'starke': 'Mais Stärke', 'maisstarke': 'Mais Stärke',
  'knoblauch': 'Knoblauch roh', 'knoblauchzehe': 'Knoblauch roh', 'knoblauchzehen': 'Knoblauch roh', 'tomate': 'Tomate roh', 'tomaten': 'Tomate roh', 'tomatenmark': 'Tomatenmark', 'passierte tomaten': 'Tomaten passiert/Tomatenpüree', 'geschalte tomaten': 'Tomate geschält, Konserve',
  'karotte': 'Karotte/Möhre, roh', 'karotten': 'Karotte/Möhre, roh', 'mohre': 'Karotte/Möhre, roh', 'mohren': 'Karotte/Möhre, roh', 'paprika': 'Gemüsepaprika rot, roh', 'paprikaschote': 'Gemüsepaprika rot, roh',
  'ol': 'Rapsöl/Rüböl', 'speiseol': 'Rapsöl/Rüböl', 'rapsol': 'Rapsöl/Rüböl', 'pflanzenol': 'Rapsöl/Rüböl', 'sonnenblumenol': 'Sonnenblumenöl', 'olivenol': 'Olivenöl', 'sesamol': 'Sesamöl', 'margarine': 'Pflanzenmargarine Vollfett, angereichert mit Vitaminen',
  'schmalz': 'Schweinefett/Schweineschmalz', 'schweineschmalz': 'Schweinefett/Schweineschmalz', 'ganseschmalz': 'Gänsefett/Gänseschmalz', 'gansefett': 'Gänsefett/Gänseschmalz',
  'mandeln': 'Mandel süß', 'gemahlene mandeln': 'Mandel süß', 'haselnusse': 'Haselnuss', 'gemahlene haselnusse': 'Haselnuss gemahlen', 'walnusse': 'Walnuss', 'walnusskerne': 'Walnuss', 'walnussmehl': 'Walnuss gemahlen', 'gemahlene walnusse': 'Walnuss gemahlen',
  'rosinen': 'Rosine/Sultanine (Weinbeere getrocknet)', 'sultaninen': 'Rosine/Sultanine (Weinbeere getrocknet)', 'zitrone': 'Zitrone roh', 'zitronensaft': 'Zitronensaft',
  'apfel': 'Apfel roh', 'apfel roh': 'Apfel roh', 'reis': 'Reis poliert, roh', 'nudeln': 'Teigwaren eifrei, roh', 'spaghetti': 'Teigwaren eifrei, roh', 'penne': 'Teigwaren eifrei, roh', 'fusilli': 'Teigwaren eifrei, roh', 'makkaroni': 'Teigwaren eifrei, roh', 'farfalle': 'Teigwaren eifrei, roh', 'bandnudeln': 'Eierteigwaren roh', 'tagliatelle': 'Eierteigwaren roh', 'eiernudeln': 'Eierteigwaren roh', 'lasagneplatten': 'Eierteigwaren roh', 'gnocchi': 'Gnocchi roh',
  'brokkoli': 'Broccoli roh', 'broccoli': 'Broccoli roh', 'rindergulasch': 'Rind Gulasch (Bug) roh', 'gulasch': 'Rind Gulasch (Bug) roh', 'schweinegulasch': 'Schwein Gulasch (Restbug) roh', 'schweineschnitzel': 'Schwein Schnitzel (Oberschale) roh', 'schnitzel': 'Schwein Schnitzel (Oberschale) roh', 'kalbsschnitzel': 'Kalb Schnitzel (Keule) roh',
  'rum': 'Rum 37,5/40 % vol', 'huttenkase': 'Körniger Frischkäse mind. 20 % Fett i. Tr.', 'korniger frischkase': 'Körniger Frischkäse mind. 20 % Fett i. Tr.', 'hanfsamen': 'Hanfsamen geschält', 'hanfsamen geschalt': 'Hanfsamen geschält', 'chiasamen': 'Chia-Samen', 'chia samen': 'Chia-Samen', 'mandelblattchen': 'Mandel süß', 'mandelstifte': 'Mandel süß', 'gehobelte mandeln': 'Mandel süß', 'ketchup': 'Tomatenketchup', 'tomatenketchup': 'Tomatenketchup',
  'hahnchenschenkel': 'Hähnchen Oberschenkel, mit Haut, roh', 'hahnchenkeulen': 'Hähnchen Oberschenkel, mit Haut, roh', 'hahnchenkeule': 'Hähnchen Oberschenkel, mit Haut, roh', 'ziegenkase': 'Weichkäse aus Ziegenmilch, mind. 45 % Fett i. Tr.', 'ziegenfrischkase': 'Frischkäse aus Ziegenmilch, Natur, mind. 45 % Fett i. Tr.',
  'pfeffer': 'Pfeffer schwarz, getrocknet', 'kakao': 'Kakaopulver schwach entölt', 'kakaopulver': 'Kakaopulver schwach entölt', 'zartbitterschokolade': 'Zartbitter-/Halbbitterschokolade', 'schokolade': 'Schokolade',
  'kuverture': 'Zartbitter-/Halbbitter-Kuvertüre', 'zartbitterkuverture': 'Zartbitter-/Halbbitter-Kuvertüre', 'zartbitter kuverture': 'Zartbitter-/Halbbitter-Kuvertüre', 'vollmilchkuverture': 'Vollmilchschokolade', 'vollmilch kuverture': 'Vollmilchschokolade',
  'joghurt': 'Joghurt mild, mind. 3,5 % Fett', 'naturjoghurt': 'Joghurt mild, mind. 3,5 % Fett', 'naturjoghurt fettarm': 'Joghurt fettarm, mind. 1,5 % bis max. 1,8 % Fett', 'fettarmer joghurt': 'Joghurt fettarm, mind. 1,5 % bis max. 1,8 % Fett', 'joghurt fettarm': 'Joghurt fettarm, mind. 1,5 % bis max. 1,8 % Fett',
  'banane': 'Banane roh', 'bananen': 'Banane roh', 'erdbeeren': 'Erdbeere roh', 'spinat': 'Spinat roh', 'champignons': 'Champignon roh', 'zucchini': 'Zucchini roh',
  'lachs': 'Lachs roh', 'lachsfilet': 'Lachs roh', 'hahnchenbrust': 'Hähnchen Brustfilet, roh', 'hahnchenbrustfilet': 'Hähnchen Brustfilet, roh', 'huhnerklein': 'Hähnchen ganz, entbeint, mit Haut, roh', 'suppenhuhn': 'Hähnchen ganz, entbeint, mit Haut, roh',
  'honig': 'Honig', 'haferflocken': 'Hafer Flocken', 'zarte haferflocken': 'Hafer Flocken', 'kernige haferflocken': 'Hafer Flocken', 'marmelade': 'Konfitüre extra', 'konfiture': 'Konfitüre extra',
  'parmesan': 'Parmesan mind. 30 % Fett i. Tr.', 'mohn': 'Mohn', 'vanillezucker': 'Vanillezucker', 'vanillinzucker': 'Vanillinzucker', 'puderzucker': 'Puderzucker', 'gurke': 'Gurke roh', 'salatgurke': 'Gurke roh',
  'senf': 'Senf mittelscharf', 'petersilie': 'Petersilienblatt roh', 'schnittlauch': 'Schnittlauch roh', 'basilikum': 'Basilikum roh', 'kokosraspeln': 'Kokos Fruchtfleisch, geraspelt, getrocknet', 'kokosmilch': 'Kokosmilch/Kokosnussmilch',
  'gemusebruhe': 'Gemüsebrühe', 'bruhe': 'Gemüsebrühe', 'fleischbruhe': 'Fleischbrühe (Rind)', 'rinderbruhe': 'Fleischbrühe (Rind)', 'huhnerbruhe': 'Hühnerbrühe', 'bouillon': 'Gemüsebrühe',
  'wasser': 'Trinkwasser', 'lauwarmes wasser': 'Trinkwasser', 'warmes wasser': 'Trinkwasser', 'kaltes wasser': 'Trinkwasser', 'mineralwasser': 'Natürliches Mineralwasser mit Kohlensäure',
  'essig': 'Branntweinessig', 'branntweinessig': 'Branntweinessig', 'weinessig': 'Weinessig', 'rotweinessig': 'Weinessig', 'weissweinessig': 'Weinessig', 'krauteressig': 'Kräuteressig', 'apfelessig': 'Apfelessig',
  'balsamico': 'Balsamicoessig', 'balsamicoessig': 'Balsamicoessig', 'aceto balsamico': 'Balsamicoessig', 'weisser balsamico': 'Balsamicoessig', 'heller balsamico': 'Balsamicoessig',
  'weisswein': 'Weißwein trocken', 'trockener weisswein': 'Weißwein trocken', 'rotwein': 'Rotwein trocken', 'trockener rotwein': 'Rotwein trocken', 'kaffee': 'Kaffee (Getränk)', 'espresso': 'Kaffee (Getränk)', 'kaffee espresso': 'Kaffee (Getränk)',
  'ingwer': 'Ingwer/Ingwerwurzel, roh', 'rotkohl': 'Rotkohl roh', 'blaukraut': 'Rotkohl roh', 'rotkraut': 'Rotkohl roh', 'weisskohl': 'Weißkohl roh', 'weisskraut': 'Weißkohl roh',
  'sellerie': 'Knollensellerie roh', 'knollensellerie': 'Knollensellerie roh', 'staudensellerie': 'Bleichsellerie roh', 'selleriestange': 'Bleichsellerie roh', 'selleriestangen': 'Bleichsellerie roh', 'stangensellerie': 'Bleichsellerie roh', 'bleichsellerie': 'Bleichsellerie roh',
  'lauch': 'Porree/Lauch, roh', 'porree': 'Porree/Lauch, roh', 'peperoni': 'Pfefferschote rot, roh', 'peperoni schote': 'Pfefferschote rot, roh', 'chili': 'Pfefferschote rot, roh', 'chilischote': 'Pfefferschote rot, roh', 'chili schote': 'Pfefferschote rot, roh', 'pfefferschote': 'Pfefferschote rot, roh',
  'rucola': 'Rucola roh', 'ruccola': 'Rucola roh', 'rauke': 'Rucola roh', 'endivie': 'Endivie/Escariol, roh', 'endiviensalat': 'Endivie/Escariol, roh', 'kopfsalat': 'Kopfsalat roh',
  'brotchen': 'Weizenbrötchen', 'semmel': 'Weizenbrötchen', 'sardellen': 'Sardelle roh', 'sardellenfilets': 'Sardelle roh', 'sardellenfilet': 'Sardelle roh',
  'sauerkirschen': 'Sauerkirsche gezuckert, Konserve, abgetropft', 'backpflaumen': 'Pflaume getrocknet', 'getrocknete pflaumen': 'Pflaume getrocknet', 'trockenpflaumen': 'Pflaume getrocknet', 'getrocknete aprikosen': 'Aprikose getrocknet', 'aprikosen getrocknet': 'Aprikose getrocknet', 'getrocknete feigen': 'Feige getrocknet',
  'weizenkorner': 'Weizen ganzes Korn, roh', 'roggenkorner': 'Roggen ganzes Korn, roh', 'dinkelkorner': 'Dinkel ganzes Korn, roh', 'kichererbsen': 'Kichererbse reif, gekocht', 'trockenerbsen': 'Erbse reif', 'getrocknete erbsen': 'Erbse reif', 'linsen': 'Linse reif',
  'maronen': 'Edelkastanie/Marone, gekocht', 'esskastanien': 'Edelkastanie/Marone, gekocht', 'johannisbeeren': 'Johannisbeere rot, roh', 'datteln': 'Dattel getrocknet', 'medjool datteln': 'Dattel getrocknet',
  'tafelspitz': 'Rind Hüfte, roh', 'rinderhufte': 'Rind Hüfte, roh', 'rindfleisch': 'Rind Hüfte, roh', 'roastbeef': 'Rind Roastbeef (Rücken) roh', 'beinscheibe': 'Rind Keule, roh', 'beinscheiben': 'Rind Keule, roh', 'rinderbeinscheibe': 'Rind Keule, roh', 'suppenfleisch': 'Rind Keule, roh',
  'rehkeule': 'Reh Keule, roh', 'rehrucken': 'Reh Rücken, roh', 'lammkeule': 'Lamm Muskelfleisch, roh', 'lammfleisch': 'Lamm Muskelfleisch, roh',
  'schweinelende': 'Schwein Filet/Lende, roh', 'schweinefilet': 'Schwein Filet/Lende, roh', 'schweinemedaillons': 'Schwein Filetmedaillon, roh',
  'schinkenwurfel': 'Schwein Kochschinken, Kochpökelware', 'kochschinken': 'Schwein Kochschinken, Kochpökelware', 'speck': 'Schwein Speck, ohne Schwartenzug (S VII) roh', 'speckwurfel': 'Schwein Speck, ohne Schwartenzug (S VII) roh', 'pancetta': 'Schwein Speck, ohne Schwartenzug (S VII) roh', 'bauchspeck': 'Schwein Speck, ohne Schwartenzug (S VII) roh',
  'ente': 'Ente Fleisch, mit Haut, roh', 'gans': 'Gans Fleisch, mit Haut, roh', 'ganse': 'Gans Fleisch, mit Haut, roh', 'gansekeulen': 'Gans Schenkel, mit Haut, roh', 'gansekeule': 'Gans Schenkel, mit Haut, roh', 'mettwurst': 'Mettwurst luftgetrocknet', 'mettwurste': 'Mettwurst luftgetrocknet',
  'schafskase': 'Feta mind. 45 % Fett i. Tr.', 'feta': 'Feta mind. 45 % Fett i. Tr.', 'hirtenkase': 'Feta mind. 45 % Fett i. Tr.', 'doppelrahmfrischkase': 'Frischkäsezubereitung Natur, mind. 60 % Fett i. Tr.', 'frischkase': 'Frischkäsezubereitung Natur, mind. 60 % Fett i. Tr.',
  'mozzarella': 'Mozzarella mind. 45 % Fett i. Tr.', 'buffelmozzarella': 'Mozzarella mind. 45 % Fett i. Tr.', 'geriebener kase': 'Emmentaler mind. 45 % Fett i. Tr.', 'reibekase': 'Emmentaler mind. 45 % Fett i. Tr.', 'emmentaler': 'Emmentaler mind. 45 % Fett i. Tr.', 'gouda': 'Gouda 48 % Fett i. Tr.', 'mascarpone': 'Mascarpone mind. 80 % Fett i. Tr.'
};
/* Gewürze, Kräuter, Triebmittel: nicht zählen (fast 0 kcal) – nie mit Gerichten wie „Zimtschnecken“ verknüpfen */
const NOCOUNT = /(^|[^a-z])(zimt|vanille(?!zucker|pudding|eis|sauce|sosse)|vanilleschote|koriander|kreuzkummel|kummel|anis|sternanis|fenchelsamen|fenchel samen|thymian|rosmarin|dill|minze|pfefferminze|(?<!\w)krauter(?!essig|quark|butter|frischkase)|krauter der provence|oregano|majoran|muskat\w*|nelke\w*|lorbeer\w*|wacholder\w*|piment\w*|kardamom|paprikapulver|paprika edelsuss|paprika rosenscharf|edelsusspaprika|curry\w*|kurkuma|salbei|estragon|bohnenkraut|liebstockel|zitronenmelisse|chiliflocken|cayenne\w*|pfefferkorn\w*|schwarzer pfeffer|natron|hirschhornsalz|pottasche|anstellgut|sauerteig|roggensauerteig|zwiebelsuppe|krauterbutter? ?mischung|gewurz\w*|safran|zitronenschale|orangenschale|abrieb)($|[^a-z])/;
function noCount(name) { const k = norm(name).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); return NOCOUNT.test(k) && !BASICS[k]; }
/* Mehl nach Type: „Mehl Type 550“, „Weizenmehl 550“, „Roggenmehl Type 1150“ */
function flourFood(k) {
  if (!/mehl/.test(k)) return null;
  const n = (k.match(/\b(405|550|630|812|815|997|1050|1150|1370|1600|1740)\b/) || [])[1];
  if (/vollkorn/.test(k)) return /roggen/.test(k) ? 'Roggen Vollkornmehl' : /dinkel/.test(k) ? 'Dinkel Vollkornmehl' : /emmer/.test(k) ? 'Emmer Vollkornmehl' : 'Weizen Vollkornmehl';
  if (!n) return null;
  const g = /roggen/.test(k) ? 'Roggen' : /dinkel/.test(k) ? 'Dinkel' : 'Weizen', nm = g + ' Mehl, Type ' + n;
  return basicIdx[nm] ? nm : null;
}
let basicIdx = null;
function basicFood(name, loose) {
  if (!BLS) return null;
  if (!basicIdx) { basicIdx = {}; BLS.forEach(b => { basicIdx[b.name] = b; }); }
  let k = norm(name).replace(/\(.*?\)/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const fl = flourFood(k); if (fl) return blsFood('bls-' + basicIdx[fl].code);
  const tries = [k, k.replace(/(n|en|e|s)$/, '')]; if (loose) tries.push(k.split(' ').slice(-1)[0], k.split(' ')[0]);
  for (const t of tries) { const nm = BASICS[t]; if (nm && basicIdx[nm]) return blsFood('bls-' + basicIdx[nm].code); }
  return null;
}
function ingBest(name) {
  const exact = basicFood(name); if (exact) return exact;
  if (noCount(name)) return null;
  const bf = basicFood(name, true); if (bf) return bf;
  const k0 = norm(name), first = k0.split(' ')[0].replace(/(en|n|e)$/, '');
  const seen = new Set(), list = [...searchBls(name, 150), ...(first.length >= 3 ? searchBls(first, 150) : [])].filter(f => !seen.has(f.id) && seen.add(f.id));
  if (!list.length) return null;
  // fertige Gerichte bei Rohzutaten stark abwerten
  const BAD = ['gekocht', 'gebraten', 'gedunstet', 'geschmort', 'gegrillt', 'eintopf', 'suppe', 'salat', 'bolognese', 'kuchen', 'torte', ' mit ', ' in ', ' und ', 'konserve', 'gebacken', 'frittiert', 'uberbacken', 'bratling', 'platzchen', 'sauce', 'sosse', 'pulver', 'mehl', 'sprossen', 'keimling',
    'paniert', 'puree', 'creme', 'krem', 'dip', 'schnecke', 'eis)', 'eiscreme', 'pizza', 'auflauf', 'gratin', 'ragout', 'marinade', 'gezuckert', 'kandiert', 'gesusst', 'teig)', 'radler', 'pudding', 'kompott', 'gefullt', 'zubereitung', 'nach art', 'tiefgefroren'];
  const w0 = k0.split(' ')[0], sc = f => { const k = norm(f.name); let x = 0; if (k.startsWith(first)) x += 4; if (k === k0 || k.startsWith(k0 + ' ')) x += 5; else if (k.split(' ')[0] === w0) x += 3; if (/\b(roh|reif|getrocknet|natur)\b/.test(k)) x += 3;
    if (!k.startsWith(k0)) BAD.forEach(w => { if (k.includes(w) && !k0.includes(w.trim())) x -= 6; }); return x - k.length / 40; };
  const best = list.sort((a, b) => sc(b) - sc(a))[0];
  return sc(best) < 0 ? null : best; // nichts Brauchbares: lieber nicht zählen als ein falsches Gericht
}
function ingCandidates(name, cur) {
  const ids = []; if (cur) ids.push(cur);
  const best = ingBest(name); if (best) ids.push(best.id);
  searchMine(name).slice(0, 3).forEach(f => ids.push(f.id));
  searchBls(name).slice(0, 6).forEach(f => ids.push(f.id));
  return [...new Set(ids)].map(id => foodAny(id)).filter(Boolean);
}
// Portwerte bleiben von der optionalen, editierbaren Zutatenrechnung getrennt.
function recipePortion(x, count) {
  const p = x?.nutrition?.port, basis = x?.nutritionBasis;
  if (!p || x.nutritionMethod === 'filtrate' || !Number.isFinite(count) || count <= 0) return null;
  if (basis && (x.serves !== basis.serves || JSON.stringify(x.ingredients) !== JSON.stringify(basis.ingredients))) return null;
  const keys = ['kcal','e','f','kh'];
  if (!keys.every(k => Number.isFinite(p[k]) && p[k] >= 0)) return null;
  const n = ['kcal','e','f','kh','z','b','s','w'].map(k => Number.isFinite(p[k]) && p[k] >= 0 ? p[k]*count : null);
  return n.every(v=>v===null || Number.isFinite(v) && v>=0) ? n : null;
}
// Direkt aus GutKochen: bei Portionswerten diese verwenden, sonst einen
// vorhandenen Satz je 100 g. Keine Portionsgewichte aus widersprüchlichen Werten ableiten.
function recipeFiltrateBases(x) {
  const basis=x?.nutritionBasis, t=x?.nutrition;
  if(x?.nutritionMethod!=='filtrate'||!t||!basis||!Array.isArray(x.ingredients)||!Array.isArray(basis.ingredients)||x.serves!==basis.serves||JSON.stringify(x.ingredients)!==JSON.stringify(basis.ingredients))return null;
  const valid=(v,max=Infinity)=>Number.isFinite(v)&&v>=0&&v<=max;
  const weight=Number.isFinite(t.gPort)&&t.gPort>0?t.gPort:null;
  const gs=['s','w'].map(k=>valid(t.g100?.[k],100)?t.g100[k]:null);
  const ps=['s','w'].map(k=>valid(t.port?.[k],weight||Infinity)?t.port[k]:null);
  if(weight)for(let i=0;i<2;i++){
    if(gs[i]===null&&ps[i]!==null)gs[i]=ps[i]/weight*100;
    ps[i]=gs[i]===null?null:gs[i]*weight/100;
  }
  const make=(kind,values,grams)=>values.some(v=>v!==null)?{kind,n:[null,null,null,null,null,null,...values],grams,partial:true}:null;
  return {port:make('port',ps,weight),gram:make('gram',gs,null)};
}
function recipeTransferBasis(x) {
  if(x?.nutritionMethod==='filtrate'){const f=recipeFiltrateBases(x);return f?.port||f?.gram||null;}
  const port = recipePortion(x,1);
  if(port) return {kind:'port', n:port, grams:Number.isFinite(x.nutrition.gPort)&&x.nutrition.gPort>0?x.nutrition.gPort:null};
  return recipeHundredBasis(x);
}
function recipeHundredBasis(x) {
  if(x?.nutritionMethod==='filtrate')return recipeFiltrateBases(x)?.gram||null;
  const g=x?.nutrition?.g100, basis=x?.nutritionBasis;
  if(!g || x.nutritionMethod==='filtrate' || basis && (x.serves!==basis.serves || JSON.stringify(x.ingredients)!==JSON.stringify(basis.ingredients))) return null;
  const keys=['kcal','e','f','kh','z','b','s','w'];
  if(!keys.slice(0,4).every(k=>Number.isFinite(g[k])&&g[k]>=0))return null;
  return {kind:'gram',n:keys.map(k=>Number.isFinite(g[k])&&g[k]>=0?g[k]:null),grams:null};
}
// Eine bekannte Portionsmasse verbindet die beiden Eingabefelder exakt.
function recipeGramBasis(x) {
  if(x?.nutritionMethod==='filtrate')return recipeFiltrateBases(x)?.gram||null;
  const b=recipeTransferBasis(x);
  return b?.kind==='port'&&b.grams?{...b,kind:'gram'}:recipeHundredBasis(x);
}
function recipeTransferValues(b, quantity) {
  if(!b||!Number.isFinite(quantity)||quantity<=0)return null;
  const factor=b.kind==='gram'?quantity/(b.grams||100):quantity;
  const n=b.n.map(x=>x===null?null:x*factor);
  return n.every(x=>x===null||Number.isFinite(x)&&x>=0)?n:null;
}
function recipeTransferGrid(b, quantity) {
  const n=recipeTransferValues(b,quantity);
  if(!n)return '<p class="hint">Bitte eine gültige Menge eingeben.</p>';
  const labels=['kcal','Eiweiß g','Fett g','KH g','Zucker g','Ballast. g','Salz g','Wasser g'];
  const order=[0,2,3,4,5,1,6,7];
  const cells=order.map(i=>'<div><b>'+(n[i]==null?'–':i===0?fmtK(n[i]):n[i]>0&&n[i]<0.1?'&lt; 0,1':fmtG(n[i]))+'</b><span>'+labels[i]+'</span></div>').join('');
  return '<section class="nutgrid card recipe-values">'+cells+'</section>'+(b.partial?'<p class="hint">Teilübernahme: nur Wasser und Salz, soweit in GutKochen für die Flüssigkeit angegeben. – = nicht übernommen.</p>':n.some(v=>v==null)?'<p class="hint">– = in GutKochen nicht vorhanden</p>':'');
}
function recipePortionView(x,d,ml,entry,dup) {
  const back=topBar(entry?dayHref(d):'#/rezepte/'+d+'/'+ml);
  const title='<header class="top">'+back+'<div class="titlerow"><h1 class="foodtitle">'+esc(x.name)+'</h1>'+(!dup?mealSelect(amtMeal||ml,'amtMeal'):'')+'</div><div class="sub">Rezept aus GutKochen</div>'+(dup?dupTarget(amtMeal||ml,entry,d):'')+'</header>';
  const screen=body=>'<div class="screen">'+miniBar(dup?amtDay:d)+title+'<main class="content">'+body+'</main></div>';
  const filtrate=x.nutritionMethod==='filtrate';
  if(rz.fromIngredients&&!filtrate)return '';
  const b=recipeTransferBasis(x);
  if(filtrate&&!b)return screen('<div class="card para">Abgesiebtes Gericht. Die Zutaten bleiben im Sieb teilweise zurück. Ohne verlässliche Werte für die Flüssigkeit ist kein Eintrag möglich.</div>');
  if(!b)return screen('<div class="card para">Es fehlen gültige Nährwerte je Portion oder je 100 g. Bei Bedarf kannst du sie aus den Zutaten berechnen.</div><button class="secondary" data-act="rzIngredients">Aus Zutaten berechnen</button>');
  const grams=b.kind==='gram', gb=recipeGramBasis(x), dual=!grams&&!!gb;
  const mode=grams||dual&&rz.directMode==='gram'?'gram':'port';
  const q=rz.directQuantity??(mode==='gram'?100:1), step=grams?10:0.25;
  const portQ=mode==='port'?editNumber(q):b.grams?editNumber(Number((q/b.grams).toFixed(3))):'';
  const gramQ=mode==='gram'?editNumber(Number(q.toFixed(1))):b.grams?editNumber(Number((q*b.grams).toFixed(1))):'';
  const gramField=dual?'<div class="qrow recipe-grams"><label for="rzGrams">oder gesamt</label><input id="rzGrams" type="text" inputmode="decimal" value="'+esc(gramQ)+'" aria-label="Gesamtgewicht in Gramm"><span>g</span></div>':!grams?'<p class="hint">Grammangabe erst mit Portionsgewicht oder Nährwerten je 100 g möglich.</p>':'';
  return screen('<section class="card"><div class="field"><label for="rzPortions">'+(grams?'Menge in Gramm':'Portionen')+'</label><div class="qrow recipe-count"><button type="button" class="step" data-act="rzPortStep" data-d="-'+step+'" aria-label="Weniger">−</button><input id="rzPortions" type="text" inputmode="decimal" value="'+esc(grams?gramQ:portQ)+'" aria-label="'+(grams?'Gramm':'Portionen')+'"><span id="rzPortWeight">'+(grams?'g':b.grams?'à '+fmtG(b.grams)+' g':'Portionen')+'</span><button type="button" class="step" data-act="rzPortStep" data-d="'+step+'" aria-label="Mehr">+</button></div>'+gramField+'</div></section>'+
    '<div id="rzPortGrid">'+recipeTransferGrid(mode==='gram'?gb:b,q)+'</div><button class="primary" data-act="rzPortEnter">'+(dup?'Duplikat speichern':entry?'Speichern':'Übernehmen')+'</button>'+
    (entry?(dup?'':delAsk?'<div class="btnrow"><button class="secondary danger" data-act="delYes" data-id="'+esc(entry.id)+'">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>':'<button class="smallbtn" data-act="delAsk">Löschen</button>'):filtrate?'':'<button class="secondary" data-act="rzIngredients">Zutaten anpassen</button>'));
}
function rzPortRead(source) {
  const b=recipeTransferBasis(rz?.recipe), p=$('#rzPortions'), g=$('#rzGrams');
  const mode=b?.kind==='gram'||(g&&((source||rz?.directMode)==='gram'))?'gram':'port';
  const input=mode==='gram'&&g?g:p, basis=mode==='gram'?recipeGramBasis(rz?.recipe):b;
  const raw=decimal(input?.value), same=mode==='gram'&&rz?.directMode==='gram'&&Number.isFinite(rz.directQuantity)&&raw===Number(rz.directQuantity.toFixed(1));
  const q=mode==='gram'&&Number.isFinite(raw)?same?rz.directQuantity:Number(raw.toFixed(1)):raw, n=recipeTransferValues(basis,q);
  return {mode,input,other:mode==='gram'?g?p:null:g,basis,q,n,b};
}
function rzPortRefresh(source) {
  const grid=$('#rzPortGrid');if(!grid||!rz)return;
  const {mode,input,other,basis,q,n,b}=rzPortRead(source);
  if(!input)return;
  rz.directMode=mode;
  input.setCustomValidity(n?'':'Bitte eine positive Menge eingeben');
  if(other) {
    other.setCustomValidity('');
    const v=n&&b?.grams?(mode==='gram'?q/b.grams:q*b.grams):null;
    other.value=v===null?'':editNumber(Number(v.toFixed(mode==='gram'?3:1)));
  }
  if(n)rz.directQuantity=q;
  grid.innerHTML=recipeTransferGrid(basis,q);
  const btn=$('[data-act="rzPortEnter"]');if(btn)btn.disabled=!n;
}
function recipeDiaryPatch(x,mode,count) {
  const b=recipeTransferBasis(x), gb=recipeGramBasis(x);
  const n=recipeTransferValues(mode==='gram'?gb:b?.kind==='port'?b:null,count);
  if(!n)return null;
  const keys=['kcal','e','f','kh','z','b','s','w'], asObj=v=>Object.fromEntries(keys.map((k,i)=>[k,v[i]]));
  const nutrition={};
  if(b?.kind==='port'){nutrition.port=asObj(b.n);if(b.grams)nutrition.gPort=b.grams;}
  if(gb&&!gb.grams)nutrition.g100=asObj(gb.n);
  const name=x.name+' · '+editNumber(count)+(mode==='gram'?' g':' Port.');
  const recipe={name:x.name,nutrition,mode,count};
  if(x.nutritionMethod==='filtrate')Object.assign(recipe,{nutritionMethod:'filtrate',serves:x.serves,ingredients:x.ingredients.slice(),nutritionBasis:{serves:x.nutritionBasis.serves,ingredients:x.nutritionBasis.ingredients.slice()}});
  return {name,n,est:false,recipe};
}
function recipeValuesEqual(a,b) {
  return Array.isArray(a)&&Array.isArray(b)&&a.length===8&&b.length===8&&a.every((v,i)=>v===null?b[i]===null:Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=1e-8*Math.max(1,Math.abs(v)));
}
function recipeDiarySource(e) {
  const x=e?.recipe;
  if(e?.g!=null||!x||typeof x.name!=='string'||!['gram','port'].includes(x.mode)||!Number.isFinite(x.count)||x.count<=0)return null;
  const p=recipeDiaryPatch(x,x.mode,x.count);
  return p&&p.name===e.name&&recipeValuesEqual(p.n,e.n)?x:null;
}
// V77/V78 hatten keine Quellenkennung. Nur eindeutiger Name, Mengenangabe und
// Übereinstimmung ALLER gespeicherten Werte erlauben die Wiedererkennung.
function legacyRecipeLabel(e) {
  if(!e?.est||e.g!=null||e.food||e.grp||e.recipe||typeof e.name!=='string')return null;
  const m=e.name.match(/^(.*) · (\d+(?:[.,]\d+)?) (g|Port\.)$/);
  const count=m?decimal(m[2]):null;
  return count>0?{name:m[1],mode:m[3]==='g'?'gram':'port',count}:null;
}
function legacyRecipeSource(e,list) {
  const l=legacyRecipeLabel(e);if(!l)return null;
  const matches=(list||[]).filter(x=>x.name===l.name).map(x=>recipeDiaryPatch(x,l.mode,l.count)).filter(p=>p&&recipeValuesEqual(p.n,e.n));
  return matches.length===1?matches[0].recipe:null;
}
function recipeDiaryView(r,e,dup) {
  let x=recipeDiarySource(e);
  const key='diary/'+(dup?'dup':'entry')+'/'+r.d+'/'+r.id;
  if(!x&&legacyRecipeLabel(e)){
    if(rzRead?.key!==key){
      const job=rzRead={key,state:'loading'},stamp=session;
      loadRezepte().then(()=>{if(rzRead!==job||session!==stamp)return;job.state='ready';job.source=legacyRecipeSource(e,rezepte);render();}).catch(()=>{if(rzRead!==job||session!==stamp)return;job.state='error';render();});
    }
    if(rzRead.state==='loading')return '<div class="screen"><header class="top">'+topBar(dayHref(r.d))+'<h1>'+esc(e.name)+'</h1></header><main class="content"><p class="hint">Rezeptzuordnung wird geprüft …</p></main></div>';
    // Bei einer gleichzeitigen Änderung nicht auf eine veraltete Zuordnung zurückgreifen.
    x=rzRead.source;const patch=x&&recipeDiaryPatch(x,x.mode,x.count);if(!patch||!recipeValuesEqual(patch.n,e.n)||!legacyRecipeLabel(e)||patch.name!==e.name)x=null;
  }
  if(!x)return '';
  if(rz?.key!==key)rz={key,name:x.name,recipe:x,directMode:x.mode,directQuantity:x.count,entryId:e.id,dup:!!dup};
  return recipePortionView(rz.recipe,r.d,e.meal,e,dup);
}
function rzSelect(d,ml,rid) {
  const key=d+'/'+ml+'/'+rid;
  if(rz&&rz.key===key)return rz;
  const x=(rezepte||[]).find(y=>y.id===rid);if(!x||isVariantBase(x))return null;
  return rz={key,rid,recipe:x,name:x.name,rows:null};
}
// Bei jedem Öffnen frisch lesen; die Suche darf eine zwischengespeicherte Liste zeigen.
function rzFresh(d,ml,rid) {
  const key=d+'/'+ml+'/'+rid;
  if(rzRead?.key===key)return rzRead;
  const job=rzRead={key,state:'loading'}, stamp=session;
  rz=null;
  loadRezepte().then(()=>{
    if(rzRead!==job||stamp!==session)return;
    rezErr='';job.state='ready';render();
  }).catch(()=>{
    if(rzRead!==job||stamp!==session)return;
    job.state='error';render();
  });
  return job;
}
function rzInit(d, ml, rid) {
  const R=rzSelect(d,ml,rid); if(!R||R.rows)return R;
  const x=R.recipe, map = view.ingMap || {};
  const rows = x.ingredients.filter(t => !/:\s*$/.test(t)).map(t => {
    const p = parseIng(t), k = '2:' + norm(p.name); // „2:“ = Zuordnung ab Version 38 (ältere automatische Fehlzuordnungen werden nicht mehr benutzt)
    let fid = map[k];
    if (fid === undefined) { const c = p.qty == null && !p.unit && !p.wt ? null : ingBest(p.name); fid = c ? c.id : ''; } // ohne Menge (Salz, Pfeffer) nicht zählen
    const f = fid ? foodAny(fid) : null, g = f ? ingGrams(p, f) : 0;
    return { ...p, key: k, food: f?fid:'', g };
  });
  const pg = num((view.ingMap || {})['#stueck:' + rid]); // gemerktes Stückgewicht für dieses Rezept
  Object.assign(R,{serves:num(x.serves)||1, rows, pieceG:pg>0?pg:0});
  if (rz.pieceG) rz.serves = Math.max(0.5, rzTotalG() / rz.pieceG);
  return rz;
}
function rzTotalG() { return rz.rows.filter(r => r.food && r.g > 0).reduce((a, r) => a + r.g, 0); }
// Anteil des ganzen Rezepts, der gegessen wird: Portionen ÷ Portionszahl oder Gramm ÷ Gesamtgewicht
function rzFrac() { if (rz.eatG > 0) { return portionFraction(rz.eatG,rz.finished,rzTotalG()); } return (rz.eat || 1) / rz.serves; }
function rzVals(frac) { const fr = frac == null ? 1 / rz.serves : frac; return sumVals(rz.rows.filter(r => r.food && r.g > 0).map(r => { const f = foodAny(r.food); return { food:f.id,name:f.name,n: f.n.slice(), g: r.g * fr, unit: f.unit || 'g' }; })); }
const RZ_EAT = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2']];
function rzPickHtml(i) {
  const r = rz.rows[i], q = rz.pq != null ? rz.pq : r.name, list = q.trim() ? [...searchMine(q).slice(0, 4), ...searchBls(q, 12)] : [];
  return `<div class="rzsearch"><input id="rzs" data-i="${i}" type="search" value="${esc(q)}" placeholder="Lebensmittel suchen" autocomplete="off">
    <div id="rzres">${list.map(f => `<button type="button" class="row food estrow" data-act="rzSel" data-i="${i}" data-id="${esc(f.id)}"><span class="listtext"><span class="fname">${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span></button>`).join('') || '<div class="empty">Nichts gefunden</div>'}
    <button type="button" class="row food estrow" data-act="rzSel" data-i="${i}" data-id=""><span class="listtext"><span class="fname">– nicht zählen –</span></span></button></div></div>`;
}
function rzSumHtml() {
  const v = rzVals(rzFrac()), t = rzTotalG();
  return incomplete(v)+`<b>${nutrientText(v,'kcal',fmtK)} kcal</b> für ${rz.eatG > 0 ? fmtG(rz.eatG) + ' g' : fmtG(rz.eat) + ' Portion' + (rz.eat > 1 ? 'en' : '')}<br><small>Ganzes Rezept: ${fmtK(rzVals(1).kcal)} kcal · ${fmtG(t)} g</small>`;
}
function vRezept(d, ml, rid) {
  const fresh=rzFresh(d,ml,rid);
  if(fresh.state!=='ready')return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/rezepte/'+d+'/'+ml)}<h1>GutKochen</h1></header><main class="content"><div class="card para">${fresh.state==='error'?'Rezept konnte nicht aktuell geladen werden.':'Rezept wird aktuell geladen …'}</div>${fresh.state==='error'?'<button class="secondary" data-act="rzRetry">Erneut versuchen</button>':''}</main></div>`;
  const R=rzSelect(d,ml,rid);if(!R)return vMissing('#/rezepte/'+d+'/'+ml);
  const portionView=recipePortionView(R.recipe,d,ml);
  if(portionView)return portionView;
  if (!BLS) { loadBls().then(render).catch(()=>toast('Lebensmittel-Datei konnte nicht geladen werden')); return `<div class="screen"><div class="login"><p class="sub">Lebensmittel werden geladen …</p></div></div>`; }
  rzInit(d,ml,rid);
  if (R.eat == null) R.eat = 1;
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/rezepte/' + d + '/' + ml)}<div class="titlerow"><h1 class="foodtitle">${esc(R.name)}</h1>${mealSelect(amtMeal || ml, 'amtMeal')}</div>
      <div class="sub">Tipp auf eine Zuordnung, um sie zu ändern. Die App merkt sich das.</div></header>
    <main class="content" id="rezept">
      <button class="secondary" data-act="rzDirect">Zurück zu Rezeptwerten</button>
      <div class="card"><div class="field"><label for="rs">Das Rezept ergibt wie viele Portionen (Stück, Teller …)?</label><input id="rs" inputmode="decimal" value="${esc(fmtG(R.serves))}"></div>
        <div class="field"><div class="qrow" style="margin:0"><span class="qlab">oder 1 Stück =</span><input id="rpg" inputmode="decimal" placeholder="${esc(fmtG(Math.round(rzTotalG() / R.serves)))}" value="${R.pieceG ? esc(fmtG(R.pieceG)) : ''}"><span>g (wird gemerkt)</span></div></div>
        <div class="field"><label>Davon eintragen</label>
          <div class="qrow"><button type="button" class="step" data-act="rzStep" data-d="-0.5" aria-label="weniger">−</button><input id="rzeq" inputmode="decimal" value="${R.eatG > 0 ? '' : esc(fmtG(R.eat))}" placeholder="–" aria-label="Portionen"><span>Portionen/Stück</span><button type="button" class="step" data-act="rzStep" data-d="0.5" aria-label="mehr">+</button></div>
          <div class="qrow"><span class="qlab">oder Gramm</span><input id="rzeg" inputmode="decimal" placeholder="g" value="${R.eatG > 0 ? esc(fmtG(R.eatG)) : ''}"><span>g</span></div></div>
        <div class="field"><label for="finished">Fertiges Gericht in g (optional)</label><input id="finished" inputmode="decimal" value="${esc(editNumber(R.finished))}" placeholder="Sonst Summe der Zutaten"></div>
        <p class="hint">Ohne Endgewicht ist die Grammangabe geschätzt. Nicht zugeordnete Zutaten zählen nicht.</p>
        <div class="field" id="rsum">${rzSumHtml()}</div></div>
      <section class="card">${R.rows.map((r, i) => { const f = r.food ? foodAny(r.food) : null; return `<div class="rzrow"><div class="rztext">${esc(r.text)}</div>
        <div class="rzpick"><button type="button" class="rzbtn ${f ? '' : 'none'}" data-act="rzOpen" data-i="${i}">${f ? esc(f.name) + (f.brand ? ' (' + esc(f.brand) + ')' : '') : '– nicht gezählt –'}<span class="chev">${I.chev}</span></button>
        <input class="rzg" data-i="${i}" inputmode="decimal" value="${r.g ? esc(editNumber(r.g)) : ''}" placeholder="0" aria-label="Gramm ${esc(r.name)}"><small>g</small></div>
        ${rz.pick === i ? rzPickHtml(i) : ''}</div>`; }).join('')}</section>
    </main>
    <div class="bottom"><div class="btnrow" style="padding:0"><button class="secondary" data-act="rzTake">Als Mahlzeit speichern</button><button class="primary" data-act="rzEnter">Eintragen</button></div></div></div>`;
}

/* ---------- Gericht-Schätzer ---------- */
// normale Portion: [Name, kcal, Fett, KH, Zucker, Ballaststoffe, Eiweiß, Salz]
const GERICHTE = [
  ['Pizza Margherita', 850, 30, 110, 8, 6, 34, 4.5], ['Pizza Salami', 1000, 42, 110, 8, 6, 42, 5.5], ['Döner im Brot', 750, 32, 70, 7, 5, 40, 4], ['Dürüm', 800, 35, 75, 6, 5, 42, 4.5],
  ['Burger', 550, 28, 42, 9, 3, 30, 2.5], ['Burger mit Pommes', 1050, 50, 110, 10, 8, 36, 4], ['Currywurst mit Pommes', 950, 55, 85, 18, 7, 24, 4.5], ['Pommes (Portion)', 450, 22, 55, 1, 5, 6, 1.5],
  ['Schnitzel mit Pommes', 1100, 58, 95, 3, 8, 45, 3.5], ['Schweinebraten mit Knödel', 1000, 45, 85, 6, 6, 55, 4], ['Rindersteak mit Beilage', 850, 40, 50, 4, 6, 60, 2.5],
  ['Spaghetti Bolognese', 750, 25, 95, 10, 7, 32, 3], ['Lasagne', 700, 35, 55, 8, 4, 35, 3], ['Käsespätzle', 900, 45, 85, 4, 4, 35, 3.5], ['Pasta mit Sahnesoße', 850, 40, 95, 5, 5, 25, 2.5],
  ['Asia-Nudeln mit Gemüse', 650, 22, 90, 12, 6, 20, 4.5], ['Curry mit Reis', 750, 30, 90, 10, 6, 28, 3.5], ['Sushi (8 Stück)', 400, 6, 70, 10, 2, 16, 3], ['Gyros-Teller', 1000, 55, 70, 6, 6, 55, 4],
  ['Kebab-Teller', 900, 45, 75, 6, 6, 48, 4], ['Paella', 700, 22, 85, 4, 4, 38, 3], ['Flammkuchen', 800, 42, 80, 5, 4, 22, 3.5], ['Bratwurst im Brötchen', 450, 25, 35, 3, 2, 18, 2.5],
  ['Wiener mit Kartoffelsalat', 750, 45, 55, 6, 5, 22, 4], ['Fischbrötchen', 350, 15, 35, 4, 2, 18, 2.5], ['Fisch mit Kartoffeln', 650, 25, 60, 3, 6, 40, 2],
  ['Salat mit Dressing', 350, 25, 15, 8, 6, 12, 1.5], ['Salat mit Hähnchen', 500, 28, 18, 8, 6, 40, 2], ['Suppe (Teller)', 250, 10, 25, 5, 4, 10, 2.5], ['Eintopf (Teller)', 450, 18, 40, 6, 8, 25, 3],
  ['Belegtes Brötchen', 350, 14, 40, 3, 3, 15, 2], ['Croissant', 250, 14, 26, 5, 1, 5, 0.7], ['Kuchenstück', 350, 16, 45, 28, 1, 5, 0.4], ['Torte (Stück)', 450, 26, 45, 32, 1, 6, 0.3],
  ['Eis (2 Kugeln)', 250, 12, 30, 26, 0, 4, 0.2], ['Müsli mit Milch', 400, 10, 60, 22, 7, 14, 0.3], ['Brezel', 250, 2, 50, 1, 2, 7, 2.5], ['Kartoffelpuffer mit Apfelmus', 550, 25, 70, 22, 6, 8, 1.5]
];
const EST_SIZES = [['klein', 0.7], ['normal', 1], ['groß', 1.35]], EST_STYLE = [['leicht', 0.7], ['normal', 1], ['eher fettig', 1.35]];
let est = { q: '', i: -1, size: 1, style: 1 };
function estVals(g) {
  const [, kcal, f, c, s, fib, p, salt] = g, sz = EST_SIZES[est.size][1], fs = EST_STYLE[est.style][1];
  const ff = f * fs, k = (kcal + (ff - f) * 9) * sz;
  return { name: g[0], n: [k, p * sz, ff * sz, c * sz, s * sz, fib * sz, salt * sz, null] };
}
function estimateMatches(tokens) {
  return GERICHTE.map((g, i) => [g, i]).filter(([g]) => matchesSearch(g[0], tokens));
}
function estListHtml() {
  const list = estimateMatches(norm(est.q).split(' ').filter(Boolean));
  return list.map(([g, i]) => { const v = estVals(g); return `<button class="row food estrow ${est.i === i ? 'sel' : ''}" data-act="estPick" data-i="${i}"><span class="listtext"><span class="fname">${esc(g[0])}</span><span class="liststat">Fett ${fmtK(v.n[2])} g · Zucker ${fmtK(v.n[4])} g</span></span><span class="kcal">≈ ${fmtK(v.n[0])}</span></button>`; }).join('') || '<div class="empty">Nichts gefunden. Nimm „kcal selbst schätzen“ oder such im Bundeslebensmittelschlüssel, dort gibt es viele Fertiggerichte.</div>';
}
function vEstimate(d, ml) {
  const sel = GERICHTE[est.i], ev = sel ? estVals(sel) : null;
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/neu/' + d + '/' + ml)}<div class="titlerow"><h1>Schätzen KI</h1>${mealSelect(amtMeal || ml, 'amtMeal')}</div>
      <form class="addform" data-act="search" role="search">${I.search}<input id="eq" type="search" placeholder="Gericht suchen" value="${esc(est.q)}" autocomplete="off"></form></header>
    <main class="content">
      <div class="tools"><a class="tool" href="#/foto/${d}/${ml}">${I.camera}Foto mit KI schätzen</a><a class="tool" href="#/schnell/${d}/${ml}">${I.bolt}kcal selbst schätzen</a></div>
      ${kiAn() ? `<p class="hint"><a href="${KI_GUTHABEN}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:2px">Restguthaben bei OpenAI prüfen ↗</a></p>` : ''}
      <div class="seg" role="group" aria-label="Größe">${EST_SIZES.map(([l], i) => `<button type="button" class="${est.size === i ? 'on' : ''}" data-act="estSize" data-i="${i}">${l}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="Zubereitung">${EST_STYLE.map(([l], i) => `<button type="button" class="${est.style === i ? 'on' : ''}" data-act="estStyle" data-i="${i}">${l}</button>`).join('')}</div>
      <div class="card" id="estlist">${estListHtml()}</div>
      <p class="hint">Richtwerte für eine übliche Restaurant-Portion. Der Eintrag wird als „geschätzt“ markiert (≈).</p>
    </main>
    ${ev ? `<div class="bottom"><button class="primary" data-act="estEnter">${esc(ev.name)} eintragen · ≈ ${fmtK(ev.n[0])} kcal</button></div>` : ''}</div>`;
}
function addEstimate(d, ml, name, n) {
  commit({ t: 'add', p: who(), day: d, e: { id: uid(), meal: ml, food: null, name, g: null, n: n.slice(), est: true } }, true);
  toast(`${name}: ≈ ${fmtK(n[0])} kcal eingetragen`);
}

/* ---------- Foto-Schätzung über den geschützten GutEssen-Worker ---------- */
// Nur der separate App-Zugangsschlüssel wird je Gerät lokal gehalten; OpenAI-Schlüssel bleibt serverseitig.
const GUTESSEN_API = 'https://gutessen-api.blue-poetry-1592.workers.dev/analyse';
let gutessenToken = lsGet('gutessenToken', '');
async function dbxPutJson(path, obj, rev) {
  const r = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': dbxArg({ path, mode: rev?{'.tag':'update',update:rev}:{'.tag':'add'}, strict_conflict:true, autorename:false, mute:true }) },
    body: new Blob([JSON.stringify(obj, null, 1)], { type: 'application/octet-stream' }) });
  if (!r.ok) throw new Error('Dropbox HTTP ' + r.status); return r.json();
}
let foto = { busy: false, img: '', res: null, err: '' };
let labelJob = null;
async function shrinkImage(file, max = 1024) {
  if (window.createImageBitmap) {
    try {
      const bm = await createImageBitmap(file), s = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); if (bm.close) bm.close();
      return c.toDataURL('image/jpeg', 0.8);
    } catch (e) { /* weiter mit dem Image-Weg */ }
  }
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8)); };
    im.onerror = () => { URL.revokeObjectURL(url); bad(new Error('Foto konnte nicht gelesen werden')); };
    im.src = url;
  });
}
async function analyseImage(kind, dataUrl, note = '') {
  if (!kiAn()) throw new Error('Die KI-Fotoauswertung ist in den Einstellungen ausgeschaltet.');
  if (navigator.onLine === false) throw new Error('Kein Internet. Es wurde nichts gesendet.');
  if (!/^[a-f0-9]{64}$/i.test(gutessenToken)) throw new Error('Bitte den Zugangscode in den Einstellungen eintragen.');
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 120000);
  try {
    const response = await fetch(GUTESSEN_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + gutessenToken }, body: JSON.stringify({kind, image:dataUrl, note}), signal:ctl.signal });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(response.status === 401 ? 'Zugangscode stimmt nicht. Bitte in den Einstellungen prüfen.' : (data && data.error) || 'GutEssen-API: HTTP ' + response.status);
    if (!data || (kind === 'meal' ? !Array.isArray(data.komponenten) : typeof data.lesbar !== 'boolean')) throw new Error('Unvollständige Analyse.');
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Die Analyse dauerte zu lange. Bitte erneut versuchen.');
    if (e instanceof TypeError) throw new Error('Keine Verbindung zum KI-Dienst. Bitte Internet prüfen und erneut versuchen.');
    throw e;
  } finally { clearTimeout(timer); kiVergiss(); }
}
const askMeal = (dataUrl, note) => analyseImage('meal', dataUrl, note);
const askLabel = dataUrl => analyseImage('label', dataUrl);
const FOTO_NUTRIENTS = ['kcal','Eiweiß g','Fett g','KH g','Zucker g','Ballast. g','Salz g','Wasser g'];
function fotoExact(name, query) {
  const keys = new Set([norm(name), norm(query)].filter(Boolean));
  const candidates = [...searchMine(name), ...searchMine(query), ...searchBls(name, 100), ...searchBls(query, 100)];
  const exact = [...new Map(candidates.filter(f => (f.unit || 'g') === 'g' && (keys.has(norm(f.name + (f.brand ? ' ' + f.brand : ''))) || (!f.brand && keys.has(norm(f.name))))).map(f => [f.id, f])).values()];
  return exact.length === 1 ? exact[0] : null;
}
function fotoRows(R) {
  return (R.komponenten || []).filter(k => Number.isFinite(k.gramm) && k.gramm > 0).map(k => {
    const g = k.gramm, m = 100 / g, f = fotoExact(k.name, k.suchwort || k.name);
    return { name: k.name, q: k.suchwort || k.name, g: g, food: f ? f.id : '', cn: [k.kcal,k.eiweiss,k.fett,k.kh,k.zucker,k.ballaststoffe,k.salz,k.wasser].map(x => Number.isFinite(x)&&x>=0?x*m:null) };
  });
}
function fotoRowVals(r) {
  const f = r.food ? foodAny(r.food) : null;
  return { n: r.override || (f ? f.n.slice() : r.cn), g:r.g, unit:'g', food:f ? f.id : null, name:f ? f.name : r.name };
}
function fotoSum() { return sumVals((foto.rows || []).filter(r => r.g > 0).map(fotoRowVals)); }
function fotoNutSummary(v) { return nutGridInner({...v,sugar:v.sugarAll}) + '<div><b>' + nutrientText(v,'salt',fmtG) + '</b><span>Salz g</span></div><div><b>' + nutrientText(v,'foodWater',fmtG) + '</b><span>Wasser g</span></div>' + (Math.abs(v.sugarAll-v.sugar)>0.001 ? '<div><b>'+nutrientText(v,'sugar',fmtG)+'</b><span>Zucker angerechnet g</span></div>' : ''); }
function fotoRowHtml(r, i) {
  const c = ingCandidates(r.q, r.food).filter(f => (f.unit || 'g') === 'g'), v = sumVals([fotoRowVals(r)]), n = fotoRowVals(r).n;
  return `<div class="rzrow"><div class="fhead"><b>${esc(r.name)}</b><span class="fk" id="fk${i}">${nutrientText(v,'kcal',fmtK)} kcal</span><button type="button" class="fdel" data-act="fotoDel" data-i="${i}" aria-label="${esc(r.name)} entfernen">×</button></div>
    <div class="rzpick"><select data-act="fotoFood" data-i="${i}" aria-label="Lebensmittel für ${esc(r.name)}"><option value="" ${r.food ? '' : 'selected'}>${r.pending ? 'Werte manuell eingeben' : 'KI-Schätzung / eigene Werte'}</option>${c.map(f => `<option value="${esc(f.id)}" ${f.id === r.food ? 'selected' : ''}>${esc(f.name)}${f.brand ? ' (' + esc(f.brand) + ')' : ''}</option>`).join('')}</select></div>
    <div class="rzpick"><button type="button" class="step" data-act="fotoStep" data-i="${i}" data-d="-10">−</button><input class="fg" data-i="${i}" inputmode="decimal" value="${esc(editNumber(r.g))}" aria-label="Gramm ${esc(r.name)}"><small>g</small><button type="button" class="step" data-act="fotoStep" data-i="${i}" data-d="10">+</button></div>
    <div class="nutgrid" id="fnut${i}">${fotoNutSummary(v)}</div>
    <button type="button" class="smallbtn" data-act="fotoEdit" data-i="${i}">${r.edit ? 'Werte zuklappen' : 'Name / Werte je 100 g ändern'}</button>
    ${r.edit ? `<div class="field"><label>Name</label><input class="fotoName" data-i="${i}" value="${esc(r.name)}"></div><div class="field three">${FOTO_NUTRIENTS.map((label,j)=>`<div><label>${label}</label><input class="fotoN" data-i="${i}" data-n="${j}" inputmode="decimal" value="${r.pending && j===0 ? '' : esc(editNumber(n[j]))}"></div>`).join('')}</div><p class="hint">Werte je 100 g. Änderungen gelten nur für diesen Eintrag.</p>` : ''}
    <div class="hint" id="fsrc${i}">${r.pending ? 'Bitte Datenbankwert auswählen oder kcal je 100 g eingeben.' : r.override ? 'Manuell korrigiert' : r.food ? 'Datenbankwerte · Menge geschätzt' : 'KI-Schätzung'}</div></div>`;
}
function fotoSumRefresh() {
  const v = fotoSum(), g = $('#fsum'), b = $('#fotoEnterBtn');
  if (g) g.innerHTML = fotoNutSummary(v);
  if (b) { b.textContent = `${foto.rows.filter(r => r.g > 0).length} Teile eintragen · ≈ ${nutrientText(v,'kcal',fmtK)} kcal`; b.disabled = foto.rows.some(r => r.g > 0 && r.pending) || !foto.rows.some(r => r.g > 0); }
  foto.rows.forEach((r, i) => { const val=sumVals([fotoRowVals(r)]), el = $('#fk' + i), n=$('#fnut'+i), src=$('#fsrc'+i); if (el) el.textContent = fmtK(val.kcal) + ' kcal'; if(n)n.innerHTML=fotoNutSummary(val); if(src)src.textContent=r.pending?'Bitte Datenbankwert auswählen oder kcal je 100 g eingeben.':r.override?'Manuell korrigiert':r.food?'Datenbankwerte · Menge geschätzt':'KI-Schätzung'; });
}
function vFoto(d, ml) {
  const key = who() + '/' + d + '/' + ml;
  if (foto.key && foto.key !== key) foto = {busy:false,img:'',res:null,rows:null,err:''};
  const R = foto.res;
  return `<div class="screen">${miniBar(d)}<header class="top">${topBar('#/schaetzen/' + d + '/' + ml)}<div class="titlerow"><h1>Foto schätzen</h1>${mealSelect(amtMeal || ml, 'amtMeal')}</div></header>
    <main class="content">
      ${!kiAn() ? `<div class="card"><div class="para">Die KI-Fotoauswertung ist ausgeschaltet. Einschalten kannst du sie in den <a href="#/einstellungen">Einstellungen</a>.</div></div>`
      : !gutessenToken ? `<div class="card"><div class="para">Für die Foto-Schätzung bitte einmal den Zugangscode in den <a href="#/einstellungen">Einstellungen</a> eintragen. Die Analyse wird über OpenAI nach Verbrauch abgerechnet.</div></div>`
      : `${foto.busy ? '' : photoBtns('foto', foto.img ? 'Neues Foto' : 'Foto machen', 'Aus Fotos wählen')}
      <div class="card"><div class="field"><label for="fnote">Zusatzinfo (freiwillig)</label><input id="fnote" placeholder="z. B. halbe Portion gegessen, mit Sahnesoße" autocomplete="off"></div></div>
      ${foto.img ? `<img class="fotoprev" src="${foto.img}" alt="Dein Foto">` : ''}
      ${foto.busy ? `<div class="card"><div class="empty"><span class="spinner"></span> ${esc(foto.stage || 'Einen Moment …')}</div></div>` : ''}
      ${foto.err ? `<div class="card"><div class="empty" style="color:var(--danger)">${esc(foto.err)}</div></div>` : ''}
      ${R && foto.rows ? `<div class="sub" style="margin:4px 2px 6px">${esc(R.gericht)} · Sicherheit: ${esc(R.sicherheit)}</div>
        <section class="nutgrid card" id="fsum">${fotoNutSummary(fotoSum())}</section>
        <section class="card">${foto.rows.map(fotoRowHtml).join('') || '<div class="empty">Keine Bestandteile</div>'}
          <form class="rzrow" data-act="fotoAdd"><div class="rzpick"><input id="fadd" placeholder="Weiteres, z. B. Butter 10" autocomplete="off" style="flex:1"><button type="submit" class="step" aria-label="Hinzufügen">+</button></div></form></section>
        ${R.hinweis ? `<p class="hint">${esc(R.hinweis)}</p>` : ''}
        <p class="hint">Mengen, Zuordnung und alle Nährwerte kannst du ändern. Jeder Teil wird als eigener Eintrag gespeichert. Werte sind Schätzungen, sofern nicht aus einer Datenbank übernommen.</p>` : ''}`}
    </main>
    ${R && foto.rows ? `<div class="bottom"><button class="primary" id="fotoEnterBtn" data-act="fotoEnter" ${foto.rows.some(r => r.g > 0 && r.pending) || !foto.rows.some(r => r.g > 0) ? 'disabled' : ''}>${foto.rows.filter(r => r.g > 0).length} Teile eintragen · ≈ ${fmtK(fotoSum().kcal)} kcal</button></div>` : ''}</div>`;
}

/* ---------- V72: KI-Einstellungen und Kosten, Aufbau wie in der Rezepte-App ---------- */
// Schalter und Zugangscode liegen nur auf diesem Gerät. Die Kosten zählt der Worker, die App zeigt sie nur an.
const KI_CLOUDFLARE = 'https://dash.cloudflare.com/?to=/:account/workers/services/view/gutessen-api/production/settings';
const KI_GUTHABEN = 'https://platform.openai.com/account/billing/overview';
const kiAn = () => lsGet('kiAn', true) !== false; // ohne gespeicherte Wahl wie bisher eingeschaltet
const ki = { neu: '', weg: false, stand: null, at: 0, laedt: false, nr: 0, reset: '' };
const kiVergiss = () => { ki.stand = null; ki.nr++; }; // Stand verwerfen; eine noch laufende Abfrage zählt dann nicht mehr
const kiReset = () => { ki.neu = ''; ki.weg = false; ki.reset = ''; };
async function kiStandHolen() {
  if (ki.laedt || !kiAn() || !gutessenToken || (ki.stand && Date.now() - ki.at < 60000)) return;
  const code = gutessenToken, nr = ki.nr, ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
  ki.laedt = true; let s;
  try {
    const r = await fetch(GUTESSEN_API.replace(/\/analyse$/, '/kosten'), { cache: 'no-store', headers: { Authorization: 'Bearer ' + code }, signal: ctl.signal });
    s = await r.json();
    if (!r.ok) s = { fehler: r.status === 401 ? 'zugangscode' : s.code || 'dienst' };
    else if (typeof s.gesamtUsd !== 'number') s = { fehler: 'dienst' };
  } catch (e) { s = { fehler: navigator.onLine === false ? 'offline' : 'dienst' }; }
  clearTimeout(timer); ki.laedt = false;
  if (nr !== ki.nr || code !== gutessenToken || !kiAn()) { if (route().v === 'settings') kiStandHolen(); return; }
  ki.stand = s; ki.at = Date.now(); if (route().v === 'settings' && !typing()) render();
}
async function kiZuruecksetzen() {
  if (ki.reset === 'laeuft') return;
  if (navigator.onLine === false) { toast('Kein Internet. Es wurde nichts zurückgesetzt.'); return; }
  ki.reset = 'laeuft'; render();
  const code = gutessenToken, ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000); let s = null, fehler = '';
  try {
    const r = await fetch(GUTESSEN_API.replace(/\/analyse$/, '/kosten/zuruecksetzen'), { method: 'POST', headers: { Authorization: 'Bearer ' + code }, signal: ctl.signal });
    s = await r.json(); if (!r.ok || typeof s.gesamtUsd !== 'number') { fehler = s.error || 'Zurücksetzen hat nicht geklappt.'; s = null; }
  } catch (e) { s = null; fehler = 'Keine Antwort vom KI-Dienst. Bitte den angezeigten Verbrauch prüfen.'; }
  clearTimeout(timer); ki.reset = ''; kiVergiss();
  if (s && code === gutessenToken) { ki.stand = s; ki.at = Date.now(); }
  toast(s ? 'Verbrauch zurückgesetzt' : fehler); if (route().v === 'settings') render();
}
// Kleine echte Beträge nicht als 0,00 $ ausgeben
const kiGeld = n => n > 0 && n < 0.005 ? 'unter 0,01 $' : n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
const kiWarnung = (t, x) => `<div class="card kiwarn"><div class="para"><b>${t}</b><br>${x}</div></div>`;
function kiSaldoLesen(raw) {
  const x = raw.trim().replace(',', '.');
  return /^\d{1,7}(?:\.\d{1,2})?$/.test(x) ? Math.round(Number(x)*100) : null;
}
function kiSaldoStand(s) {
  return s && !s.fehler && Number.isFinite(s.gesamtUsd) && s.gesamtUsd >= 0 &&
    Number.isFinite(s.gesamtlimitUsd) && s.gesamtlimitUsd >= 0;
}
function kiSaldoSpeichern() {
  const s = ki.stand, cents = kiSaldoLesen($('#ki-saldo')?.value || '');
  if (cents === null) return toast('Bitte einen Betrag wie 12,50 eingeben.');
  if (!kiSaldoStand(s)) return toast('Bitte zuerst den Verbrauch aktualisieren.');
  const at = Date.now();
  lsSet('kiSaldo', { cents, at, verbrauch: s.gesamtUsd, seit: s.seit || '' });
  if (lsGet('kiSaldo', null)?.at !== at) return toast('Speichern auf diesem Gerät fehlgeschlagen.');
  render();
}
function kiSaldoVergleich(s, b) {
  if (!b || !Number.isSafeInteger(b.cents) || b.cents < 0 || !Number.isFinite(b.verbrauch) || !Number.isFinite(b.at)) return '';
  if (!kiSaldoStand(s)) return 'Vergleich erst möglich, wenn Verbrauch und Grenze vorliegen.';
  if ((s.seit || '') !== b.seit || s.gesamtUsd < b.verbrauch) return 'Zähler wurde zurückgesetzt. Bitte das aktuelle Guthaben neu eintragen.';
  const rest = Math.max(0, b.cents - Math.round((s.gesamtUsd - b.verbrauch)*100));
  const limit = Math.round(s.gesamtlimitUsd*100);
  const offen = Math.max(0, Math.round((s.gesamtlimitUsd - s.gesamtUsd)*100));
  const hinweis = limit > rest ? kiWarnung('Kostengrenze höher als das geschätzte Guthaben',
    offen > rest ? 'Für das verbleibende Budget fehlen voraussichtlich ' + kiGeld((offen-rest)/100) + '.' :
    'Das noch verfügbare Budget ist voraussichtlich gedeckt.') : '';
  return hinweis + '<div class="card"><div class="para">Geschätztes Guthaben <b>' + kiGeld(rest/100) +
    '</b><br>Bis zur Kostengrenze übrig <b>' + kiGeld(offen/100) + '</b><br><span class="hint">Eingetragen am ' +
    new Date(b.at).toLocaleDateString('de-DE') + ' · ' + kiGeld(b.cents/100) + '</span></div></div>';
}
function kiSaldoFeld(s) {
  const b = lsGet('kiSaldo', null);
  return `<div aria-live="polite">${kiSaldoVergleich(s,b)}</div>
    <div class="card"><div class="field"><label for="ki-saldo">Guthaben bei OpenAI in US-Dollar</label>
    <span class="hint">Aktuellen Betrag beim Anbieter ablesen und hier eintragen. Nur auf diesem Gerät gespeichert. Die Schätzung zieht den weiteren Verbrauch dieser App ab. Nach Aufladungen oder anderen Ausgaben bitte neu eintragen.</span>
    ${kiSaldoStand(s) ? '<input id="ki-saldo" inputmode="decimal" autocomplete="off" placeholder="z. B. 12,50" maxlength="10">' : ''}
    <div class="kiknoepfe">${kiSaldoStand(s) ? '<button type="button" class="secondary" data-act="saldoSet">Speichern und prüfen</button>' : ''}
    ${b ? '<button type="button" class="textbtn" data-act="saldoDel">Eintrag entfernen</button>' : ''}</div></div></div>`;
}
function kiKosten() {
  const s = ki.stand; if (!s) return '<div class="card"><div class="para">Verbrauch wird geholt …</div></div>';
  const nochmal = '<button type="button" class="secondary" data-act="kiStand">Noch einmal prüfen</button>';
  if (s.fehler) return kiWarnung(...({ zugangscode: ['Zugangscode stimmt nicht', 'Der Code auf diesem Gerät passt nicht zu dem bei Cloudflare. Nach einer Änderung dort dauert es etwa eine Minute, bis er überall gilt.'],
    offline: ['Kein Internet', 'Der Verbrauch kann gerade nicht geholt werden.'],
    kasse: ['Kostenstand nicht verfügbar', 'Der Dienst kann den Verbrauch gerade nicht lesen. Solange nimmt er keine KI-Aufträge an.'] }[s.fehler] || ['Dienst nicht erreichbar', 'Der KI-Dienst antwortet gerade nicht. Bitte später noch einmal prüfen.'])) + nochmal;
  const L = s.gesamtlimitUsd, ok = typeof L === 'number';
  return `${!ok ? kiWarnung('Kostengrenze ungültig', 'Bei Cloudflare fehlt ein gültiger Wert für GESAMTLIMIT_USD, zum Beispiel 15. Bis dahin werden keine KI-Aufträge angenommen.') + nochmal : s.voll ? kiWarnung('Kostengrenze erreicht', 'Das Restbudget reicht für keinen weiteren KI-Auftrag. Es geht weiter, sobald du die Grenze erhöhst.') : ''}
    <div class="card"><div class="para"><div class="wert"><span>Bisher verbraucht</span><b>${kiGeld(s.gesamtUsd)}${ok ? ' von ' + kiGeld(L) : ''}</b></div>
      <div class="kibalken" role="img" aria-label="${ok ? Math.round(L ? Math.min(1, s.gesamtUsd / L) * 100 : 100) + ' % der Kostengrenze verbraucht' : 'ohne Grenze'}"><i style="width:${ok ? (L ? Math.min(100, s.gesamtUsd / L * 100) : 100) : 0}%"></i></div></div>
    ${typeof s.letzterUsd === 'number' ? `<div class="para kizeile"><div class="wert"><span>Letzter Auftrag</span><b>${kiGeld(s.letzterUsd)}</b></div></div>` : ''}
    ${s.ungeklaertUsd > 0 ? `<div class="para kizeile"><div class="wert"><span>Ungeklärt, vorsorglich mitgezählt</span><b>${kiGeld(s.ungeklaertUsd)}</b></div></div>` : ''}
    ${!(s.gesamtUsd > 0 || s.ungeklaertUsd > 0) ? '' : ki.reset ? `<div class="field"><span>Verbrauch auf 0,00 $ zurücksetzen?</span><span class="hint">Gilt für beide iPhones. Das Budget bis zur Kostengrenze beginnt von vorn. Dein Guthaben bei OpenAI ändert sich nicht.</span>
      <div class="kiknoepfe"><button type="button" class="secondary danger" data-act="kiNullJa"${ki.reset === 'laeuft' ? ' disabled' : ''}>${ki.reset === 'laeuft' ? 'Wird zurückgesetzt …' : 'Ja, zurücksetzen'}</button><button type="button" class="secondary" data-act="kiNullNein"${ki.reset === 'laeuft' ? ' disabled' : ''}>Abbrechen</button></div></div>`
      : '<div class="field kinull"><button type="button" class="textbtn danger" data-act="kiNull">Zurücksetzen</button></div>'}</div>`;
}
function kiEinstellungen() {
  const an = kiAn(), c = gutessenToken, neu = ki.neu, gruppe = (t, x) => `<section class="group"><div class="grouphead"><span class="grouptitle">${t}</span></div>${x}</section>`;
  const link = (h, t) => `<a class="row" href="${h}" target="_blank" rel="noopener noreferrer">${I.link}<span class="label">${t}</span><span class="chev">${I.chev}</span></a>`;
  if (an && c && !neu) setTimeout(kiStandHolen, 0);
  const feld = neu ? `<div class="field"><label for="ki-code">Zugangscode</label><input id="ki-code" value="${esc(neu.trim())}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Code einfügen">
      ${neu.trim() ? '<ol class="kischritte"><li>Hier „Kopieren“ tippen.</li><li>Unten „Cloudflare öffnen“. Bei „Variables and Secrets“ den Eintrag GUTESSEN_ACCESS_TOKEN bearbeiten, Typ „Secret“, Code einfügen und „Deploy“ tippen. Ein bisheriger Code gilt danach auf keinem iPhone mehr.</li><li>Zurück in die App und „Speichern“ tippen.</li></ol>' : '<span class="hint">Den Code vom anderen Gerät kopieren und hier einfügen. Nicht den OpenAI-Schlüssel.</span>'}
      <div class="kiknoepfe">${neu.trim() ? `<button type="button" class="secondary" data-act="kiKopieren">Kopieren</button><a class="secondary kilink" href="${KI_CLOUDFLARE}" target="_blank" rel="noopener noreferrer">Cloudflare öffnen</a>` : ''}<button type="button" class="primary" data-act="kiSpeichern">Speichern</button><button type="button" class="textbtn" data-act="kiAbbruch">Abbrechen</button></div></div>`
    : c ? `<div class="field"><label>Zugangscode</label><span>•••• •••• •••• auf diesem Gerät gespeichert</span><div class="kiknoepfe"><button type="button" class="secondary" data-act="kiKopieren">Kopieren</button><button type="button" class="secondary" data-act="kiAendern">Ändern</button><button type="button" class="textbtn danger" data-act="kiWeg">${ki.weg ? 'Wirklich entfernen?' : 'Entfernen'}</button></div><span class="hint">Zum zweiten iPhone: kopieren und dort einfügen. Bitte niemandem sonst geben und nicht in einen Chat schreiben.</span></div>`
    : '<div class="field"><label>Zugangscode</label><span class="hint">Einmal je iPhone. Er schützt dein Guthaben vor Fremden und ist nicht der OpenAI-Schlüssel.</span><div class="kiknoepfe"><button type="button" class="primary" data-act="kiAendern">Vorhandenen Code eingeben</button><button type="button" class="secondary" data-act="kiNeu">Neuen Code erzeugen</button></div></div>';
  const seit = ki.stand && ki.stand.seit ? `Erfasst seit ${new Date(ki.stand.seit).toLocaleDateString('de-DE')} und aus dem tatsächlichen Verbrauch berechnet. Ältere Aufträge sind nicht enthalten. ` : '';
  return `<div class="kiein">${gruppe('KI-Fotoauswertung', `<div class="card"><div class="schalter"><span id="s-ki">Fotos mit KI auswerten</span><button type="button" role="switch" aria-checked="${an}" aria-labelledby="s-ki" data-act="kiSchalter"></button></div>${an ? feld : ''}</div>
    <p class="hint">${an ? 'Ein Foto und deine Zusatzinfo gehen nur an OpenAI, wenn du bei „Foto schätzen“ oder „Neues Lebensmittel“ ein Foto aufnimmst oder auswählst.' : 'Ausgeschaltet. Es gehen keine Fotos an OpenAI, die Foto-Tasten für die KI sind ausgeblendet.'}</p>`)}
    ${an && c && !neu ? gruppe('Kosten', `${kiKosten()}<div class="card">${link(KI_CLOUDFLARE, 'Kostengrenze bei Cloudflare ändern')}<div class="para" style="overflow-wrap:anywhere">In Cloudflare den Worker <b>gutessen-api</b> wählen. Unter <b>Settings → Runtime variables and secrets → Production</b> bei <b>GESAMTLIMIT_USD</b> auf den Stift tippen. Betrag in US-Dollar ohne $-Zeichen eingeben, z. B. 15.50, und mit <b>Deploy</b> bestätigen.</div>${link(KI_GUTHABEN, 'Guthaben bei OpenAI ansehen')}</div>${kiSaldoFeld(ki.stand)}<p class="hint">${seit}Den aktuellen Kontostand siehst du bei OpenAI.</p>`) : ''}</div>`;
}

/* ---------- Wischen auf Einträgen: Mahlzeit, Tag, Löschen ---------- */
const SW = 232, SW4 = 312; // Breite der Aktionen: drei Tasten, mit „Duplizieren“ vier
const swW = s => s && s.classList.contains('sw4') ? SW4 : SW;
let swipe = null;
function swipeWrap(e, d, inner) {
  const one = !String(e.id).startsWith('g:'); // ganze Gerichte: wie bisher drei Aktionen; einzelne Einträge zusätzlich „Duplizieren“
  return `<div class="swipe${one ? ' sw4' : ''}" data-id="${esc(e.id)}" data-d="${d}"><div class="swact">
    <label class="swbtn"><span>Mahlzeit</span><select data-act="swMeal" aria-label="In andere Mahlzeit">${MEALS.map(m => `<option value="${m.id}" ${m.id === mealId(e.meal) ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>
    <label class="swbtn"><span>Tag</span><input type="date" data-act="swDay" value="${d}" max="${dkey()}" aria-label="An anderen Tag"></label>
    ${one ? `<button class="swbtn dup" data-act="swDup" aria-label="Duplizieren">${I.copy}<span>Duplizieren</span></button>` : ''}<button class="swbtn del" data-act="swDel">Löschen</button></div>${inner}</div>`;
}
function swipeClose(except) { document.querySelectorAll('.swipe.open').forEach(s => { if (s !== except) { s.classList.remove('open'); s.lastElementChild.style.transform = ''; } }); }
// wie in iOS: ab einem Viertel des Weges (oder bei schnellem Wischen) offen einrasten; offen bleiben, bis man woanders tippt oder zurückwischt
let tapOut = null;
document.addEventListener('touchstart', e => {
  const s = e.target.closest && e.target.closest('.swipe'), t = e.touches[0];
  if (!s || e.target.closest('.swact')) { swipe = null; tapOut = document.querySelector('.swipe.open') && !(e.target.closest && e.target.closest('.swact')) ? { x: t.clientX, y: t.clientY, moved: false } : null; return; }
  tapOut = null;
  swipe = { s, x: t.clientX, y: t.clientY, dx: 0, on: false, open: s.classList.contains('open'), t0: Date.now(), lx: t.clientX, lt: Date.now(), v: 0 };
}, { passive: true });
document.addEventListener('touchmove', e => {
  const t = e.touches[0];
  if (tapOut && (Math.abs(t.clientX - tapOut.x) > 8 || Math.abs(t.clientY - tapOut.y) > 8)) tapOut.moved = true;
  if (!swipe) return; const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
  if (!swipe.on) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { swipe.on = true; swipeClose(swipe.s); } else if (Math.abs(dy) > 12) { swipe = null; return; } else return; }
  if (e.cancelable) e.preventDefault();
  const now = Date.now(); if (now > swipe.lt) { swipe.v = (t.clientX - swipe.lx) / (now - swipe.lt); swipe.lx = t.clientX; swipe.lt = now; }
  swipe.dx = dx;
  const W = swW(swipe.s), base = swipe.open ? -W : 0, x = Math.max(-W - 30, Math.min(0, base + dx));
  const a = swipe.s.lastElementChild; a.style.transition = 'none'; a.style.transform = `translateX(${x}px)`;
}, { passive: false });
function swipeEnd() {
  if (tapOut) { if (!tapOut.moved) swipeClose(); tapOut = null; }
  if (!swipe) return; const s = swipe.s, a = s.lastElementChild; a.style.transition = '';
  if (swipe.on) {
    const W = swW(s), pos = (swipe.open ? -W : 0) + swipe.dx, fast = Math.abs(swipe.v) > 0.35;
    const open = fast ? swipe.v < 0 : pos < -W / 4 && !(swipe.open && swipe.dx > W / 4);
    s.classList.toggle('open', open); a.style.transform = open ? `translateX(-${W}px)` : '';
    s.dataset.justSwiped = '1'; setTimeout(() => { delete s.dataset.justSwiped; }, 400);
  }
  swipe = null;
}
document.addEventListener('touchend', swipeEnd);
document.addEventListener('touchcancel', swipeEnd);
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('.swipe'); if (!s || e.target.closest('.swact')) return;
  if (s.dataset.justSwiped || s.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); swipeClose(); }
}, true);
function swipeMove(s, patch, moveTo) {
  swipeClose();
  if (s.dataset.id.startsWith('g:')) { const d = s.dataset.d, items = grpEntries(d, s.dataset.id.slice(2));
    items.forEach((e, i) => commit({ t: 'set', p: who(), day: d, id: e.id, patch, moveTo: moveTo || null }, i < items.length - 1));
    toast(moveTo && moveTo !== d ? 'Verschoben auf ' + dayLabel(moveTo) : 'Verschoben'); return; }
  const d = s.dataset.d, id = s.dataset.id;
  commit({ t: 'set', p: who(), day: d, id, patch, moveTo: moveTo || null }, false);
  toast(moveTo && moveTo !== d ? 'Verschoben auf ' + dayLabel(moveTo) : 'Verschoben');
}

/* ---------- Monatsbericht (zum Drucken oder als PDF sichern) ---------- */
function vReport(mon) {
  const now = dkey().slice(0, 7); mon = /^\d{4}-\d{2}$/.test(mon || '') ? mon : now;
  const [y, m] = mon.split('-').map(Number), days = new Date(y, m, 0).getDate(), p = person(), g = goalsOf(p);
  const prev = dkey(new Date(y, m - 2, 1)).slice(0, 7), next = dkey(new Date(y, m, 1)).slice(0, 7);
  const keys = ['kcal', 'f', 'c', 'sugar', 'fiber', 'p', 'salt', 'fluid'], rows = [], tot = {}; keys.forEach(k => { tot[k] = 0; });
  let n = 0, inSoll = 0;
  for (let i = 1; i <= days; i++) {
    const d = `${mon}-${String(i).padStart(2, '0')}`; if (d > dkey()) break;
    const es = dayEntries(d); if (!es.length || isPause(d)) { rows.push({ d, empty: true, pause: isPause(d) }); continue; }
    const s = sumVals(es); n++; keys.forEach(k => { tot[k] += s[k]; });
    if (inGoal(d)) inSoll++;
    rows.push({ d, s });
  }
  const summary=coverage(rows.filter(r=>r.s).map(r=>r.s));
  const cell = (k, v, meta) => { const c = k!=='fluid'&&unknownAll(meta,k)?'transparent':barColor(k, v, g[k]); return `<td><i class="dot" style="background:${c}"></i>${nutrientText({...meta,[k]:v},k,k==='fluid'||k==='salt'?fmtG:fmtK)}</td>`; };
  const title = dparse(mon + '-01').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  return `<div class="screen report"><header class="top noprint">${topBar('#/verlauf')}<div class="daynav"><a class="iconbtn" href="#/bericht/${prev}" aria-label="Monat davor">${I.back}</a><div class="daytitle"><h1>Bericht</h1><span>${esc(title)}</span></div>${mon < now ? `<a class="iconbtn" href="#/bericht/${next}" aria-label="Monat danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      <div class="printhead"><b>${esc(APP_NAME)} · ${esc(p.name)} · ${esc(title)}</b><span>Heutiges Ziel je Tag: ${fmtK(g.kcal)} kcal, Fett ${fmtK(g.f)} g, KH ${fmtK(g.c)} g, Zucker ≤ ${fmtK(g.sugar)} g (Obst/Gemüse zählt halb), Ballaststoffe ≥ ${fmtK(g.fiber)} g, Eiweiß ≥ ${fmtK(g.p)} g, Salz ≤ ${fmtG(g.salt)} g, Flüssigkeit ${fmtG(g.fluid)} l</span></div>
      ${incomplete(summary)}<div class="kpis card"><div><b>${n}</b><span>Tage erfasst</span></div><div><b>${inSoll}</b><span>im Soll${summary.missing.sugar||summary.missing.kcal?' (nur prüfbare Tage)':''}</span></div><div><b>${n ? nutrientText({...summary,kcal:tot.kcal/n},'kcal',fmtK) : '–'}</b><span>kcal im Schnitt</span></div><div><b>${n ? nutrientText({...summary,sugar:tot.sugar/n},'sugar',fmtK) : '–'}</b><span>Zucker g Schnitt</span></div></div>
      <div class="card tablewrap"><table class="rtable"><thead><tr><th>Tag</th><th>kcal</th><th>F</th><th>KH</th><th>Zu</th><th>Bal</th><th>Ew</th><th>Sa</th><th>l</th></tr></thead><tbody>
        ${rows.map(r => `<tr${r.empty ? ' class="empty"' : ''}><td>${esc(dparse(r.d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric' }))}</td>${r.empty ? `<td colspan="8">${r.pause ? 'Pause' : '–'}</td>` : keys.map(k => cell(k, r.s[k],r.s)).join('')}</tr>`).join('')}
        ${n ? `<tr class="avg"><td>Schnitt</td>${keys.map(k => cell(k, tot[k] / n,summary)).join('')}</tr>` : ''}</tbody></table></div>
      <button class="primary noprint" data-act="print">Drucken oder als PDF sichern</button>
      <p class="hint noprint">Im Druckfenster des iPhones mit zwei Fingern auf die Vorschau aufziehen, dann „Teilen“ → „In Dateien sichern“ ergibt ein PDF.</p>
    </main></div>`;
}

/* ---------- Ernährungsprotokoll für einen Zeitraum (alle Einträge, zum Drucken/als PDF) ---------- */
function vProtocol(von, bis) {
  bis=isDay(bis)&&bis<=dkey()?bis:dkey();von=isDay(von)&&von<=bis?von:dadd(bis,-6);
  if(von<dadd(bis,-3659))return '<main class="content"><a href="#/protokoll">Zeitraum neu wählen</a><p>Maximal 3.660 Tage je Bericht. Bitte den Zeitraum aufteilen.</p></main>';
  const p = person(), g = goalsOf(p), days = []; for (let d = von; d <= bis; d = dadd(d, 1)) days.push(d);
  const num6 = v => `<td>${nutrientText(v,'kcal',fmtK)}</td><td>${nutrientText(v,'f',fmtG)}</td><td>${nutrientText(v,'c',fmtG)}</td><td>${nutrientText(v,'sugar',fmtG)}</td><td>${nutrientText(v,'fiber',fmtG)}</td><td>${nutrientText(v,'p',fmtG)}</td><td>${nutrientText(v,'salt',fmtG)}</td>`;
  let n = 0; const tot = { kcal: 0, f: 0, c: 0, sugar: 0, fiber: 0, p: 0, salt: 0, fluid: 0 };
  const summaries=[];
  const body = days.map(d => {
    const all = dayEntries(d); if (!all.length) return `<tr class="pday empty"><td colspan="8">${esc(dparse(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))} · ${isPause(d) ? 'Pause' : 'keine Einträge'}</td></tr>`;
    const s = sumVals(all); summaries.push(s);n++; Object.keys(tot).forEach(k => { tot[k] += s[k] || 0; });
    const rows = MEALS.map(m => { const es = all.filter(e => mealId(e.meal) === m.id); if (!es.length) return '';
      return `<tr class="pmeal"><td colspan="8">${m.name}</td></tr>` + groupItems(es).map(x => x.items
        ? `<tr><td>${esc(x.name)} <small>${esc(x.items[0].grpAmt || '')}${x.items[0].grpAmt ? ' · ' : ''}${esc(x.items.map(e => e.name.split(/[,(]/)[0].trim() + (e.g ? ' ' + fmtG(e.g) + ' ' + (e.unit === 'ml' ? 'ml' : 'g') : '')).join(', '))}</small></td>${num6(sumVals(x.items))}</tr>`
        : `<tr><td>${esc(x.name)} <small>${esc(amountText(x))}</small></td>${num6(sumVals([x]))}</tr>`).join(''); }).join('');
    return `<tr class="pday"><td>${esc(dparse(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))}</td>${num6(s)}</tr>${rows}<tr class="psum"><td>Flüssigkeit ${nutrientText(s,'fluid',fmtG)} l</td><td colspan="7"></td></tr>`;
  }).join('');
  const title = `${dparse(von).toLocaleDateString('de-DE')} – ${dparse(bis).toLocaleDateString('de-DE')}`;
  return `<div class="screen report"><header class="top noprint">${topBar('#/verlauf')}<h1>Ernährungsprotokoll</h1>
      <div class="field three" style="padding:8px 0 0"><div><label for="pv">von</label><input type="date" id="pv" value="${von}" max="${dkey()}"></div><div><label for="pbis">bis</label><input type="date" id="pbis" value="${bis}" max="${dkey()}"></div><div style="align-self:end"><button class="secondary" data-act="protoGo" style="width:100%">Anzeigen</button></div></div></header>
    <main class="content">
      <div class="printhead"><b>${esc(APP_NAME)} · Ernährungsprotokoll · ${esc(p.name)} · ${esc(title)}</b><span>Heutiges Ziel je Tag: ${fmtK(g.kcal)} kcal, Fett ${fmtK(g.f)} g, KH ${fmtK(g.c)} g, Zucker ≤ ${fmtK(g.sugar)} g (Obst/Gemüse zählt halb), Ballaststoffe ≥ ${fmtK(g.fiber)} g, Eiweiß ≥ ${fmtK(g.p)} g, Salz ≤ ${fmtG(g.salt)} g, Flüssigkeit ${fmtG(g.fluid)} l</span></div>
      ${incomplete(coverage(summaries))}<div class="card tablewrap"><table class="rtable ptable"><thead><tr><th>Was</th><th>kcal</th><th>Fett</th><th>KH</th><th>Zucker</th><th>Ballast.</th><th>Eiweiß</th><th>Salz</th></tr></thead><tbody>${body}
        ${n ? `<tr class="avg"><td>Schnitt je Tag (${n} ${n === 1 ? 'Tag' : 'Tage'})</td>${num6({...coverage(summaries),...Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, v / n]))})}</tr>` : ''}</tbody></table></div>
      <button class="primary noprint" data-act="print">Drucken oder als PDF sichern</button>
      <p class="hint noprint">Im Druckfenster oben auf „Teilen“ (oder mit zwei Fingern die Vorschau aufziehen) → „In Dateien sichern“ ergibt ein PDF. Alle Werte in Gramm.</p>
    </main></div>`;
}

/* ---------- Kurzbefehle: Apple Health und Trink-Erinnerung ---------- */
// Status-Datei für die Erinnerungs-Automation: /naehrwerte-status-<person>.json
const STATUS_HOURS = [13, 18];
function statusOf(pid) {
  const d = dkey(), es = dayEntries(d, pid), s = sumVals(es), p = person(pid), g = goalsOf(p);
  const due = {}; STATUS_HOURS.forEach(h => { due[h] = Math.round(60 * Math.max(0, Math.min(1, (h - 7) / 15))); }); // 60 % des bis dahin fälligen Solls (Tag 7–22 Uhr)
  return { date: d, entries: es.length, pause: isPause(d, pid), fluidL: Math.round(s.fluid * 100) / 100, fluidGoalL: g.fluid, fluidPct: g.fluid ? Math.round(s.fluid / g.fluid * 100) : 0,
    incomplete:Object.keys(s.missing),remindBelowPct: due, kcal: Math.round(s.kcal), kcalGoal: g.kcal, sugar: s.missing.sugar&&!s.known.sugar?null:Math.round(s.sugar), updated: new Date().toISOString() };
}
let statusT=null,statusLast=new Map(),statusErrors=new Map(),statusSending=false;
function statusReady(){
  return connected() && store.owner && store.rev && store.status==='ok' && !store.pending.length &&
    !store.blocked && !store.missing && !memoryOnly;
}
function scheduleStatus(){
  if(!statusReady())return;
  clearTimeout(statusT);statusT=setTimeout(sendStatuses,4000);
}
async function sendStatuses(){
  if(statusSending||!statusReady())return;
  statusSending=true;
  const stamp=session,rev=store.rev;
  try{
    for(const {id} of view.people){
      if(!statusReady()||stamp!==session||rev!==store.rev)return;
      const st={...statusOf(id),sourceRev:rev},sig=JSON.stringify({...st,updated:''});
      if(statusLast.get(id)===sig)continue;
      try{
        const path='/naehrwerte-status-'+id+'.json';
        const prev=await dbxDownload(path);
        if(prev&&!prev.rev)throw Error('Statusrevision fehlt');
        const meta=await dbxApi('files/get_metadata',{path:DATA_PATH});
        if(!statusReady()||stamp!==session||rev!==store.rev)return;
        if(meta.rev!==rev){scheduleSync();return;}
        if(prev?.data?.date>st.date)throw Error('Neuere Statusdatei vorhanden');
        await dbxPutJson(path,st,prev?.rev);
        if(stamp!==session)return;
        statusErrors.delete(id);statusLast.set(id,sig);
      }catch(e){if(stamp===session)statusErrors.set(id,true);}
    }
  }finally{
    statusSending=false;
    renderStatus();
    if(statusErrors.size&&connected()){clearTimeout(statusT);statusT=setTimeout(sendStatuses,15000);}
  }
}
function vShortcuts() {
  const id = esc(who() || 'profil-a'), dir = '/Apps/Wohnmobil-Checkliste/';
  return `<div class="screen">${miniBar(dkey())}<header class="top">${topBar('#/einstellungen')}<h1>Kurzbefehle</h1></header>
    <main class="content guide">
      <section class="group"><div class="grouphead"><span class="grouptitle">1 · Apple Health: aktive Energie und Gewicht</span></div><div class="card"><div class="para">
        <p>Der Kurzbefehl liest Gewicht und aktive Energie aus Apple Health und schreibt sie in eine Textdatei in eurer Dropbox. ${esc(APP_NAME)} liest diese Datei beim Öffnen.</p>
        <p>Voraussetzungen: Die <b>Dropbox-App</b> ist auf dem iPhone installiert (dann erscheint Dropbox in der Dateien-App). Und in den iPhone-<b>Einstellungen → Apps → Kurzbefehle → Erweitert</b> ist <b>„Teilen großer Datenmengen erlauben“</b> eingeschaltet (sonst bricht der Kurzbefehl bei den vielen Energie-Werten ab).</p>
        <p class="gstep"><b>A · Kurzbefehl anlegen</b></p>
        <ol><li>App <b>Kurzbefehle</b> öffnen → unten <b>Kurzbefehle</b> → oben rechts <b>+</b>.</li>
        <li>Oben auf den Namen tippen → <b>Umbenennen</b> → „${esc(APP_NAME)} Health“.</li></ol>
        <p class="gstep"><b>B · Letztes Gewicht</b></p>
        <ol><li>Unten in das Suchfeld „Health“ tippen → <b>Health-Messungen suchen</b> antippen.</li>
        <li>Im Baustein auf den blauen Typ tippen → <b>Gewicht</b>.</li>
        <li>Datum: <b>in den letzten 7 Tagen</b> (oder mehr, falls du dich seltener wiegst).</li>
        <li><b>Sortieren nach</b> → <b>Startdatum</b>, <b>Reihenfolge</b> → <b>Neueste zuerst</b>.</li>
        <li><b>Begrenzen</b> einschalten → <b>1</b> Health-Messung.</li></ol>
        <p class="gstep"><b>C · Aktive Energie von heute</b></p>
        <ol><li>Noch einmal <b>Health-Messungen suchen</b> hinzufügen (unter den Gewicht-Baustein).</li>
        <li>Typ → <b>Aktivitätsenergie</b> (je nach iPhone auch „Aktive Energie“ oder „Active Calories“).</li>
        <li>Datum: <b>ist heute</b>.</li>
        <li><b>Gruppieren nach</b> und <b>Begrenzen</b> ausgeschaltet lassen. Dann kommen alle Einzelwerte von heute – ${esc(APP_NAME)} zählt sie selbst zusammen.</li></ol>
        <p class="hint">Wichtig: Der Baustein muss „Health-Messungen <b>suchen</b>“ heißen. Wird er verschoben, macht das iPhone daraus manchmal „Health-Messungen <b>filtern</b>“ mit dem Gewicht als Eingabe – dann liefert er nichts. In dem Fall die Eingabe-Variable im Baustein antippen und <b>Löschen</b>, dann steht wieder „suchen“ da.</p>
        <p class="gstep"><b>D · Text zusammenbauen</b></p>
        <ol><li>Baustein <b>Text</b> hinzufügen.</li>
        <li>In das Textfeld tippen und <b>Energie: </b> schreiben (mit Leerzeichen).</li>
        <li>Nicht abtippen, sondern einsetzen: In der Leiste über der Tastatur auf <b>Variable auswählen</b> tippen, dann auf den Baustein mit der <b>Aktivitätsenergie</b> tippen. Es erscheint ein blaues Feld „Health-Messungen“.</li>
        <li>Zeilenumbruch (Return), dann <b>Gewicht: </b> schreiben.</li>
        <li>Wieder <b>Variable auswählen</b> → diesmal den Baustein mit dem <b>Gewicht</b> antippen.</li></ol>
        <p class="hint">Beispiel mit erfundenen Zahlen · Energie: 100 kcal, Gewicht: 70 kg.</p>
        <p class="gstep"><b>E · In Dropbox sichern</b></p>
        <ol><li>Baustein <b>Datei sichern</b> hinzufügen (Suchfeld: „sichern“).</li>
        <li>Auf den Pfeil <b>›</b> im Baustein tippen. <b>Fragen, wo gesichert werden soll</b> ausschalten.</li>
        <li>Auf den blauen Ordner tippen → <b>Dropbox</b> → <b>Apps</b> → <b>Wohnmobil-Checkliste</b> → <b>Öffnen</b>.</li>
        <li>Bei <b>Unterpfad</b> eintragen: <code>naehrwerte-health-${id}.txt</code></li>
        <li><b>Überschreiben, wenn Datei existiert</b> einschalten.</li></ol>
        <p class="gstep"><b>F · Ausprobieren</b></p>
        <ol><li>Unten rechts auf ▶ tippen. Beim ersten Mal fragt das iPhone nach Health-Zugriff → <b>Erlauben</b>.</li>
        <li>${esc(APP_NAME)} neu öffnen → unter <b>Einstellungen → Apple Health</b> steht dann „Zuletzt übernommen: aktive Energie … kcal, Gewicht … kg“.</li></ol>
        <p class="gstep"><b>G · Automatisch laufen lassen</b></p>
        <ol><li>In Kurzbefehle unten <b>Automation</b> → oben rechts <b>+</b> → <b>Tageszeit</b>.</li>
        <li>Uhrzeit z. B. 12:00, <b>Täglich</b>, <b>Sofort ausführen</b> wählen → <b>Weiter</b> → „${esc(APP_NAME)} Health“ antippen.</li>
        <li>Für weitere Uhrzeiten (z. B. 17 und 21 Uhr) je eine eigene Automation anlegen.</li></ol>
        <p>Das Withings-Gewicht kommt über Apple Health automatisch mit.</p>
        <p>Für ${esc((view.people.find(x => x.id !== who()) || {}).name || 'die andere Person')} dasselbe auf deren iPhone, nur mit deren Dateinamen.</p></div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">2 · Trink-Erinnerung</span></div><div class="card"><div class="para">
        <p>Die App schreibt bei jeder Änderung den Tagesstand nach <code>${dir}naehrwerte-status-${id}.json</code>. Darin steht u. a. <code>fluidPct</code> (wie viel % vom Trinkziel) und <code>remindBelowPct</code> (ab wann erinnert wird).</p>
        <ol><li>Neuer Kurzbefehl „${esc(APP_NAME)} Trinken“: <b>Datei abrufen</b> (Dropbox, Pfad wie oben) → <b>Wörterbuch abrufen</b> aus der Datei.</li>
        <li><b>Wenn</b> <i>date</i> ist das heutige Datum (Format <code>yyyy-MM-dd</code>) <b>und</b> <i>entries</i> ist größer als 0 <b>und</b> <i>pause</i> ist falsch:</li>
        <li>→ <b>Wenn</b> <i>fluidPct</i> ist kleiner als <i>remindBelowPct</i> → <i>Stunde</i> (13 oder 18): <b>Mitteilung zeigen</b> „Du hast heute erst [fluidL] l getrunken.“</li></ol>
        <p>Automation: Tageszeit <b>13 Uhr</b> und <b>18 Uhr</b>, „Sofort ausführen“. So kommen höchstens zwei Erinnerungen am Tag, nie nach 21 Uhr, und nur wenn wirklich deutlich zu wenig getrunken wurde. An Tagen ohne Eintrag oder mit „Heute Pause“ bleibt es still.</p>
        <p class="hint">Hinweis: Die Datei wird aktualisiert, wenn die App geöffnet war. Wer nur trinkt und nichts einträgt, bekommt evtl. eine Erinnerung, obwohl genug getrunken wurde.</p></div></div></section>
    </main>${foot()}</div>`;
}

function photoBtns(id, cam, pick) {
  return `<div class="photorow" id="${id}btn"><label class="dashed photobtn">${I.camera} ${cam}<input type="file" id="${id}in" accept="image/*" capture="environment" hidden></label><label class="dashed photobtn">${I.pic} ${pick}<input type="file" id="${id}in2" accept="image/*" hidden></label></div>`;
}
/* ---------- Bedienung ---------- */
function readForm(f) { return Object.fromEntries(new FormData(f).entries()); }
function newEntry(f, ml, a) {
  return { id: uid(), meal: ml, food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g: a.g, u: a.u, q: a.q, unit: f.unit || 'g', n: f.n.slice() };
}
let addGrp = null; // „Zutat ergänzen“ in einem Gericht: neue Einträge kommen in diese Gruppe
function addEntryFor(d, ml, f, a) {
  const e = newEntry(f, ml, a);
  if (addGrp && addGrp.d === d) { const g0 = grpEntries(d, addGrp.grp)[0]; if (g0) Object.assign(e, { grp: g0.grp, grpName: g0.grpName, grpAmt: g0.grpAmt, grpQ: g0.grpQ, meal: g0.meal }); }
  commit({ t: 'add', p: who(), day: d, e, copy: (view.foods[f.id]&&!view.foods[f.id].hidden) || f.drink ? null : foodCopy(f) }, true);
  return e;
}
function parsePortions(t) {
  return String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(.*?)\s*[=:]?\s*(\d+(?:[.,]\d+)?)\s*(g|gr|gramm|ml)?\.?$/i); // „Scheibe 45“, „Scheibe 45 g“ oder „Scheibe = 45“
    return m && m[1].trim() && num(m[2]) > 0 ? { n: m[1].trim(), g: num(m[2]) } : null;
  }).filter(Boolean);
}
/* kcal aus Fett, KH, Eiweiß und Ballaststoffen (9/4/4/2 je g) */

function foodKcalHint() { const f = $('#foodform'), k = $('#fkcal'); if (!f || !k) return; const c = kcalCalc(readForm(f)); k.placeholder = c > 0 ? String(c) : ''; }
function saveFood(btn) {
  const form = $('#foodform'), v = readForm(form), id = btn.dataset.id, isNew = id === 'neu';
  if (!v.name.trim()) { toast('Bitte einen Namen eingeben'); return; }
  if (v.kcal.trim() === '') { const c = kcalCalc(v); if (c > 0) v.kcal = String(c); else { toast('Bitte Kalorien oder Fett, KH, Eiweiß und Ballaststoffe je 100 eingeben'); return; } }
  const old = isNew ? null : foodAny(id), unit = v.unit === 'ml' ? 'ml' : 'g';
  const f = { id: isNew ? 'f-' + uid() : id, name: v.name.trim(), brand: v.brand.trim(), ean: v.ean.replace(/\D/g, ''), unit,
    n: Object.keys(K).map(k=>decimal(v[k])), portions: parsePortions(v.portions), src: old ? old.src : 'eigen' };
  if(!per100(f.n)){toast('Nährwerte je 100 prüfen. Zucker darf KH nicht übersteigen.');return;}
  if(v.ean.trim()&&!gtin(v.ean)){toast('Bitte Länge und Prüfziffer des Strichcodes prüfen.');return;}
  if(f.ean && Object.values(view.foods).some(x=>!x.hidden&&x.id!==f.id&&gtin(x.ean)===gtin(f.ean))){
    toast('Dieser Strichcode ist bereits gespeichert. Vorhandenes Produkt bearbeiten.');return;
  }
  if(f.portions.length!==v.portions.split('\n').filter(l=>l.trim()).length){toast('Portionsangaben prüfen.');return;}
  f.corrected=true;
  commit({ t: 'food', f }, true);
  if (dupKeep && /^#\/duplikat\//.test(foodBack)) dupFood = f.id; // beim Duplizieren korrigiert: Duplikat übernimmt die korrigierten Werte
  delete offCache[f.id];offMem.clear();offRes=null;
  if (isNew && btn.dataset.d) { searchText = ''; location.hash = `#/menge/${btn.dataset.d}/${btn.dataset.ml}/${encodeURIComponent(f.id)}`; }
  else { toast('Gespeichert'); location.hash = foodBack || '#/lebensmittel'; }
}
function currentFood() {
  const r = route();
  if (r.v === 'entry' || r.v === 'dup') { const e = dayEntries(r.d).find(x => x.id === r.id); if (!e) return null; const f = foodAny(e.food), n0 = e.photo && amt && amt.photoN ? amt.photoN : r.v === 'dup' ? dupN(e) : nOf(e); return { f: f ? { ...f, n: n0, unit: e.unit || f.unit } : { id: e.food, name: e.name, n: n0, unit: e.unit || 'g', portions: [] }, e }; }
  const f = foodAny(r.food); return f ? { f: { ...f, n: f.n.slice() }, e: null } : null;
}
function refreshAmount() {
  const c = currentFood(), box = $('#amount'); if (!c || !box) return;
  const r = route(), focus = document.activeElement && document.activeElement.id === 'grams';
  box.innerHTML = amountInner(r.d, c.f, c.e);
  const b = $('.bottom .primary'); if (b) b.textContent = amtBtnWord(c.e) + ' · ' + fmtK(c.f.n[0]==null?null:c.f.n[0] * amt.g / 100) + ' kcal';
  if (focus) { const i = $('#grams'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}
let lastTap={};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, r = route();
  if(['saveEntry','dupSave','fotoEnter','rzPortEnter','rzEnter','rzTake','comboSave','comboEnter'].includes(a)&&$('input:invalid')){$('input:invalid').reportValidity();return;}
  if(['addEntry','quickAdd','quickSave','comboAdd','historySearchAdd','drink','likeYesterday','likeYGo','estEnter','fotoEnter','rzPortEnter','rzEnter'].includes(a)){
    const key=[who(),a,id,location.hash,b.dataset.ml,b.dataset.meal].join('/');
    if(lastTap.key===key&&performance.now()-lastTap.time<450){e.preventDefault();return;}
    lastTap={key,time:performance.now()};
  }
  if (a === 'login') { if (!rememberLogin(!isStandalone())) { e.preventDefault(); toast('Einen Moment …'); } return; }
  if (b.tagName === 'INPUT' || b.tagName === 'SELECT' || b.tagName === 'FORM' || ['code', 'search', 'ean', 'profile', 'quick', 'addMeal', 'amtMeal', 'amtDay', 'rzFood', 'fotoFood', 'fotoAdd', 'grpMeal', 'swMeal', 'swDay'].includes(a)) return;
  e.preventDefault();
  switch (a) {
    case 'analysePick': { const r=route(); if(r.v==='analyse'){analysePick=toggleAnalyse(analysePick,id,who()+'/'+r.d);render();} break; }
    case 'resolve': resolveConflict().catch(err=>alert(err.message));break;
    case 'refresh': kiVergiss(); sync(true); if (route().v === 'settings') kiStandHolen(); break;
    case 'logout': logout(); break;
    case 'who': analysePick={context:'',key:''}; labelJob=null; foto={busy:false,img:'',res:null,rows:null,err:''}; amt=null; amtMeal=null; amtDay=null; chooseProfile(id); render(); break;
    case 'font': lsSet('font.' + who(), +b.dataset.z); render(); break;
    case 'whoNext': { analysePick={context:'',key:''}; labelJob=null; foto={busy:false,img:'',res:null,rows:null,err:''}; amt=null; amtMeal=null; amtDay=null; const ps = view.people, i = ps.findIndex(p => p.id === who()), nx = ps[(i + 1) % ps.length]; if(chooseProfile(nx.id)===false)break; render(); toast(`Jetzt: ${nx.name}`); break; }
    case 'tab': lsSet('tab', id); refreshResults(); break;
    case 'recipeSearchRetry': startRecipeSearch(); refreshResults(); break;
    case 'historySearchAdd':
      if (r.v === 'add' && repeatHistoryEntry(r.d, r.ml, b.dataset.day, id, b.dataset.group === '1')) {
        searchText = ''; offRes = null; location.hash = dayHref(r.d);
      }
      break;
    case 'searchEstimate':
      est = { q: searchText.trim(), i: +b.dataset.i, size: 1, style: 1 };
      location.hash = `#/schaetzen/${r.d}/${r.ml}`;
      break;
    case 'drinkType': lsSet('drinkType', id); document.querySelectorAll('.dtype').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'comboAdd': { const c = ((view.combos || {}).alle || {})[id]; if (c && comboEnter(c, r.d, r.ml)) { searchText = ''; location.hash = dayHref(r.d); } break; }
    case 'comboPick': { const f = foodAny(id); if (!combo || !f) break; const a2 = lastAmount({ ...f, n: f.n.slice() });
      combo.items.push({ food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g: a2.g / (combo.fac || 1), u: a2.u, q: a2.q, unit: f.unit || 'g', n: f.n.slice() });
      if (!view.foods[f.id] && !f.drink) commit({ t: 'food', f: foodCopy(f) }, true);
      zutatQ = ''; toast(f.name + ' hinzugefügt'); location.hash = combo.href || '#/'; break; }
    case 'comboFac': { if (combo) { combo.fac = +b.dataset.f; combo.facG = 0; const x = $('#cfg'); if (x) x.value = ''; render(); } break; }
    case 'comboDelItem': { if (combo) { combo.items.splice(+b.dataset.i, 1); render(); } break; }
    case 'comboEnter': { if (combo) { const nm = $('#cn'); if (nm && nm.value.trim()) combo.name = nm.value.trim(); if (comboEnter(combo, r.d, amtMeal || r.ml, combo.fac, combo.facG ? fmtG(combo.facG) + ' g' : undefined)) { if (combo.isNew && combo.name) comboStore(combo); combo = null; location.hash = dayHref(r.d); } } break; }
    case 'comboSave': { if (combo) { const c = comboStore(combo); if (c) { toast(`„${c.name}“ gespeichert`); const back = combo.fromDay ? dayHref(r.d) : '#/neu/' + r.d + '/' + r.ml; combo = null; location.hash = back; } } break; }
    case 'comboDel': { if (combo) { commit({ t: 'delCombo', p: who(), id: combo.id }, true); toast('Mahlzeit gelöscht'); combo = null; location.hash = '#/neu/' + r.d + '/' + r.ml; } break; }
    case 'rzStep': if (rz) { rz.eat = Math.max(0.5, (rz.eatG > 0 ? 1 : rz.eat || 1) + (rz.eatG > 0 ? 0 : +b.dataset.d)); rz.eatG = 0; const g = $('#rzeg'), q = $('#rzeq'); if (g) g.value = ''; if (q) q.value = fmtG(rz.eat); const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); } break;
    case 'rzOpen': if (rz) { const i = +b.dataset.i, o = $('#rzs'); if (o) o.remove(); rz.pick = rz.pick === i ? null : i; rz.pq = null; render(); const el = $('#rzs'); if (el) { el.focus(); el.select(); } } break;
    case 'rzSel': if (rz) { const o = $('#rzs'); if (o) o.remove(); const x = rz.rows[+b.dataset.i]; x.food = b.dataset.id; const f = x.food ? foodAny(x.food) : null; if (f && !x.g) x.g = ingGrams(x, f); rz.pick = null; rz.pq = null; render(); } break;
    case 'rzRetry': rzRead=null;rz=null;render();break;
    case 'rzIngredients':
      if (rz && rz.recipe.nutritionMethod !== 'filtrate') { rz.fromIngredients=true; render(); }
      break;
    case 'rzDirect': if(rz){rz.fromIngredients=false;render();}break;
    case 'rzPortStep': {
      const field=$('#rzPortions'),b0=recipeTransferBasis(rz?.recipe);
      if(!field||!b0)break;
      const delta=+b.dataset.d, current=decimal(field.value), base=Number.isFinite(current)&&current>0?current:(b0.kind==='gram'?100:1);
      const next=Math.max(b0.kind==='gram'?1:0.01,Math.round((base+delta)*100)/100);
      field.value=editNumber(next);rzPortRefresh(b0.kind==='gram'?'gram':'port');break;
    }
    case 'rzPortEnter': {
      const {q:count,mode,n}=rzPortRead();
      if (!n || !rz || rz.fromIngredients) { toast('Mengenangaben prüfen'); break; }
      const patch=recipeDiaryPatch(rz.recipe,mode,count);
      if(!patch){toast('Mengenangaben prüfen');break;}
      if(r.v==='entry'||r.v==='dup'){
        const old=dayEntries(r.d).find(e=>e.id===r.id),key='diary/'+r.v+'/'+r.d+'/'+r.id;
        if(!old||rz.key!==key||rz.entryId!==old.id){toast('Eintrag nicht mehr verfügbar');break;}
        const original=recipeDiarySource(old)||legacyRecipeSource(old,rezepte);
        if(!original||JSON.stringify(original)!==JSON.stringify(rz.recipe)){toast('Eintrag wurde geändert. Bitte neu öffnen.');break;}
        patch.meal=amtMeal||old.meal;
        if(r.v==='dup'){dupCommit(old,dupEntry(old,patch));break;}
        commit({t:'set',p:who(),day:r.d,id:old.id,patch},true);
      }else{
        if(r.v!=='rezept'||rz.key!==r.d+'/'+r.ml+'/'+r.id){toast('Rezept nicht mehr verfügbar');break;}
        commit({t:'add',p:who(),day:r.d,e:{id:uid(),meal:amtMeal||r.ml,food:null,g:null,...patch}},true);
      }
      rz=null; location.hash=dayHref(r.d); break;
    }
    case 'rzEnter': {
      if (!rz || rz.recipe?.nutritionMethod==='filtrate') break; const ok = rz.rows.filter(x => x.food && x.g > 0), fr = rzFrac();
      if (!ok.length || !(fr > 0)) { toast(ok.length ? 'Bitte eine Menge wählen' : 'Bitte mindestens eine Zutat zuordnen'); break; }
      rz.rows.forEach(x => { if (x.key && (view.ingMap || {})[x.key] !== x.food) commit({ t: 'ingMap', key: x.key, food: x.food }, true); });
      if (String(rz.pieceG || '') !== String((view.ingMap || {})['#stueck:' + rz.rid] || '')) commit({ t: 'ingMap', key: '#stueck:' + rz.rid, food: rz.pieceG ? String(rz.pieceG) : '' }, true);
      const c = { id: 'rz-' + rz.rid, name: rz.name, items: ok.map(x => { const f = foodAny(x.food); return { food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g: x.g, u: 'g', q: 1, unit: f.unit || 'g', n: f.n.slice() }; }) };
      const ml = amtMeal || r.ml, lab = rz.eatG > 0 ? fmtG(rz.eatG) + ' g' : fmtG(rz.eat) + ' Portion' + (rz.eat > 1 ? 'en' : ''); if (comboEnter(c, r.d, ml, fr, lab, rz.eatG > 0 ? null : rz.eat)) { rz = null; location.hash = dayHref(r.d); } break;
    }
    case 'rzTake': {
      if (!rz || rz.recipe?.nutritionMethod==='filtrate') break; const ok = rz.rows.filter(x => x.food && x.g > 0);
      if (!ok.length) { toast('Bitte mindestens eine Zutat zuordnen'); break; }
      rz.rows.forEach(x => { if (x.key && (view.ingMap || {})[x.key] !== x.food) commit({ t: 'ingMap', key: x.key, food: x.food }, true); });
      const key = r.d + '/' + r.ml + '/neu-rz';
      combo = { key, id: 'c-' + uid(), isNew: true, name: rz.name, fac: 1, src: 'rezept:' + rz.rid,
        items: ok.map(x => { const f = foodAny(x.food); return { food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g: x.g / rz.serves, u: 'g', q: 1, unit: f.unit || 'g', n: f.n.slice() }; }) };
      location.hash = '#/mahlzeit/' + r.d + '/' + r.ml + '/neu-rz'; break;
    }
    case 'estSize': est.size = +b.dataset.i; render(); break;
    case 'estStyle': est.style = +b.dataset.i; render(); break;
    case 'estPick': est.i = +b.dataset.i; render(); break;
    case 'estEnter': { const g = GERICHTE[est.i]; if (!g) break; const v = estVals(g), nm = EST_SIZES[est.size][0] !== 'normal' || EST_STYLE[est.style][0] !== 'normal' ? `${v.name} (${[EST_SIZES[est.size][0], EST_STYLE[est.style][0]].filter(x => x !== 'normal').join(', ')})` : v.name;
      addEstimate(r.d, amtMeal || r.ml, nm, v.n); est.i = -1; location.hash = dayHref(r.d); break; }
    case 'fotoEnter': {
      if(foto.rows?.some(x=>x.g>0&&!per100(fotoRowVals(x).n))){toast('Nährwerte je 100 g prüfen');break;}
      const rows = (foto.rows || []).filter(x => x.g > 0); if (!rows.length || rows.some(x => x.pending) || foto.key !== who() + '/' + r.d + '/' + r.ml) { toast('Bitte alle Teile prüfen und Mengen eingeben.'); break; }
      const ml = amtMeal || r.ml, v = fotoSum(), grp = 'f-' + uid(), grpName = (foto.res.gericht || 'Foto').trim();
      rows.forEach(x => { const f = x.food ? foodAny(x.food) : null, val = fotoRowVals(x);
        const e = f ? newEntry(f, ml, {u:'g',q:1,g:x.g}) : {id:uid(),meal:ml,food:null,name:x.name,g:x.g,u:'g',q:1,unit:'g'};
        Object.assign(e,{n:val.n.slice(),est:true,grp,grpName,photo:true});
        commit({ t:'add',p:who(),day:r.d,e,copy:f && !view.foods[f.id] && !f.drink ? foodCopy(f) : null },true);
      });
      toast(`${rows.length} Teile eingetragen · ≈ ${nutrientText(v,'kcal',fmtK)} kcal`); foto = {busy:false,img:'',res:null,rows:null,err:''}; location.hash = dayHref(r.d); break; }
    case 'fotoEdit': { const x=foto.rows[+b.dataset.i]; if(x){x.edit=!x.edit;render();} break; }
    case 'fotoDel': foto.rows.splice(+b.dataset.i, 1); render(); break;
    case 'fotoStep': { const x = foto.rows[+b.dataset.i]; if (!x) break; x.g = Math.max(0, Math.round((x.g + +b.dataset.d) / 5) * 5); const inp = document.querySelector(`.fg[data-i="${b.dataset.i}"]`); if (inp) inp.value = fmtG(x.g); fotoSumRefresh(); break; }
    case 'grpStep': { const items = grpEntries(r.d, r.id); if (!items.length) break; const q0 = items[0].grpQ || 1, nq = Math.max(0.5, q0 + +b.dataset.d); grpScale(r.d, r.id, nq / q0); break; }
    case 'grpDelAsk': grpDelAsk = true; render(); break;
    case 'grpDelNo': grpDelAsk = false; render(); break;
    case 'grpDel': { const items = grpEntries(r.d, r.id); grpDelAsk = false; deleteEntries(r.d, items.map(e => e.id), 'Gelöscht', true); location.hash = dayHref(r.d); break; }
    case 'swDel': { const s0 = b.closest('.swipe'); if (s0.dataset.id.startsWith('g:')) { swipeClose(); const items = grpEntries(s0.dataset.d, s0.dataset.id.slice(2)); deleteEntries(s0.dataset.d, items.map(e => e.id), 'Gelöscht'); break; } }
    // eslint-disable-next-line no-fallthrough
    case 'swDelOne': { const s = b.closest('.swipe'); deleteEntries(s.dataset.d, [s.dataset.id], 'Gelöscht'); break; }
    case 'undoDel': {
      const u = undoDel; undoDel = null; $('#toast').classList.remove('show', 'undo');
      if (!u || Date.now() > u.until) break;
      const n = restoreEntries(u.p, u.day, u.items); if (n) toast(n === 1 ? 'Wiederhergestellt' : n + ' Einträge wiederhergestellt'); break;
    }
    case 'trashRestore': {
      const x = trashOf().find(y => y.e.id === id); if (!x) { render(); break; }
      if (restoreEntries(who(), x.day, [x])) toast('Wiederhergestellt: ' + x.e.name + ' · ' + dayLabel(x.day)); render(); break;
    }
    case 'print': window.print(); break;
    case 'protoGo': { const v = $('#pv').value, w = $("#pbis").value; if (isDay(v) && isDay(w)) location.hash = `#/protokoll/${v <= w ? v : w}/${v <= w ? w : v}`; break; }
    case 'kiSchalter': lsSet('kiAn', !kiAn()); kiReset(); kiVergiss(); if (!kiAn()) foto = {busy:false,img:'',res:null,rows:null,err:''}; render(); $('.kiein [role=switch]').focus(); break;
    case 'kiNeu': ki.neu = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''); render(); break;
    case 'kiAendern': ki.neu = ' '; ki.weg = false; render(); $('#ki-code').focus(); break;
    case 'kiAbbruch': kiReset(); render(); break;
    case 'kiKopieren': navigator.clipboard.writeText(($('#ki-code') ? $('#ki-code').value : gutessenToken).trim()).then(() => toast('Zugangscode kopiert')).catch(() => toast('Kopieren ging nicht. Bitte noch einmal tippen.')); break;
    case 'kiSpeichern': { const k = $('#ki-code').value.trim(); if (!/^[a-f0-9]{64}$/i.test(k)) { toast('Der Zugangscode hat 64 Zeichen (0–9 und a–f). Nicht den OpenAI-Schlüssel eingeben.'); break; } if (k !== gutessenToken) lsDel('kiSaldo'); lsSet('gutessenToken', k); gutessenToken = k; kiReset(); kiVergiss(); $('#ki-code').value = ''; if (document.activeElement) document.activeElement.blur(); render(); toast('Zugangscode auf diesem Gerät gespeichert'); break; }
    case 'kiWeg': if (!ki.weg) { ki.weg = true; render(); break; } gutessenToken = ''; lsDel('kiSaldo'); lsDel('gutessenToken'); kiReset(); kiVergiss(); render(); toast('Zugangscode von diesem Gerät entfernt'); break;
    case 'kiNull': ki.reset = 'frage'; render(); break;
    case 'kiNullNein': ki.reset = ''; render(); break;
    case 'kiNullJa': kiZuruecksetzen(); break;
    case 'saldoSet': kiSaldoSpeichern(); break;
    case 'saldoDel': lsDel('kiSaldo'); render(); break;
    case 'kiStand': kiVergiss(); render(); break;
    case 'wheelPick': { const w = b.closest('.wscroll'), i = MEALS.findIndex(m => m.id === b.dataset.meal); w.scrollTo({ top: i * WH, behavior: 'smooth' }); wheelApply(w, b.dataset.meal); break; }
    case 'drink': {
      const f = DRINKS[lsGet('drinkType', 'd-wasser')], ml = +b.dataset.ml, d = b.dataset.d;
      addEntryFor(d, d === dkey() ? mealNow() : 'nachmittag', f, { u: 'g', q: 1, g: ml }); render(); toast(`${ml} ml ${f.name} eingetragen`); break;
    }
    case 'unit': {
      const c = currentFood(); if (!c) break;
      if (b.dataset.u === 'g') amt = { ...amt, u: 'g', q: 1, g: amt.g };
      else { const g = num(b.dataset.g); amt = { ...amt, u: b.dataset.u, q: amt.u === b.dataset.u ? amt.q : 1, g: 0 }; amt.g = g * amt.q; }
      refreshAmount(); break;
    }
    case 'step': {
      const c = currentFood(); if (!c) break; const dir = +b.dataset.dir;
      if (amt.u === 'g') { const st = amt.g < 50 ? 5 : 10; amt.g = Math.max(st, Math.round((amt.g + dir * st) / st) * st); }
      else { const p = portionsOf(c.f).find(x => x.n === amt.u); amt.q = Math.max(0.5, amt.q + dir * 0.5); amt.g = (p ? p.g : amt.g) * amt.q; }
      refreshAmount(); break;
    }
    case 'addEntry': {
      const c = currentFood(); if (!c || !(amt.g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      const ml = amtMeal || r.ml; addEntryFor(r.d, ml, c.f, amt); searchText = ''; offRes = null;
      toast(`${c.f.name}: ${fmtK(c.f.n[0]==null?null:c.f.n[0] * amt.g / 100)} kcal eingetragen`); location.hash = addGrp && addGrp.d === r.d ? '#/gruppe/' + r.d + '/' + encodeURIComponent(addGrp.grp) : dayHref(r.d); break;
    }
    case 'saveEntry': {
      if(amt?.photoN&&!per100(amt.photoN)){toast('Nährwerte je 100 g prüfen');break;}
      const c = currentFood(); if (!c || !(amt.g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      commit({ t: 'set', p: who(), day: r.d, id, patch: { g: amt.g, u: amt.u, q: amt.q, meal: amtMeal || c.e.meal, ...(c.e.photo ? {n:amt.photoN.slice(),name:(amt.photoName||c.e.name).trim()||c.e.name,...((amt.photoName||c.e.name).trim()!==c.e.name ? {food:null} : {})} : {}) }, moveTo: amtDay || r.d }, true);
      location.hash = dayHref(amtDay || r.d); break;
    }
    case 'dupSave': {
      if (!isDup()) break; // Seite wurde schon verlassen (z. B. zweites Tippen nach dem Speichern)
      if(amt?.photoN&&!per100(amt.photoN)){toast('Nährwerte je 100 g prüfen');break;}
      const c = currentFood(); if (!c || !c.e || !(amt.g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      const nm = c.e.photo ? (amt.photoName || c.e.name).trim() || c.e.name : c.e.name;
      dupCommit(c.e, dupEntry(c.e, { g: amt.g, u: amt.u, q: amt.q, meal: amtMeal || c.e.meal, n: c.e.photo ? amt.photoN.slice() : c.f.n.slice(), ...(c.e.photo ? { name: nm, ...(nm !== c.e.name ? { food: null } : {}) } : {}) }));
      break;
    }
    case 'swDup': { const s = b.closest('.swipe'); swipeClose(); location.hash = '#/duplikat/' + s.dataset.d + '/' + encodeURIComponent(s.dataset.id); break; }
    case 'quickAdd': {
      const f = foodAny(id); if (!f) break; const ml = r.ml, a2 = lastAmount(f);
      addEntryFor(r.d, ml, f, a2); searchText = ''; offRes = null;
      toast(`${f.name}: ${amtLabel(a2, f.unit)} eingetragen`); location.hash = addGrp && addGrp.d === r.d ? '#/gruppe/' + r.d + '/' + encodeURIComponent(addGrp.grp) : dayHref(r.d); break;
    }
    case 'delAsk': delAsk = true; render(); break;
    case 'delNo': delAsk = false; render(); break;
    case 'dayDelAsk': dayDelAsk = true; render(); break;
    case 'dayDelNo': dayDelAsk = false; render(); break;
    case 'dayDelYes': { const es = dayEntries(r.d); dayDelAsk = false; deleteEntries(r.d, es.map(x => x.id), `${es.length} ${es.length === 1 ? 'Eintrag' : 'Einträge'} gelöscht`); break; }
    case 'delYes': delAsk = false; deleteEntries(r.d, [id], 'Gelöscht', true); location.hash = dayHref(r.d); break;
    case 'fav': {
      const f = foodAny(id); if (!f) break; const on = !(view.foods[id] && view.foods[id].fav);
      commit({ t: 'fav', id, on, copy: foodCopy(f) }, true); b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on);
      toast(on ? 'Als Favorit gemerkt' : 'Kein Favorit mehr'); break;
    }
    case 'likeYesterday': {
      const ml = b.dataset.meal, ys = dayEntries(dadd(r.d, -1)).filter(x => mealId(x.meal) === ml);
      if (!ys.length) break;
      likeY = { p: who(), d: r.d, meal: ml, sel: ys.map(x => x.id), ids: Object.fromEntries(ys.map(x => [x.id, uid()])), done: false };
      render(); break;
    }
    case 'likeYAll': case 'likeYNone': {
      if (!likeY) break; const ys = dayEntries(dadd(likeY.d, -1)).filter(x => mealId(x.meal) === likeY.meal);
      likeY.sel = a === 'likeYAll' ? ys.map(x => x.id) : []; render(); break;
    }
    case 'likeYNo': likeY = null; render(); break;
    case 'likeYGo': {
      const L = likeY; if (!L || L.done || L.p !== who() || L.d !== r.d) break;
      const ys = dayEntries(dadd(L.d, -1)).filter(x => mealId(x.meal) === L.meal && L.sel.includes(x.id));
      const have = new Set(dayEntries(L.d).map(x => x.id)), todo = ys.filter(x => !have.has(L.ids[x.id]));
      if (!todo.length) { likeY = null; render(); break; }
      L.done = true; likeY = null;
      todo.forEach((x, k) => commit({ t: 'add', p: L.p, day: L.d, e: { ...clone(x), id: L.ids[x.id] } }, k < todo.length - 1));
      toast(`${todo.length} ${todo.length === 1 ? 'Eintrag' : 'Einträge'} von gestern übernommen`); break;
    }
    case 'pause': commit({ t: 'pause', p: who(), day: r.d, on: b.dataset.on === '1' }); break;
    case 'offSearch': runOff(searchText.trim()); break;
    case 'quickSave': case 'quickUpdate': case 'quickDup': {
      if (a === 'quickDup' && !isDup()) break;
      const v = readForm($('#quickform')), old=dayEntries(r.d).find(x=>x.id===id);
      const kcal=old&&quickNumber(old.n[0],0)===v.kcal?old.n[0]:decimal(v.kcal);
      if (!(kcal > 0)) { toast('Bitte die Kalorien eingeben'); break; }
      const n=old?old.n.slice():Array(8).fill(null);
      for(const field of ['kcal','p','f','sugar']){
        if(old&&quickNumber(n[K[field]],K[field])===v[field])continue;
        const x=decimal(v[field]);
        if(Number.isNaN(x)||x>100000){toast('Bitte gültige, nicht negative Werte eingeben');return;}
        if(!old||editNumber(n[K[field]])!==v[field])n[K[field]]=x;
      }
      if(n[3]!=null&&n[4]>n[3]){toast('Zucker darf die Kohlenhydrate nicht übersteigen');break;}
      const name = v.name.trim() || 'Schätzung';
      if (a === 'quickDup') { dupCommit(old, dupEntry(old, { name, n, meal: amtMeal || old.meal })); break; }
      if (a === 'quickSave') commit({ t: 'add', p: who(), day: r.d, e: { id: uid(), meal: amtMeal || b.dataset.meal, food: null, name, g: null, n, est: true } }, true);
      else commit({ t: 'set', p: who(), day: r.d, id, patch: { name, n, meal: amtMeal || (dayEntries(r.d).find(x => x.id === id) || {}).meal } }, true);
      location.hash = dayHref(r.d); break;
    }
    case 'eanScan': openEanScan('#fe'); break;
    case 'funit': { const f = $('#foodform'); f.querySelector('[name="unit"]').value = b.dataset.unit; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); profPreview(); break; }
    case 'pset': { const f = $('#profform'); f.querySelector(`[name="${b.dataset.k}"]`).value = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); profPreview(); break; }
    case 'foodSave': saveFood(b); break;
    case 'batchPreview': if(r.v==='batchImport')previewBatch(); break;
    case 'batchSave': if(r.v==='batchImport')saveBatch(); break;
    case 'txtOpen': txtImp = { ...(txtImp && txtImp.key === who() + location.hash ? txtImp : { set: [] }), key: who() + location.hash, open: true }; render(); { const ta = $('#ftxt'); if (ta) { ta.value = txtImp.text || ''; ta.focus(); } } break;
    case 'txtClose': if (txtImp) { txtImp.text = ($('#ftxt') || {}).value || ''; txtImp.open = false; } render(); break;
    case 'txtApply': { const ta = $('#ftxt'), v = ta ? ta.value : ''; if (!v.trim()) { toast('Bitte zuerst einen Text einfügen'); break; } const res = txtApply(v); txtImp.text = v; toast(!res.recognized ? 'Keine Nährwerte erkannt' : Object.keys(res.flags).length || res.notes.length ? 'Übernommen – bitte Hinweise prüfen' : 'Übernommen – bitte prüfen'); break; }
    case 'txtPaste': try { const v = await navigator.clipboard.readText(), ta = $('#ftxt'); if (ta) { ta.value = v; ta.focus(); } if (!v.trim()) toast('Zwischenablage ist leer'); } catch (err) { toast('Bitte lange ins Feld tippen und „Einfügen“ wählen'); } break;
    case 'txtPrompt': try { await navigator.clipboard.writeText(TXT_PROMPT); toast('Vorlage kopiert – in ChatGPT oder Claude einfügen und Lebensmittel ergänzen'); } catch (err) { toast('Kopieren nicht möglich'); } break;
    case 'foodDel': foodDel = true; render(); break;
    case 'foodDelNo': foodDel = false; render(); break;
    case 'foodDelYes': foodDel = false; commit({ t: 'delFood', id }, true); toast('Entfernt'); location.hash = '#/lebensmittel'; break;
    case 'retryDisk': if(persist())sync(true);break;
    case 'backup': backup().catch(err=>alert(err.message));break;
    case 'restoreFile': $('#restoreInput').click();break;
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
  if(t.id==='rzPortions'||t.id==='rzGrams'){rzPortRefresh(t.id==='rzGrams'?'gram':'port');return;}
  if(t.id==='batchText'){
    const d=batchState(); d.text=t.value; d.preview=null; d.error='';
    $('#batchPreview').innerHTML=''; const b=$('[data-act="batchSave"]'); b.disabled=true; b.textContent='Lebensmittel importieren'; return;
  }
  if(t.matches('.photoEntryN,.fotoN,.fg,.rzg,.cg,#finished,#rzeg,#rs,#rpg')){
    const invalid=Number.isNaN(decimal(t.value));
    t.setCustomValidity(invalid?'Bitte eine nicht negative Zahl eingeben':'');
    if(invalid){t.reportValidity();return;}
  }
  if (t.closest && t.closest('#profform')) profPreview();
  if (t.closest && t.closest('#foodform')) foodKcalHint();
  if (t.classList && t.classList.contains('cg') && combo) { const it = combo.items[+t.dataset.i]; if (it) { it.g = num(t.value) / (combo.fac || 1); if (combo.facG) { combo.facG = 0; const x = $('#cfg'); if (x) x.value = ''; } const tt = $('#cfgtot'); if (tt) tt.textContent = fmtG(comboTotalG(combo)); comboRefresh(); } }
  if (t.id === 'cfg' && combo) { const g = num(t.value), tot = comboTotalG(combo); if (g > 0 && tot > 0) { combo.facG = g; combo.fac = g / tot; } else { combo.facG = 0; combo.fac = 1; }
    document.querySelectorAll('.facs button').forEach(bt => bt.classList.toggle('on', !combo.facG && +bt.dataset.f === combo.fac));
    combo.items.forEach((it, i) => { const el = document.querySelector('.cg[data-i="' + i + '"]'); if (el) el.value = fmtG(Math.round(it.g * combo.fac * 10) / 10); }); comboRefresh(); }
  if (t.id === 'cn' && combo) combo.name = t.value;
  if(t.id==='finished'&&rz){rz.finished=decimal(t.value);$('#rsum').innerHTML=rzSumHtml();}
  if (t.id === 'rs' && rz) { rz.serves = Math.max(0.5, num(t.value) || 1); rz.pieceG = 0; const pg = $('#rpg'); if (pg) { pg.value = ''; pg.placeholder = fmtG(Math.round(rzTotalG() / rz.serves)); } const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); }
  if (t.id === 'rpg' && rz) { const g = num(t.value); if (g > 0) { rz.pieceG = g; rz.serves = Math.max(0.5, rzTotalG() / g); const rs = $('#rs'); if (rs) rs.value = fmtG(rz.serves); } const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); }
  if (t.id === 'rzeg' && rz) { rz.eatG = num(t.value); const q = $('#rzeq'); if (q && rz.eatG > 0) q.value = ''; const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); }
  if (t.id === 'rzeq' && rz) { const v = num(t.value); if (v > 0) { rz.eat = v; rz.eatG = 0; const g = $('#rzeg'); if (g) g.value = ''; } const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); }
  if (t.id === 'rzs' && rz) { rz.pq = t.value; const el = $('#rzres'); if (el) { const tmp = document.createElement('div'); tmp.innerHTML = rzPickHtml(+t.dataset.i); el.innerHTML = tmp.querySelector('#rzres').innerHTML; } }
  if (t.classList && t.classList.contains('rzg') && rz) { rz.rows[+t.dataset.i].g = num(t.value); if (rz.pieceG) { rz.serves = Math.max(0.5, rzTotalG() / rz.pieceG); const rs = $('#rs'); if (rs) rs.value = fmtG(rz.serves); } const el = $('#rsum'); if (el) el.innerHTML = rzSumHtml(); }
  if (t.id==='photoEntryName' && amt && amt.photoN) {amt.photoName=t.value; const c=currentFood();if(c&&c.e){const v=entryVals({n:amt.photoN,g:amt.g,unit:c.e.unit,food:photoEntryFood(c.e),name:amt.photoName});const grid=$('#amount .nutgrid'), pre=$('#amount .preview');if(grid)grid.innerHTML=fotoNutSummary(v);if(pre)pre.innerHTML='<div class="ahead">Danach</div>'+previewRows(amtDay||route().d,c.f,amt.g,c.e);}}
  if (t.classList && t.classList.contains('photoEntryN') && amt && amt.photoN) { const j=+t.dataset.n; if(j>=0&&j<8){amt.photoN[j]=decimal(t.value);const c=currentFood(), r=route();if(c){const v=entryVals({n:amt.photoN,g:amt.g,unit:'g',food:photoEntryFood(c.e),name:amt.photoName||c.e.name});const grid=$('#amount .nutgrid'), pre=$('#amount .preview'), btn=$('.bottom .primary');if(grid)grid.innerHTML=fotoNutSummary(v);if(pre)pre.innerHTML='<div class="ahead">Danach</div>'+previewRows(amtDay||r.d,c.f,amt.g,c.e);if(btn)btn.textContent=amtBtnWord(c.e)+' · '+nutrientText(v,'kcal',fmtK)+' kcal';}} }
  if (t.classList && t.classList.contains('fotoName') && foto.rows) { const x=foto.rows[+t.dataset.i]; if(x && t.value.trim()){if(t.value.trim()!==x.name){x.override=fotoRowVals(x).n.slice();x.food='';x.name=t.value.trim();x.q=x.name;const sel=document.querySelector('[data-act="fotoFood"][data-i="'+t.dataset.i+'"]');if(sel)sel.value='';} fotoSumRefresh();} }
  if (t.classList && t.classList.contains('fotoN') && foto.rows) { const x=foto.rows[+t.dataset.i], j=+t.dataset.n; if(x && Number.isInteger(j)&&j>=0&&j<8){x.override=fotoRowVals(x).n.slice();x.override[j]=decimal(t.value); if(j===0)x.pending=!Number.isFinite(x.override[j]);fotoSumRefresh();} }
  if (t.classList && t.classList.contains('fg') && foto.rows) { const x = foto.rows[+t.dataset.i]; if (x) { x.g = Math.max(0, num(t.value)); fotoSumRefresh(); } }
  if (t.id === 'rq') { rezQ = t.value; const r = route(), el = $('#rzlist'); if (el) el.innerHTML = rezListHtml(r.d, r.ml); }
  if (t.id === 'zq') { zutatQ = t.value; const r = route(), el = $('#zlist'); if (el) el.innerHTML = zutatListHtml(r.d, r.ml); }
  if (t.id === 'eq') { est.q = t.value; const el = $('#estlist'); if (el) el.innerHTML = estListHtml(); }
  if (t.id === 'q') { searchText = t.value; offErr = ''; clearTimeout(searchT); searchT = setTimeout(refreshResults, 120); clearTimeout(offT); const q = t.value.trim(); offT = setTimeout(() => { if (searchText.trim() === q) runOff(q, true); }, 900); }
  if (t.id === 'grams' && amt) {
    amt.g = decimal(t.value)||0;
    const c = currentFood(); if (!c) return;
    const box = $('.preview'); if (box) box.innerHTML = '<div class="ahead">Danach</div>' + previewRows(amtDay || route().d, c.f, amt.g, c.e);
    const v = entryVals({ n: c.f.n, g: amt.g, unit: c.f.unit, ...(c.e && c.e.photo ? {food:photoEntryFood(c.e),name:amt.photoName||c.e.name} : {}) }), ng = $('#amount .nutgrid');
    if (ng) ng.innerHTML = c.e && c.e.photo ? fotoNutSummary(v) : fullNutGrid(v);
    const b = $('.bottom .primary'); if (b) b.textContent = amtBtnWord(c.e) + ' · ' + fmtK(c.f.n[0]==null?null:c.f.n[0] * amt.g / 100) + ' kcal';
  }
});
document.addEventListener('change', e => {
  if(e.target.id==='batchFile'){
    const f=e.target.files?.[0], d=batchState(); if(!f)return;
    e.target.value=''; // dieselbe Datei darf erneut gewählt werden
    d.preview=null; d.error=''; d.reading=true; render();
    const active=()=>route().v==='batchImport' && batchDraft===d && d.session===session && d.owner===store.owner;
    (async()=>{
      try{
        if(f.size>1000000)throw Error('Textdatei zu groß (maximal 1 MB).');
        const text=await f.text(); if(!active())return;
        d.text=text; d.preview=null; d.reading=false;
        // Altes Eingabefeld darf beim Rendern den geladenen Text nicht überschreiben.
        const ta=$('#batchText'); if(ta)ta.value=text;
        render(); previewBatch();
      }catch(err){if(active()){d.reading=false;d.error=err.message;render();}}
    })(); return;
  }
  if(e.target.id==='restoreInput'){
    const file=e.target.files[0];e.target.value='';
    restoreFile(file).catch(err=>alert('Wiederherstellung gestoppt. Passwort und Datei prüfen. '+err.message));return;
  }
  if (e.target.id === 'grpq' || e.target.id === 'grpg') { const r = route(), items = r.v === 'group' ? grpEntries(r.d, r.id) : []; const v = num(e.target.value);
    if (items.length && v > 0) { const k = e.target.id === 'grpq' ? v / (items[0].grpQ || 1) : v / (items.reduce((a, x) => a + (x.g || 0), 0) || v); e.target.defaultValue = e.target.value; grpScale(r.d, r.id, k); } }
  const t = e.target, a = t.dataset.act;
  if (a === 'addMeal') { const r = route(); if(r.v==='add'&&MEALS.some(m=>m.id===t.value)) location.replace(`#/neu/${r.d}/${t.value}${r.grp ? '/' + encodeURIComponent(r.grp) : ''}`); }
  if (a === 'amtMeal') { amtMeal = t.value; const l = t.closest('.mealpick'); if (l) l.setAttribute('style', mealStyle(meal(t.value))); }
  if (a === 'amtDay' && isDay(t.value)) { amtDay = t.value <= dkey() ? t.value : dkey(); refreshAmount(); }
  if (a === 'rzFood' && rz) { const x = rz.rows[+t.dataset.i]; x.food = t.value; const f = t.value ? foodAny(t.value) : null; if (f && !x.g) x.g = ingGrams(x, f); render(); }
  if (a === 'fotoFood' && foto.rows) { const x = foto.rows[+t.dataset.i]; if (x) { x.food = t.value; x.override=null; x.pending=!t.value && !!x.manual; if(x.pending)x.edit=true; render(); } }
  if (a === 'grpMeal') { const r = route(); if (r.v === 'group') { const items = grpEntries(r.d, r.id); items.forEach((e, i) => commit({ t: 'set', p: who(), day: r.d, id: e.id, patch: { meal: t.value } }, true)); amtMeal = null; } }
  if (a === 'swMeal') { const s = t.closest('.swipe'); swipeMove(s, { meal: t.value }); }
  if (a === 'swDay' && isDay(t.value)) { const s = t.closest('.swipe'); const to = t.value <= dkey() ? t.value : dkey(); if (to !== s.dataset.d) swipeMove(s, {}, to); }
  if ((t.id === 'labelin' || t.id === 'labelin2') && t.files && t.files[0]) {
    const lb = $('#labelbtn'); if (labelJob || (lb && lb.dataset.running === '1')) return;
    const labelContext = who() + location.hash; const job = {}; labelJob = job; if (lb) lb.classList.add('busy');
    const say = (m, bad) => { const h = $('#labelstat'); if (h) { h.hidden = false; h.style.color = bad ? 'var(--danger)' : ''; h.innerHTML = (lb && lb.classList.contains('busy') && !bad ? '<span class="spinner"></span> ' : '') + esc(m); } };
    if (lb) lb.dataset.running = '1';
    say('Foto wird vorbereitet …');
    shrinkImage(t.files[0], 1600).then(img => { if(labelJob!==job || labelContext!==who()+location.hash)return null; say('OpenAI liest die Tabelle …'); return askLabel(img); }).then(L => {
      if (!L || labelJob !== job || labelContext !== who() + location.hash || !$('#foodform')) return;
      if (!L.lesbar) { if(lb)lb.classList.remove('busy'); say('Tabelle nicht sicher lesbar – bitte neues Foto oder manuell eingeben.', true); return; }
      const set = (id, v) => { const el = $('#' + id); if (el && v !== '' && v != null) el.value = typeof v === 'number' ? editNumber(v) : v; };
      if (!$('#fn').value.trim()) set('fn', L.name); if (!$('#fb').value.trim()) set('fb', L.marke);
      const ub = document.querySelector(`[data-act="funit"][data-unit="${L.einheit === 'ml' ? 'ml' : 'g'}"]`); if (ub) ub.click();
      set('fkcal', L.kcal); set('ff', L.fett); set('fc', L.kh); set('fsugar', L.zucker); set('ffiber', L.ballaststoffe); set('fp', L.eiweiss); set('fsalt', L.salz);
      if (L.portion_name && L.portion_menge > 0) { const po = $('#fpo'); if (po && !po.value.includes(L.portion_name)) po.value = (po.value ? po.value + '\n' : '') + L.portion_name.replace(/^1\s+/, '') + ' ' + editNumber(L.portion_menge); }
      foodKcalHint(); if (lb) lb.classList.remove('busy');
      say(L.lesbar ? 'Werte übernommen – bitte kurz prüfen' : 'Schlecht lesbar – bitte Werte prüfen'); toast(L.lesbar ? 'Werte übernommen, bitte prüfen' : 'Tabelle schlecht lesbar, bitte prüfen');
    }).catch(err => { if(labelJob!==job)return; if (lb) lb.classList.remove('busy'); say('Fehler: ' + (err.message || err) + ' – bitte nochmal versuchen', true); toast(err.message || String(err)); }).finally(() => { if(labelJob===job){labelJob=null;const h = $('#labelbtn'); if (h) { h.classList.remove('busy'); delete h.dataset.running; }} t.value = ''; });
  }
  if (t.id === 'eanphoto' && t.files && t.files[0]) {
    const f = t.files[0], m = $('#scanmsg'); t.value = ''; if (m) m.textContent = 'Foto wird gelesen …';
    decodeImageFile(f).then(res => {
      const code = res && productCode(res);
      if (!code) { const mm = $('#scanmsg'); if (mm) mm.textContent = res ? NOT_EAN(res.getText()) : 'Kein Strichcode erkannt. Bitte näher und gerade fotografieren.'; return; }
      stopScan(); lookupEan(code);
    }).catch(() => { const mm = $('#scanmsg'); if (mm) mm.textContent = 'Foto konnte nicht gelesen werden.'; });
    return;
  }
  if ((t.id === 'fotoin' || t.id === 'fotoin2') && t.files && t.files[0]) {
    const note = ($('#fnote') || {}).value || '';
    if (foto.busy) return;
    const r=route(), key=who()+'/'+r.d+'/'+r.ml, task={key,busy:true,stage:'Foto wird vorbereitet …',img:'',res:null,rows:null,err:''}; foto=task; render();
    const active=()=>foto===task && route().v==='foto' && key===who()+'/'+route().d+'/'+route().ml;
    shrinkImage(t.files[0]).then(img => { if(!active())return null; task.img=img;task.stage='OpenAI analysiert das Foto …';render();return askMeal(img,note); })
      .then(res => {if(!res||!active())return;return loadBls().catch(()=>null).then(()=>{if(!active())return;task.res=res;task.rows=fotoRows(res);task.busy=false;render();});})
      .catch(err => {if(active()){task.err=err.message||String(err);task.busy=false;render();toast(task.err);}});
  }
});
document.addEventListener('submit', async e => {
  if(e.target.method==='dialog')return;
  const f = e.target, a = f.dataset.act; e.preventDefault();
  if (a === 'fotoAdd' && foto.rows) { const t = ($('#fadd').value || '').trim(); if (!t) return; const m = t.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(g|ml)?$/i), name = (m ? m[1] : t).trim(), g = m ? num(m[2]) : 0;
    const best = fotoExact(name,name);
    foto.rows.push({name,q:name,g:g>0?g:100,food:best?best.id:'',cn:best?best.n.slice():Array(8).fill(null),manual:true,pending:!best,edit:!best}); $('#fadd').value = ''; render(); return; }
  if (a === 'search') { const i = f.querySelector('input'); if (i) i.blur(); return; }
  if (a === 'ean') { const v = f.querySelector('input').value.trim(); if (!gtin(v)) { toast('Bitte die Nummer unter dem Strichcode eintippen'); return; } stopScan(); lookupEan(v); return; }
  if (a === 'profile') {
    const v = readForm(f), p = person(), kg = decimal(v.kg);
    const born=decimal(v.born), height=decimal(v.cm), deficit=decimal(v.deficit), target=decimal(v.targetKg);
    if(!Number.isInteger(born)||born<=1900||born>new Date().getFullYear()||
       !(kg>30&&kg<300)||!(height>100)||!Number.isFinite(deficit)||deficit>40||Number.isNaN(target)){
      toast('Bitte Geburtsjahr, Größe, Gewicht, Zielgewicht und Unterdeckung prüfen'); return;
    }
    const custom = { ...p.custom };
    for (const k of ANALYSE_ORDER) {
      const field = v['c_' + k].trim();
      if (!field) { delete custom[k]; continue; }
      const value = decimal(field);
      if (!Number.isFinite(value) || value <= 0) { toast('Individuelles Ziel prüfen oder das Feld für Automatik leeren'); return; }
      custom[k] = value;
    }
    const drinks = String(v.drinks || '').split(/[,; ]+/).map(x => Math.round(num(x))).filter(x => x >= 20 && x <= 2000).slice(0, 8);
    commit({ t: 'profile', p: p.id, profile: { drinks: drinks.length ? drinks : DRINK_SIZES, sex: v.sex, born: num(v.born), cm: num(v.cm), kg, pal: num(v.pal), deficit: Math.min(40, Math.max(0, num(v.deficit))), targetKg: num(v.targetKg) }, custom }, true);
    if (Math.abs(kg - goalsOf(p).kg) >= 0.05 || !(view.weight[p.id] || {})[dkey()]) commit({ t: 'weight', p: p.id, day: dkey(), kg }, true);
    toast(`Gespeichert: Tagesziel ${fmtK(goalsOf().kcal)} kcal`); location.hash = '#/'; return;
  }
  if (a === 'quick') { const b = $('.bottom .primary'); if (b) b.click(); return; }
  if (a === 'foodSave') { const b = $('.bottom [data-act="foodSave"]'); if (b) saveFood(b); return; }
  if (a === 'code') {
    const v = f.querySelector('input').value; if (!v.trim()) return;
    try { await finishLogin(v); toast('Mit Dropbox verbunden'); location.hash = '#/'; render(); await sync(); refreshHealth(); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); }
  }
});
document.addEventListener('focusout', e=>{
  const t=e.target;if((t.id==='rzGrams'||t.id==='rzPortions'&&recipeTransferBasis(rz?.recipe)?.kind==='gram')&&rz?.directMode==='gram'&&Number.isFinite(rz.directQuantity)&&decimal(t.value)>0){const q=rzPortRead();if(q.n)t.value=editNumber(Number(q.q.toFixed(1)));}
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'grams') { e.preventDefault(); e.target.blur(); }
});

/* ---------- Start ---------- */
async function checkUpdate() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (writer && !startupError && !memoryOnly && !syncing && !store.pending.length && j.v > APP_VERSION && !typing()) location.replace(location.pathname + '?u=' + j.v + location.hash);
  } catch (e) {}
}
let healthAt = 0;
function refreshHealth() { if (!connected() || !store.owner || Date.now() - healthAt < 60000) return; healthAt = Date.now(); loadHealth().then(() => { if (!typing() && route().v !== 'scan') render(); }); }
async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('code')) { // Rückkehr von Dropbox
    history.replaceState(null, '', location.pathname + '#/');
    try { await finishLogin(q.get('code')); toast('Mit Dropbox verbunden'); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); }
  } else if (q.get('error')) {
    history.replaceState(null, '', location.pathname + '#/einstellungen'); toast('Anmeldung abgebrochen');
  } else if (q.get('u')) history.replaceState(null, '', location.pathname + location.hash);
  if (!connected()) store.status = 'off';
  render();
  await sync();checkUpdate();refreshHealth();
  if (connected()) setTimeout(() => loadBls().catch(() => {}), 1200); // vorab laden, damit die Suche sofort antwortet
}
let lastDay = dkey();
window.addEventListener('hashchange', () => { analysePick={context:'',key:''}; labelJob=null; closeEanScan(); { const rr = route(); if (rr.v === 'add' && rr.grp) addGrp = { d: rr.d, grp: rr.grp }; else if (!['add', 'amount', 'scan', 'food', 'katalog'].includes(rr.v)) addGrp = null; if (rr.v !== 'group') grpDelAsk = false; }
  const r = route(), prev = lastRouteKey ? JSON.parse(lastRouteKey) : {};
  if(r.v!=='rezept'||prev.v!=='rezept'||r.id!==prev.id||r.d!==prev.d||r.ml!==prev.ml){rzRead=null;rz=null;}
  if(['add','rezepte'].includes(r.v)&&r.v!==prev.v){rezepte=null;rezErr='';}
  if (prev.v === 'dup' && r.v === 'food') dupKeep = { key: prev.d + '/' + prev.id, amt, amtMeal, amtDay, dupNew }; // „Werte ändern“ beim Duplizieren: Auswahl merken
  else if (r.v !== 'dup' && r.v !== 'food') { dupKeep = null; dupFood = null; }
  if (!['amount', 'entry', 'dup', 'quick', 'combo', 'estimate', 'foto'].includes(r.v) || prev.v !== r.v || prev.food !== r.food || prev.id !== r.id || (r.v === 'dup' && prev.d !== r.d)) { amt = null; amtMeal = null; amtDay = null; if (r.v !== 'food') dupNew = null; }
  if (r.v === 'dup' && dupKeep && dupKeep.key === r.d + '/' + r.id) { ({ amt, amtMeal, amtDay, dupNew } = dupKeep); dupKeep = null; }
  if (r.v !== 'food') foodDel = false;
  if (r.v !== 'batchImport') batchDraft=null;
  if (r.v !== 'settings') kiReset();
  if (r.v !== 'foto' && foto.key) foto = {busy:false,img:'',res:null,rows:null,err:''};
  if (r.v === 'foods' || r.v === 'amount' || r.v === 'entry' || r.v === 'dup') foodBack = location.hash;
  delAsk = false; dayDelAsk = false; scanBusy = false; likeY = null;
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { sync(); checkUpdate(); refreshHealth(); if (dkey() !== lastDay) { lastDay = dkey(); if (route().v === 'day' && !typing()) render(); } }
  else stopScan();
});
window.addEventListener('online', () => { sync(); if (ki.stand && ki.stand.fehler) { kiVergiss(); if (route().v === 'settings') kiStandHolen(); } });
setInterval(() => { if (document.visibilityState === 'visible' && connected() && !typing()) sync(); }, 30000);
function blockedScreen(message){
  startupError=message;
  $('#app').innerHTML='<main class="login"><h2>GutEssen</h2><p>'+esc(message)+'</p><button class="secondary" onclick="location.reload()">Erneut öffnen</button></main>';
}
async function startWriter(lock){
  if(!lock){blockedScreen('GutEssen ist bereits geöffnet. Bitte das andere Fenster verwenden oder schließen.');return;}
  writer=true;
  try { loadLocal(); await boot(); }
  catch(e){blockedScreen('Start gestoppt. Lokale Daten behalten. '+e.message);}
  await new Promise(resolve=>window.addEventListener('pagehide',()=>{writer=false;session++;resolve();},{once:true}));
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
if(navigator.locks)navigator.locks.request(LS+'writer',{ifAvailable:true},startWriter).catch(e=>blockedScreen(e.message));
else blockedScreen('Der Browser unterstützt keine sichere Fenstersperre. Bitte einen aktuellen Browser verwenden.');

/* V62: Auswahl beim „Wie gestern“ */
document.addEventListener('change', e => {
  const t = e.target; if (t?.dataset?.act !== 'likeYPick' || !likeY) return;
  const id = t.dataset.id; likeY.sel = t.checked ? [...new Set([...likeY.sel, id])] : likeY.sel.filter(x => x !== id);
  render();
});
