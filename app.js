/* Nährwerte – Tagebuch für Essen und Trinken. Daten in Dropbox (App-Ordner der Wohnmobil-Checkliste), Seite auf GitHub Pages.
   Aufbau wie Einkauf (Repo Einkaufsliste) und Rezepte (Repo Rezepte). */
'use strict';

const DROPBOX_APP_KEY = '9wwhq5jwa3tjcf4';
const DATA_PATH = '/naehrwerte.json';
const LS = 'naehrwerte.';
const APP_VERSION = 1;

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

/* Datum als Text „2026-12-07“ in Ortszeit */
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k || '');
function dayLabel(k) {
  const t = dkey();
  if (k === t) return 'Heute';
  if (k === dadd(t, -1)) return 'Gestern';
  if (k === dadd(t, 1)) return 'Morgen';
  return dparse(k).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}
const dayShort = k => dparse(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

/* ---------- Symbole ---------- */
const I = {
  back: '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fwd: '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M2 2l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  refresh: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chart: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  barcode: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14M6 5v14M9.5 5v14M12 5v14M15.5 5v14M18 5v14M21 5v14" stroke="currentColor" stroke-width="1.8"/></svg>',
  pen: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bolt: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
};

/* ---------- Mahlzeiten und Nährwerte ---------- */
const MEALS = [
  { id: 'frueh', name: 'Frühstück', color: '#E07415', bg: '#FDEBDB' },
  { id: 'mittag', name: 'Mittagessen', color: '#3F8A1F', bg: '#E4F2D8' },
  { id: 'abend', name: 'Abendessen', color: '#1F6FD1', bg: '#E1ECFB' },
  { id: 'snack', name: 'Zwischendurch', color: '#D23F7E', bg: '#FCE5EE' }
];
const meal = id => MEALS.find(m => m.id === id) || MEALS[3];
function mealNow() { const h = new Date().getHours(); return h < 10 ? 'frueh' : h < 14 ? 'mittag' : h >= 17 && h < 21 ? 'abend' : 'snack'; }
/* Reihenfolge in n: [kcal, Eiweiß, Fett, Kohlenhydrate] */
const NUT = [
  { k: 0, name: 'Kalorien', short: 'kcal', unit: 'kcal' },
  { k: 1, name: 'Eiweiß', short: 'Eiweiß', unit: 'g', color: '#0E8C82' },
  { k: 2, name: 'Fett', short: 'Fett', unit: 'g', color: '#C29200' },
  { k: 3, name: 'Kohlenhydrate', short: 'KH', unit: 'g', color: '#6B52D6' }
];

/* ---------- Bundeslebensmittelschlüssel ----------
   bls.json (aus BLS 4.0, Max Rubner-Institut, CC BY 4.0): rows = [code, name, kcal, eiweiss, fett, kh, ballaststoffe, zucker, salz] je 100 g.
   Wird erst bei der ersten Suche geladen; der Browser hält die Datei danach im Zwischenspeicher. */
let BLS = null, blsLoading = null;
function loadBls() {
  if (BLS) return Promise.resolve(BLS);
  if (!blsLoading) blsLoading = fetch('bls.json?v=' + APP_VERSION).then(r => { if (!r.ok) throw new Error('BLS HTTP ' + r.status); return r.json(); })
    .then(j => { BLS = j.rows.map(r => ({ code: r[0], name: r[1], n: [r[2], r[3], r[4], r[5]], x: [r[6], r[7], r[8]], key: norm(r[1]), keyC: norm(r[1]).replace(/[^a-z0-9]+/g, '') }));
      BLS.byId = Object.fromEntries(BLS.map(b => ['bls-' + b.code, b])); return BLS; })
    .catch(e => { blsLoading = null; throw e; });
  return blsLoading;
}
const blsFood = id => BLS && BLS.byId[id] ? { id, name: BLS.byId[id].name, n: BLS.byId[id].n, unit: 'g', portions: [], src: 'bls' } : null;

/* ---------- Daten ----------
   naehrwerte.json: { v, people: [{id, name, goals:{kcal,p,f,c}}], foods: {id: food}, log: {person: {tag: [eintrag]}}, weight: {person: {tag: kg}} }
   food: { id, name, brand, ean, n:[kcal,p,f,c] je 100, unit:'g'|'ml', portions:[{n,g}], src:'bls'|'off'|'eigen', fav, used, last, lastG, hidden }
   eintrag: { id, meal, food, name, g, n:[…] je 100 (bei g == null absolut), at } – Werte werden beim Eintragen kopiert */
const DEFAULT_PEOPLE = [
  { id: 'joerg', name: 'Jörg', goals: { kcal: 2200, p: 90, f: 75, c: 250 } },
  { id: 'anne', name: 'Anne', goals: { kcal: 1800, p: 70, f: 60, c: 200 } }
];
function ensureDoc(doc) {
  doc = doc && typeof doc === 'object' ? doc : {};
  doc.v = 1;
  if (!Array.isArray(doc.people) || !doc.people.length) doc.people = clone(DEFAULT_PEOPLE);
  doc.people.forEach(p => { p.goals = Object.assign({ kcal: 2000, p: 0, f: 0, c: 0 }, p.goals || {}); });
  for (const k of ['foods', 'log', 'weight']) if (!doc[k] || typeof doc[k] !== 'object') doc[k] = {};
  return doc;
}
const emptyDoc = () => ensureDoc({});
const food = id => (view.foods[id] && !view.foods[id].hidden ? view.foods[id] : null) || blsFood(id) || null;
const person = (id = who()) => view.people.find(p => p.id === id) || null;
const dayEntries = (k, p = who()) => ((view.log[p] || {})[k] || []);
/* Nährwerte eines Eintrags: n gilt je 100 g/ml, bei Schnell-Einträgen (ohne g) absolut */
const entryNut = e => e.g == null ? e.n.map(Number) : e.n.map(x => x * e.g / 100);
const sumNut = list => list.reduce((s, e) => { entryNut(e).forEach((x, i) => { s[i] += x; }); return s; }, [0, 0, 0, 0]);

function applyOp(doc, op) {
  switch (op.t) {
    case 'add': { // Eintrag ins Tagebuch
      const L = doc.log[op.p] || (doc.log[op.p] = {}), day = L[op.day] || (L[op.day] = []);
      if (!day.some(e => e.id === op.e.id)) day.push(clone(op.e));
      // Lebensmittel merken (BLS und Open Food Facts werden dabei in „Meine Lebensmittel“ übernommen): zuletzt, wie oft, welche Menge
      if (op.e.food) {
        if (!doc.foods[op.e.food] && op.copy) doc.foods[op.e.food] = clone(op.copy);
        const f = doc.foods[op.e.food];
        if (f) { f.used = (f.used || 0) + 1; f.last = op.at; if (op.e.g) f.lastG = op.e.g; delete f.hidden; }
      }
      break;
    }
    case 'set': {
      const day = (doc.log[op.p] || {})[op.day]; const e = day && day.find(x => x.id === op.id); if (!e) break;
      if (op.moveTo && op.moveTo !== op.day) {
        day.splice(day.indexOf(e), 1); Object.assign(e, op.patch);
        const L = doc.log[op.p]; (L[op.moveTo] || (L[op.moveTo] = [])).push(e);
      } else Object.assign(e, op.patch);
      break;
    }
    case 'del': { const day = (doc.log[op.p] || {})[op.day]; if (day) { const i = day.findIndex(x => x.id === op.id); if (i >= 0) day.splice(i, 1); if (!day.length) delete doc.log[op.p][op.day]; } break; }
    case 'food': { // Lebensmittel anlegen oder ändern
      const old = doc.foods[op.f.id] || {};
      doc.foods[op.f.id] = { ...old, ...clone(op.f), used: old.used || 0, last: old.last };
      if (!old.last) delete doc.foods[op.f.id].last;
      break;
    }
    case 'delFood': if (doc.foods[op.id]) doc.foods[op.id].hidden = true; break; // nur ausblenden: alte Einträge verweisen darauf
    case 'fav': if (doc.foods[op.id]) doc.foods[op.id].fav = !!op.on; else if (op.copy) doc.foods[op.id] = { ...clone(op.copy), fav: !!op.on }; break;
    case 'goals': { const p = doc.people.find(x => x.id === op.p); if (p) p.goals = { ...p.goals, ...op.goals }; break; }
    case 'weight': { const W = doc.weight[op.p] || (doc.weight[op.p] = {}); if (op.kg) W[op.day] = op.kg; else delete W[op.day]; break; }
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
  if (sq > 0 && sq < 3000) portions.push({ n: '1 Portion' + (p.serving_size ? ' (' + String(p.serving_size).slice(0, 24) + ')' : ''), g: Math.round(sq * 10) / 10 });
  const pq = num(p.product_quantity);
  if (pq > 0 && pq <= 1500 && pq !== sq) portions.push({ n: 'ganze Packung', g: pq });
  const v = x => Math.round(num(x) * 10) / 10;
  return { id: 'off-' + p.code, name, brand: String(p.brands || '').split(',')[0].trim(), ean: String(p.code), n: [Math.round(num(kcal)), v(m.proteins_100g), v(m.fat_100g), v(m.carbohydrates_100g)], unit, portions, src: 'off' };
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
const foodAny = id => food(id) || offCache[id] || null;
/* Für den Eintrag: Kopie des Lebensmittels, die in „Meine Lebensmittel“ landet */
function foodCopy(f) { const c = clone(f); delete c.used; delete c.last; delete c.lastG; delete c.fav; delete c.hidden; return c; }

/* ---------- Suche ---------- */
function searchMine(q) {
  const k = norm(q), toks = k.split(' ').filter(Boolean);
  return Object.values(view.foods).filter(f => !f.hidden && f.n && toks.every(t => norm(f.name + ' ' + (f.brand || '')).includes(t)))
    .sort((a, b) => (b.used || 0) - (a.used || 0)).slice(0, 12);
}
/* Alltagswörter → Wörter im BLS */
const SYN = { ei: 'huhnerei', eier: 'huhnerei', spiegelei: 'huhnerei gebraten', ruhrei: 'ruhrei', nudeln: 'teigwaren', nudel: 'teigwaren', pasta: 'teigwaren', spaghetti: 'teigwaren',
  brotchen: 'weizenbrotchen', semmel: 'weizenbrotchen', kartoffeln: 'kartoffel', tomaten: 'tomate', mohren: 'mohre', karotte: 'mohre', karotten: 'mohre', mohrrube: 'mohre',
  hahnchen: 'hahnchen', huhn: 'hahnchen', hackfleisch: 'hackfleisch', sahne: 'sahne', quark: 'speisequark', kase: 'kase', o: 'ol' };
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
const nutLine = f => `${r0(f.n[0])} kcal · E ${fmtG(f.n[1])} · F ${fmtG(f.n[2])} · KH ${fmtG(f.n[3])} je 100 ${f.unit || 'g'}`;
const foodRow = (f, d, ml) => `<a class="row food" href="#/menge/${d}/${ml}/${encodeURIComponent(f.id)}">
  <span class="listtext"><span class="fname">${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span>
  ${f.fav ? '<span class="star on" aria-label="Favorit">★</span>' : ''}<span class="chev">${I.chev}</span></a>`;

/* ---------- Ansichten ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const d = isDay(h[1]) ? h[1] : dkey(), ml = MEALS.some(m => m.id === h[2]) ? h[2] : mealNow();
  switch (h[0]) {
    case 'tag': return { v: 'day', d };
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
function topBar(backHref, backLabel, right = '') {
  const left = backHref ? `<a class="iconbtn backbtn" href="${backHref}" aria-label="Zurück${backLabel ? ' zu ' + esc(backLabel) : ''}">${I.back}</a>`
    : `<a class="who" href="#/einstellungen">${person() ? esc(person().name) : 'Wer bist du? Hier wählen'}</a>`;
  return `<div class="bar">${left}<div class="icons">${right}</div></div>`;
}
const foot = () => `<a class="foot" href="#/einstellungen" data-status></a>`;

function ring(eaten, goal) {
  const R = 52, C = 2 * Math.PI * R, frac = goal > 0 ? Math.min(eaten / goal, 1) : 0, over = goal > 0 && eaten > goal;
  return `<svg class="ring" width="128" height="128" viewBox="0 0 128 128" aria-hidden="true">
    <circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--accent-soft)" stroke-width="12"/>
    <circle cx="64" cy="64" r="${R}" fill="none" stroke="${over ? 'var(--danger)' : 'var(--accent)'}" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 64 64)"/></svg>`;
}
function bar(label, val, goal, color) {
  const pct = goal > 0 ? Math.min(val / goal * 100, 100) : 0;
  return `<div class="mbar"><div class="mbtop"><span>${label}</span><span><b>${r0(val)}</b>${goal ? ' / ' + r0(goal) : ''} g</span></div>
    <div class="progress"><div style="width:${pct}%;background:${goal && val > goal * 1.1 ? 'var(--danger)' : color}"></div></div></div>`;
}
function entryRow(e, d) {
  const n = entryNut(e);
  const amount = e.g != null ? fmtG(e.g) + ' ' + ((foodAny(e.food) || {}).unit || 'g') : 'Schnelleintrag';
  return `<a class="row entry" href="#/eintrag/${d}/${encodeURIComponent(e.id)}"><span class="listtext"><span class="fname">${esc(e.name)}</span><span class="liststat">${esc(amount)}</span></span><span class="kcal">${r0(n[0])}</span></a>`;
}
function vDay(d) {
  const p = person(), g = p.goals, all = dayEntries(d), tot = sumNut(all), rest = g.kcal - tot[0];
  const prev = dadd(d, -1), next = dadd(d, 1), y = dayEntries(prev);
  return `<div class="screen">
    <header class="top">${topBar('', '', `<a class="iconbtn" href="#/verlauf/${d}" aria-label="Verlauf">${I.chart}</a><a class="iconbtn" href="#/bearbeiten" aria-label="Ziele und Lebensmittel bearbeiten">${I.pen}</a>`)}
      <div class="daynav"><a class="iconbtn" href="${dayHref(prev)}" aria-label="Tag davor">${I.back}</a><h1>${esc(dayLabel(d))}</h1>
        ${d < dkey() ? `<a class="iconbtn" href="${dayHref(next)}" aria-label="Tag danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      <section class="sumcard">
        <div class="ringwrap">${ring(tot[0], g.kcal)}<div class="ringtext"><b>${r0(Math.abs(rest))}</b><span>${rest >= 0 ? 'kcal übrig' : 'kcal zu viel'}</span></div></div>
        <div class="sumright"><div class="eaten"><b>${r0(tot[0])}</b> von ${r0(g.kcal)} kcal</div>
          ${bar('Eiweiß', tot[1], g.p, NUT[1].color)}${bar('Fett', tot[2], g.f, NUT[2].color)}${bar('Kohlenhydrate', tot[3], g.c, NUT[3].color)}</div>
      </section>
      ${MEALS.map(m => {
        const es = all.filter(e => e.meal === m.id), s = sumNut(es), ys = y.filter(e => e.meal === m.id);
        return `<section class="group"><div class="grouphead"><span class="grouptitle"><span class="adot" style="background:${m.color}"></span>${m.name}</span>
          <span class="mealsum">${es.length ? r0(s[0]) + ' kcal' : ''}<a class="iconbtn small" href="#/neu/${d}/${m.id}" aria-label="${m.name} eintragen">${I.plus}</a></span></div>
          ${es.length ? `<div class="card">${es.map(e => entryRow(e, d)).join('')}</div>`
            : ys.length ? `<button class="dashed" data-act="likeYesterday" data-meal="${m.id}">Wie gestern: ${esc(ys.map(e => e.name).slice(0, 3).join(', '))}${ys.length > 3 ? ' …' : ''} (${r0(sumNut(ys)[0])} kcal)</button>`
            : `<a class="dashed" href="#/neu/${d}/${m.id}">${I.plus} ${m.name} eintragen</a>`}</section>`;
      }).join('')}
    </main>
    <div class="bottom"><a class="primary" href="#/neu/${d}/${d === dkey() ? mealNow() : 'snack'}">${I.plus} Eintragen</a></div>
    ${foot()}
  </div>`;
}

let searchText = '', offRes = null, offBusy = false, offErr = '';
function addResults(d, ml) {
  const q = searchText.trim();
  if (!q) {
    const favs = Object.values(view.foods).filter(f => f.fav && !f.hidden && f.n).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const recent = Object.values(view.foods).filter(f => f.last && !f.hidden && f.n && !f.fav).sort((a, b) => String(b.last).localeCompare(String(a.last))).slice(0, 15);
    return `${favs.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Favoriten</span></div><div class="card">${favs.map(f => foodRow(f, d, ml)).join('')}</div></section>` : ''}
      ${recent.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Zuletzt gegessen</span></div><div class="card">${recent.map(f => foodRow(f, d, ml)).join('')}</div></section>`
        : `<p class="hint" style="text-align:center;padding:16px">Tippe oben ein Lebensmittel ein, z. B. „Apfel“ oder „Vollkornbrot“, oder scanne den Strichcode einer Packung.</p>`}`;
  }
  const mine = searchMine(q), bls = searchBls(q);
  return `${mine.length ? `<section class="group"><div class="grouphead"><span class="grouptitle">Meine Lebensmittel</span></div><div class="card">${mine.map(f => foodRow(f, d, ml)).join('')}</div></section>` : ''}
    <section class="group"><div class="grouphead"><span class="grouptitle">Bundeslebensmittelschlüssel</span></div>
      ${!BLS ? '<div class="card"><div class="empty">Lebensmittel werden geladen …</div></div>' : bls.length ? `<div class="card">${bls.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Nichts gefunden</div></div>'}</section>
    <section class="group"><div class="grouphead"><span class="grouptitle">Markenprodukte (Open Food Facts)</span></div>
      ${offRes && offRes.q === q ? (offRes.list.length ? `<div class="card">${offRes.list.map(f => foodRow(f, d, ml)).join('')}</div>` : '<div class="card"><div class="empty">Kein Produkt gefunden</div></div>')
        : `<button class="dashed" data-act="offSearch" ${offBusy ? 'disabled' : ''}>${I.search} ${offBusy ? 'Suche läuft …' : `„${esc(q)}“ bei Open Food Facts suchen`}</button>`}
      ${offErr ? `<p class="hint">${esc(offErr)}</p>` : ''}</section>
    <a class="dashed" href="#/lebensmittel/neu/${d}/${ml}">${I.plus} „${esc(q)}“ als eigenes Lebensmittel anlegen</a>`;
}
function vAdd(d, ml) {
  if (!BLS) loadBls().then(() => { if (route().v === 'add') { const c = $('#results'); if (c) c.innerHTML = addResults(d, ml); } }).catch(() => toast('Lebensmittel-Datei konnte nicht geladen werden'));
  return `<div class="screen">
    <header class="top">${topBar(dayHref(d), 'Tag')}
      <h1>${meal(ml).name}</h1><div class="sub">${esc(dayLabel(d))}</div>
      <form class="addform" data-act="search" role="search">${I.search}<input id="q" type="search" placeholder="Lebensmittel suchen" value="${esc(searchText)}" autocomplete="off" autocorrect="off" enterkeyhint="search"></form>
      <div class="quickrow"><a class="sugg" href="#/scan/${d}/${ml}">${I.barcode} Strichcode</a><a class="sugg" href="#/schnell/${d}/${ml}">${I.bolt} Nur Kalorien</a><a class="sugg" href="#/lebensmittel/neu/${d}/${ml}">${I.plus} Eigenes</a></div>
    </header>
    <main class="content" id="results">${addResults(d, ml)}</main>
  </div>`;
}

let amountVal = null;
function amountPreview(f, g) {
  const n = f.n.map(x => x * g / 100);
  return `<div class="nutgrid"><div><b>${r0(n[0])}</b><span>kcal</span></div><div><b>${fmtG(n[1])}</b><span>Eiweiß g</span></div><div><b>${fmtG(n[2])}</b><span>Fett g</span></div><div><b>${fmtG(n[3])}</b><span>KH g</span></div></div>`;
}
function vAmount(d, ml, fid, entry) {
  const f = entry ? (foodAny(entry.food) || { id: entry.food, name: entry.name, n: entry.n, unit: 'g', portions: [] }) : foodAny(fid);
  if (!f) { if (!BLS && /^bls-/.test(fid)) { loadBls().then(render); return `<div class="screen"><div class="login"><p class="sub">Wird geladen …</p></div></div>`; } return vMissing(dayHref(d)); }
  const n100 = entry ? entry.n : f.n;
  const g = amountVal != null ? amountVal : entry ? entry.g : (f.lastG || (f.portions[0] || {}).g || 100);
  const unit = f.unit || 'g', mealId = amountMeal || (entry ? entry.meal : ml);
  const chips = [...(f.portions || []).map(p => [p.n + ' · ' + fmtG(p.g) + ' ' + unit, p.g]), ...[50, 100, 150, 200].map(x => [x + ' ' + unit, x])];
  const inMine = !!view.foods[f.id];
  return `<div class="screen">
    <header class="top">${topBar(entry ? dayHref(d) : '#/neu/' + d + '/' + ml, '', f.id && !/^quick/.test(f.id) ? `<button class="iconbtn star ${inMine && view.foods[f.id].fav ? 'on' : ''}" data-act="fav" data-id="${esc(f.id)}" aria-label="Favorit">${inMine && view.foods[f.id].fav ? '★' : '☆'}</button>` : '')}
      <h1 class="foodtitle">${esc(f.name)}</h1>${f.brand ? `<div class="sub">${esc(f.brand)}</div>` : ''}<div class="sub">${nutLine({ ...f, n: n100 })}</div></header>
    <main class="content">
      <section class="card"><div class="field"><label for="grams">Menge in ${unit}</label>
        <input id="grams" type="text" inputmode="decimal" value="${esc(fmtG(g))}" autocomplete="off" data-n="${esc(JSON.stringify(n100))}"></div>
        <div class="chips wrap">${chips.map(([l, x]) => `<button class="sugg" data-act="setG" data-g="${x}">${esc(l)}</button>`).join('')}</div></section>
      <section class="card" id="preview">${amountPreview({ n: n100 }, g)}</section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Mahlzeit</span></div>
        <div class="seg4">${MEALS.map(m => `<button class="${m.id === mealId ? 'on' : ''}" data-act="pickMeal" data-meal="${m.id}">${m.name}</button>`).join('')}</div></section>
      ${f.src === 'off' ? '<p class="hint">Nährwerte von Open Food Facts (ODbL). Falsche Werte kannst du unter „Werte ändern“ korrigieren.</p>' : f.src === 'bls' ? '<p class="hint">Durchschnittswerte aus dem Bundeslebensmittelschlüssel 4.0 (Max Rubner-Institut).</p>' : ''}
      ${f.id && foodAny(f.id) ? `<a class="linkbtn textbtn" href="#/lebensmittel/${encodeURIComponent(f.id)}">Werte ändern</a>` : ''}
    </main>
    <div class="bottom">
      <button class="primary" data-act="${entry ? 'saveEntry' : 'addEntry'}" data-id="${esc(entry ? entry.id : f.id)}" data-meal="${mealId}">${entry ? 'Speichern' : 'Eintragen'}</button>
      ${entry ? (delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(entry.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>`
        : `<button class="smallbtn" data-act="delAsk">Eintrag löschen</button>`) : ''}
    </div>
  </div>`;
}
let delAsk = false;
const vMissing = back => `<div class="screen"><header class="top">${topBar(back, '')}<h1>Nicht gefunden</h1></header><main class="content"><p class="sub">Dieser Eintrag existiert nicht mehr.</p></main></div>`;

function vQuick(d, ml) {
  return `<div class="screen">
    <header class="top">${topBar('#/neu/' + d + '/' + ml, '')}<h1>Nur Kalorien</h1><div class="sub">${meal(ml).name} · ${esc(dayLabel(d))}</div></header>
    <main class="content"><form class="card" data-act="quick" id="quickform">
      <div class="field"><label for="qn">Was war es?</label><input id="qn" name="name" placeholder="z. B. Stück Kuchen beim Bäcker" autocomplete="off"></div>
      <div class="field"><label for="qk">Kalorien (kcal)</label><input id="qk" name="kcal" inputmode="decimal" autocomplete="off"></div>
      <div class="field three"><div><label for="qp">Eiweiß g</label><input id="qp" name="p" inputmode="decimal"></div><div><label for="qf">Fett g</label><input id="qf" name="f" inputmode="decimal"></div><div><label for="qc">KH g</label><input id="qc" name="c" inputmode="decimal"></div></div>
      <p class="hint" style="padding:0 14px 12px">Eiweiß, Fett und Kohlenhydrate sind freiwillig.</p>
    </form></main>
    <div class="bottom"><button class="primary" data-act="quickSave" data-meal="${ml}">Eintragen</button></div>
  </div>`;
}

function vScan(d, ml) {
  return `<div class="screen">
    <header class="top">${topBar('#/neu/' + d + '/' + ml, '')}<h1>Strichcode</h1><div class="sub">${meal(ml).name} · ${esc(dayLabel(d))}</div></header>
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

function vFoods() {
  const list = Object.values(view.foods).filter(f => !f.hidden && f.n).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return `<div class="screen">
    <header class="top">${topBar('#/bearbeiten', '')}<h1>Meine Lebensmittel</h1><div class="sub">Eigene, gescannte und schon gegessene</div></header>
    <main class="content">
      <a class="dashed" href="#/lebensmittel/neu">${I.plus} Neues Lebensmittel anlegen</a>
      ${list.length ? `<div class="card">${list.map(f => `<a class="row food" href="#/lebensmittel/${encodeURIComponent(f.id)}"><span class="listtext"><span class="fname">${f.fav ? '★ ' : ''}${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${nutLine(f)}</span></span><span class="chev">${I.chev}</span></a>`).join('')}</div>`
        : '<div class="card"><div class="empty">Noch nichts. Alles, was du einträgst, landet automatisch hier.</div></div>'}
    </main></div>`;
}
let foodDel = false;
function vFood(id, d, ml, ean) {
  const isNew = id === 'neu', f = isNew ? { name: d ? searchText.trim() : '', brand: '', n: ['', '', '', ''], unit: 'g', portions: [], ean } : foodAny(id);
  if (!f) return vMissing('#/lebensmittel');
  const back = isNew && d ? '#/neu/' + d + '/' + ml : (foodBack || '#/lebensmittel');
  const val = x => x === '' || x == null ? '' : fmtG(x);
  return `<div class="screen">
    <header class="top">${topBar(back, '')}<h1>${isNew ? 'Neues Lebensmittel' : 'Werte ändern'}</h1>${!isNew && f.src === 'bls' ? '<div class="sub">Aus dem BLS – deine Änderung gilt nur für dich</div>' : ''}</header>
    <main class="content"><form class="card" id="foodform" data-act="foodSave">
      <div class="field"><label for="fn">Name</label><input id="fn" name="name" value="${esc(f.name)}" autocomplete="off"></div>
      <div class="field"><label for="fb">Marke (freiwillig)</label><input id="fb" name="brand" value="${esc(f.brand || '')}" autocomplete="off"></div>
      <div class="field"><label>Werte je 100</label><div class="seg" style="padding:0"><button type="button" class="${f.unit !== 'ml' ? 'on' : ''}" data-act="unit" data-unit="g">Gramm</button><button type="button" class="${f.unit === 'ml' ? 'on' : ''}" data-act="unit" data-unit="ml">Milliliter</button></div><input type="hidden" name="unit" value="${f.unit === 'ml' ? 'ml' : 'g'}"></div>
      <div class="field four"><div><label for="fk">kcal</label><input id="fk" name="kcal" inputmode="decimal" value="${val(f.n[0])}"></div><div><label for="fp">Eiweiß g</label><input id="fp" name="p" inputmode="decimal" value="${val(f.n[1])}"></div><div><label for="ff">Fett g</label><input id="ff" name="f" inputmode="decimal" value="${val(f.n[2])}"></div><div><label for="fc">KH g</label><input id="fc" name="c" inputmode="decimal" value="${val(f.n[3])}"></div></div>
      <div class="field"><label for="fpo">Portionen, eine pro Zeile (z. B. „1 Scheibe = 45“)</label><textarea id="fpo" name="portions" rows="3">${esc((f.portions || []).map(p => p.n + ' = ' + fmtG(p.g)).join('\n'))}</textarea></div>
      <div class="field"><label for="fe">Strichcode (freiwillig)</label><input id="fe" name="ean" inputmode="numeric" value="${esc(f.ean || '')}" autocomplete="off"></div>
    </form>
    ${!isNew && view.foods[id] ? (foodDel ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="foodDelYes" data-id="${esc(id)}">Wirklich entfernen</button><button class="secondary" data-act="foodDelNo">Behalten</button></div>`
      : `<button class="smallbtn" data-act="foodDel">Aus „Meine Lebensmittel“ entfernen</button>`) : ''}
    </main>
    <div class="bottom"><button class="primary" data-act="foodSave" data-id="${esc(id)}" data-d="${d}" data-ml="${ml}">${isNew && d ? 'Speichern und eintragen' : 'Speichern'}</button></div>
  </div>`;
}
let foodBack = '';

function vHistory(d) {
  const p = person(), g = p.goals;
  const end = d > dkey() ? dkey() : d, days = Array.from({ length: 7 }, (_, i) => dadd(end, i - 6));
  const sums = days.map(k => ({ k, n: sumNut(dayEntries(k)), has: dayEntries(k).length > 0 }));
  const filled = sums.filter(s => s.has), avg = filled.length ? [0, 1, 2, 3].map(i => filled.reduce((a, s) => a + s.n[i], 0) / filled.length) : null;
  const max = Math.max(g.kcal * 1.2, ...sums.map(s => s.n[0])) || 1;
  const W = view.weight[p.id] || {}, wdays = Object.keys(W).sort().reverse().slice(0, 12);
  const todayW = W[dkey()];
  return `<div class="screen">
    <header class="top">${topBar('#/', 'Heute')}<h1>Verlauf</h1>
      <div class="daynav small"><a class="iconbtn" href="#/verlauf/${dadd(end, -7)}" aria-label="Woche davor">${I.back}</a><span class="sub">${dayShort(days[0])} – ${dayShort(days[6])}</span>
      ${end < dkey() ? `<a class="iconbtn" href="#/verlauf/${dadd(end, 7)}" aria-label="Woche danach">${I.fwd}</a>` : '<span class="iconbtn"></span>'}</div></header>
    <main class="content">
      <section class="card chartcard">
        <div class="chart" role="img" aria-label="Kalorien je Tag">
          <div class="goalline" style="bottom:${g.kcal / max * 100}%"><span>Ziel ${r0(g.kcal)}</span></div>
          ${sums.map(s => `<a class="col" href="${dayHref(s.k)}" aria-label="${esc(dayShort(s.k))}: ${r0(s.n[0])} kcal"><span class="val">${s.has ? r0(s.n[0]) : ''}</span><span class="barv ${s.n[0] > g.kcal ? 'over' : ''}" style="height:${s.n[0] / max * 100}%"></span></a>`).join('')}
        </div>
        <div class="chartlabels">${sums.map(s => `<span>${esc(dparse(s.k).toLocaleDateString('de-DE', { weekday: 'short' }))}</span>`).join('')}</div>
      </section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Durchschnitt (${filled.length} ${filled.length === 1 ? 'Tag' : 'Tage'} mit Einträgen)</span></div>
        <div class="card">${avg ? `<div class="nutgrid"><div><b>${r0(avg[0])}</b><span>kcal</span></div><div><b>${r0(avg[1])}</b><span>Eiweiß g</span></div><div><b>${r0(avg[2])}</b><span>Fett g</span></div><div><b>${r0(avg[3])}</b><span>KH g</span></div></div>` : '<div class="empty">Diese Woche noch nichts eingetragen</div>'}</div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Gewicht</span></div>
        <div class="card"><form class="addform plain inset" data-act="weight"><span class="wlabel">Heute</span><input id="kg" inputmode="decimal" placeholder="kg" value="${todayW ? esc(fmtG(todayW)) : ''}" autocomplete="off"><button class="textbtn strong">Speichern</button></form>
        ${wdays.map((k, i) => { const prev = wdays[i + 1], diff = prev ? W[k] - W[prev] : 0;
          return `<div class="row"><span class="label">${esc(dayLabel(k))}</span><span class="liststat">${prev && Math.abs(diff) >= 0.05 ? (diff > 0 ? '+' : '−') + fmtG(Math.abs(diff)) : ''}</span><span class="kcal">${fmtG(W[k])} kg</span></div>`; }).join('')}</div></section>
    </main>
    ${foot()}</div>`;
}

function vEdit() {
  const p = person(), g = p.goals, fromMacros = g.p * 4 + g.f * 9 + g.c * 4;
  return `<div class="screen">
    <header class="top">${topBar('#/', 'Heute')}<h1>Bearbeiten</h1></header>
    <main class="content">
      <section class="group"><div class="grouphead"><span class="grouptitle">Tagesziele für ${esc(p.name)}</span></div>
        <form class="card" data-act="goals" id="goalform">
          <div class="field"><label for="gk">Kalorien (kcal)</label><input id="gk" name="kcal" inputmode="numeric" value="${r0(g.kcal)}"></div>
          <div class="field three"><div><label for="gp">Eiweiß g</label><input id="gp" name="p" inputmode="numeric" value="${r0(g.p)}"></div><div><label for="gf">Fett g</label><input id="gf" name="f" inputmode="numeric" value="${r0(g.f)}"></div><div><label for="gc">KH g</label><input id="gc" name="c" inputmode="numeric" value="${r0(g.c)}"></div></div>
          <p class="hint" style="padding:0 14px 12px">Eiweiß, Fett und Kohlenhydrate ergeben zusammen etwa <b id="gsum">${r0(fromMacros)}</b> kcal.</p>
          <div class="btnrow"><button class="secondary">Ziele speichern</button></div>
        </form></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Lebensmittel</span></div>
        <div class="card"><a class="row" href="#/lebensmittel"><span class="label">Meine Lebensmittel und Favoriten</span><span class="chev">${I.chev}</span></a>
        <a class="row" href="#/lebensmittel/neu"><span class="label">Neues Lebensmittel anlegen</span><span class="chev">${I.chev}</span></a></div></section>
    </main>
    ${foot()}</div>`;
}

function vLogin() {
  const code = isStandalone() || (lsGet('verifier', null) && !lsGet('withRedirect', false));
  return `<div class="screen"><div class="login">
    <img src="apple-touch-icon.png?v=1" alt="" style="width:96px;height:96px;border-radius:22px">
    <h2 style="margin:0;font-size:26px">Nährwerte</h2>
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
    <p class="sub" style="max-width:320px">Jeder hat sein eigenes Tagebuch, eigene Ziele und eigenes Gewicht. Du kannst das später in den Einstellungen ändern.</p>
    <div class="seg" style="width:100%;max-width:340px;padding:0">${view.people.map(p => `<button data-act="who" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>
  </div></div>`;
}
function vSettings() {
  const pendingCode = lsGet('verifier', null) && !lsGet('withRedirect', false), conn = connected();
  return `<div class="screen">
    <header class="top">${topBar('#/', 'Heute', `<button class="iconbtn" data-act="refresh" aria-label="Aktualisieren">${I.refresh}</button>`)}<h1>Einstellungen</h1></header>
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
      <section class="group"><div class="grouphead"><span class="grouptitle">Sicherung</span></div>
        <div class="card"><div class="para">Dropbox hebt frühere Versionen von <b>naehrwerte.json</b> auf. Zusätzlich als Datei sichern:</div>
          <div class="btnrow"><button class="secondary" data-act="export">Exportieren</button></div></div></section>
      <section class="group"><div class="grouphead"><span class="grouptitle">Quellen</span></div>
        <div class="card"><div class="para">Lebensmittel: <b>Bundeslebensmittelschlüssel (BLS) 4.0</b>, Max Rubner-Institut, Lizenz CC BY 4.0 (DOI 10.25826/Data20251217-134202-0).<br>
          Markenprodukte: <b>Open Food Facts</b> (openfoodfacts.org), Datenbank unter Open Database License (ODbL).<br>
          Strichcode-Erkennung: ZXing (Apache-Lizenz 2.0).</div></div></section>
      <p class="hint" style="text-align:center">Version ${APP_VERSION}</p>
    </main></div>`;
}

let lastRouteKey = '';
function render() {
  const r = route(), key = JSON.stringify(r);
  if (r.v === 'scan' && key === lastRouteKey && $('#scanvideo')) { renderStatus(); return; } // Kamera nicht unterbrechen
  const sy = key === lastRouteKey ? window.scrollY : 0;
  if (r.v !== 'scan') stopScan();
  const html = !connected() ? vLogin() : !person() ? vWho()
    : r.v === 'add' ? vAdd(r.d, r.ml) : r.v === 'amount' ? vAmount(r.d, r.ml, r.food) : r.v === 'entry' ? entryView(r)
    : r.v === 'quick' ? vQuick(r.d, r.ml) : r.v === 'scan' ? vScan(r.d, r.ml) : r.v === 'foods' ? vFoods() : r.v === 'food' ? vFood(r.id, r.d, r.ml, r.ean)
    : r.v === 'history' ? vHistory(r.d) : r.v === 'edit' ? vEdit() : r.v === 'settings' ? vSettings() : vDay(r.d);
  $('#app').innerHTML = html;
  renderStatus();
  window.scrollTo(0, sy);
  if (r.v === 'scan' && connected() && person() && key !== lastRouteKey && !scanBusy) startScan();
  lastRouteKey = key;
}
function entryView(r) {
  const e = dayEntries(r.d).find(x => x.id === r.id);
  if (!e) return vMissing(dayHref(r.d));
  if (e.g == null) return vQuickEdit(r.d, e);
  return vAmount(r.d, e.meal, e.food, e);
}
function vQuickEdit(d, e) {
  return `<div class="screen">
    <header class="top">${topBar(dayHref(d), '')}<h1>Schnelleintrag</h1><div class="sub">${esc(dayLabel(d))}</div></header>
    <main class="content"><form class="card" id="quickform">
      <div class="field"><label for="qn">Was war es?</label><input id="qn" name="name" value="${esc(e.name)}" autocomplete="off"></div>
      <div class="field"><label for="qk">Kalorien (kcal)</label><input id="qk" name="kcal" inputmode="decimal" value="${esc(fmtG(e.n[0]))}"></div>
      <div class="field three"><div><label for="qp">Eiweiß g</label><input id="qp" name="p" inputmode="decimal" value="${esc(fmtG(e.n[1]))}"></div><div><label for="qf">Fett g</label><input id="qf" name="f" inputmode="decimal" value="${esc(fmtG(e.n[2]))}"></div><div><label for="qc">KH g</label><input id="qc" name="c" inputmode="decimal" value="${esc(fmtG(e.n[3]))}"></div></div>
    </form>
    <section class="group"><div class="grouphead"><span class="grouptitle">Mahlzeit</span></div>
      <div class="seg4">${MEALS.map(m => `<button class="${m.id === (amountMeal || e.meal) ? 'on' : ''}" data-act="pickMeal" data-meal="${m.id}">${m.name}</button>`).join('')}</div></section></main>
    <div class="bottom"><button class="primary" data-act="quickUpdate" data-id="${esc(e.id)}">Speichern</button>
      ${delAsk ? `<div class="btnrow" style="padding:0"><button class="secondary danger" data-act="delYes" data-id="${esc(e.id)}">Wirklich löschen</button><button class="secondary" data-act="delNo">Behalten</button></div>` : `<button class="smallbtn" data-act="delAsk">Eintrag löschen</button>`}</div>
  </div>`;
}
let amountMeal = null;

/* ---------- Bedienung ---------- */
function readForm(f) { return Object.fromEntries(new FormData(f).entries()); }
function addEntryFor(d, ml, f, g) {
  const e = { id: uid(), meal: ml, food: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), g, n: f.n.map(Number) };
  commit({ t: 'add', p: who(), day: d, e, copy: view.foods[f.id] ? null : foodCopy(f) }, true);
}
function gramsNow() { const i = $('#grams'); return i ? num(i.value) : 0; }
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
  const old = isNew ? null : foodAny(id);
  const f = { id: isNew ? 'f-' + uid() : id, name: v.name.trim(), brand: v.brand.trim(), ean: v.ean.replace(/\D/g, ''), unit: v.unit === 'ml' ? 'ml' : 'g',
    n: [num(v.kcal), num(v.p), num(v.f), num(v.c)], portions: parsePortions(v.portions), src: old ? old.src : 'eigen' };
  if (!f.brand) delete f.brand; if (!f.ean) delete f.ean;
  commit({ t: 'food', f }, true);
  delete offCache[f.id];
  if (isNew && btn.dataset.d) { searchText = ''; location.hash = `#/menge/${btn.dataset.d}/${btn.dataset.ml}/${encodeURIComponent(f.id)}`; }
  else { toast('Gespeichert'); location.hash = foodBack || '#/lebensmittel'; }
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, r = route();
  if (a === 'login') { if (!rememberLogin(!isStandalone())) { e.preventDefault(); toast('Einen Moment …'); } return; }
  if (b.tagName === 'INPUT' || b.tagName === 'FORM' || ['code', 'search', 'ean', 'weight', 'goals', 'quick'].includes(a)) return;
  e.preventDefault();
  switch (a) {
    case 'refresh': sync(true); break;
    case 'logout': logout(); break;
    case 'who': lsSet('who', id); render(); break;
    case 'setG': { amountVal = num(b.dataset.g); const i = $('#grams'); if (i) { i.value = fmtG(amountVal); updatePreview(); } break; }
    case 'pickMeal': amountVal = $('#grams') ? gramsNow() : amountVal; amountMeal = b.dataset.meal; document.querySelectorAll('[data-act="pickMeal"]').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'addEntry': {
      const f = foodAny(id), g = gramsNow(); if (!f) break;
      if (!(g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      const ml = amountMeal || r.ml;
      addEntryFor(r.d, ml, f, g); searchText = ''; offRes = null;
      toast(`${f.name}: ${r0(f.n[0] * g / 100)} kcal eingetragen`); location.hash = dayHref(r.d); break;
    }
    case 'saveEntry': {
      const g = gramsNow(); if (!(g > 0)) { toast('Bitte eine Menge eingeben'); break; }
      commit({ t: 'set', p: who(), day: r.d, id, patch: { g, meal: amountMeal || b.dataset.meal } }, true);
      const f = view.foods[(dayEntries(r.d).find(x => x.id === id) || {}).food]; if (f) f.lastG = g;
      location.hash = dayHref(r.d); break;
    }
    case 'delAsk': amountVal = $('#grams') ? gramsNow() : amountVal; delAsk = true; render(); break;
    case 'delNo': delAsk = false; render(); break;
    case 'delYes': delAsk = false; commit({ t: 'del', p: who(), day: r.d, id }, true); toast('Gelöscht'); location.hash = dayHref(r.d); break;
    case 'fav': {
      const f = foodAny(id); if (!f) break; const on = !(view.foods[id] && view.foods[id].fav);
      amountVal = gramsNow() || amountVal;
      commit({ t: 'fav', id, on, copy: foodCopy(f) }); toast(on ? 'Als Favorit gemerkt' : 'Kein Favorit mehr'); break;
    }
    case 'likeYesterday': {
      const ml = b.dataset.meal, ys = dayEntries(dadd(r.d, -1)).filter(x => x.meal === ml);
      ys.forEach(x => commit({ t: 'add', p: who(), day: r.d, e: { ...clone(x), id: uid() } }, true));
      render(); toast(`${ys.length} ${ys.length === 1 ? 'Eintrag' : 'Einträge'} von gestern übernommen`); break;
    }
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
      const n = [kcal, num(v.p), num(v.f), num(v.c)], name = v.name.trim() || 'Schnelleintrag';
      if (a === 'quickSave') commit({ t: 'add', p: who(), day: r.d, e: { id: uid(), meal: amountMeal || b.dataset.meal, food: null, name, g: null, n } }, true);
      else commit({ t: 'set', p: who(), day: r.d, id, patch: { name, n, meal: amountMeal || (dayEntries(r.d).find(x => x.id === id) || {}).meal } }, true);
      location.hash = dayHref(r.d); break;
    }
    case 'unit': { const f = $('#foodform'); f.querySelector('[name="unit"]').value = b.dataset.unit; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); break; }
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
function updatePreview() { const i = $('#grams'), p = $('#preview'); if (i && p) p.innerHTML = amountPreview({ n: JSON.parse(i.dataset.n) }, num(i.value)); }
let searchT = null;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { searchText = t.value; offErr = ''; clearTimeout(searchT); searchT = setTimeout(refreshResults, 120); }
  if (t.id === 'grams') { amountVal = num(t.value); updatePreview(); }
  if (t.closest('#goalform')) { const v = readForm($('#goalform')), s = $('#gsum'); if (s) s.textContent = r0(num(v.p) * 4 + num(v.f) * 9 + num(v.c) * 4); }
});
document.addEventListener('submit', async e => {
  const f = e.target, a = f.dataset.act; e.preventDefault();
  if (a === 'search') { const i = $('#q'); if (i) i.blur(); return; }
  if (a === 'ean') { const v = f.querySelector('input').value.replace(/\D/g, ''); if (v.length < 6) { toast('Bitte die Nummer unter dem Strichcode eintippen'); return; } stopScan(); lookupEan(v); return; }
  if (a === 'weight') {
    const v = num(f.querySelector('input').value);
    if (v && (v < 20 || v > 400)) { toast('Bitte das Gewicht in kg eingeben'); return; }
    commit({ t: 'weight', p: who(), day: dkey(), kg: v ? Math.round(v * 10) / 10 : 0 }); toast(v ? 'Gewicht gespeichert' : 'Gewicht entfernt'); return;
  }
  if (a === 'goals') {
    const v = readForm(f), kcal = num(v.kcal); if (!(kcal > 0)) { toast('Bitte ein Kalorienziel eingeben'); return; }
    commit({ t: 'goals', p: who(), goals: { kcal, p: num(v.p), f: num(v.f), c: num(v.c) } }, true); toast('Ziele gespeichert'); location.hash = '#/'; return;
  }
  if (a === 'quick') { const b = $('[data-act="quickSave"]'); if (b) b.click(); return; }
  if (a === 'foodSave') { const b = $('.bottom [data-act="foodSave"]'); if (b) saveFood(b); return; }
  if (a === 'code') {
    const v = f.querySelector('input').value; if (!v.trim()) return;
    try { await finishLogin(v); toast('Mit Dropbox verbunden'); location.hash = '#/'; render(); sync(); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'grams') { e.preventDefault(); const b = $('.bottom .primary'); if (b) b.click(); }
});

/* ---------- Start ---------- */
async function checkUpdate() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (j.v > APP_VERSION && !typing()) location.replace(location.pathname + '?u=' + j.v + location.hash);
  } catch (e) {}
}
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
  sync(); checkUpdate();
  if (connected()) setTimeout(() => loadBls().catch(() => {}), 1500); // vorab laden, damit die Suche sofort antwortet
}
let lastDay = dkey();
window.addEventListener('hashchange', () => {
  const r = route();
  if (r.v !== 'amount' && r.v !== 'entry' && r.v !== 'quick') { amountVal = null; amountMeal = null; }
  if (r.v === 'amount' || r.v === 'entry' || r.v === 'quick') { if (lastRouteKey && JSON.parse(lastRouteKey).v !== r.v) { amountVal = null; amountMeal = null; } }
  if (r.v !== 'food') foodDel = false;
  if (r.v === 'foods' || r.v === 'amount' || r.v === 'entry') foodBack = location.hash;
  delAsk = false; scanBusy = false;
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { sync(); checkUpdate(); if (dkey() !== lastDay) { lastDay = dkey(); if (route().v === 'day' && !typing()) render(); } }
  else stopScan();
});
window.addEventListener('online', () => sync());
setInterval(() => { if (document.visibilityState === 'visible' && connected() && !typing()) sync(); }, 30000);
boot();
