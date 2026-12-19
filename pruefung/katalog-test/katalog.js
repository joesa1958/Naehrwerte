'use strict';
/* GutEssen · Anbindung an den Lebensmittelbestand aus GutEssen Data (gutessen-fooddb v1), ab V59.
   Ort: Dropbox-App-Ordner /gutessen-daten/ (current.json zeigt auf die gültige Ausgabe). Nur lesend.
   Standardmäßig an. Abschalten in den Einstellungen (oder Adresse mit ?katalog=aus). ?katalog=test liest den Testbestand.
   Ist kein Bestand erreichbar und nichts im Gerätespeicher, arbeitet die App wie V58 (Open Food Facts online).
   Übernahme ins Tagebuch nur mit FoodDB.usable(); prüfpflichtige Treffer laufen über die Prüfansicht und FoodDB.confirm(). */
const KAT_KEY = 'integration58.katalog', KAT_BASE = '/gutessen-daten/', KAT_TEST_BASE = '/gutessen-daten-test/';
(() => {
  try {
    const v = new URLSearchParams(location.search).get('katalog');
    if (v === 'test') localStorage.setItem(KAT_KEY, KAT_TEST_BASE);
    if (v === 'aus') localStorage.setItem(KAT_KEY, 'aus');
    if (v === 'an') localStorage.removeItem(KAT_KEY);
  } catch (e) {}
})();
function katMode() { try { const v = localStorage.getItem(KAT_KEY); return v === 'aus' ? 'aus' : v === KAT_TEST_BASE ? 'test' : 'an'; } catch (e) { return 'an'; } }
/* katState: '' = noch nicht geprüft, 'opening', 'ready', 'unavailable' (kein Bestand erreichbar → App wie V58). */
let katState = '', katOpened = 0;
function katalogAktiv() {
  if (katMode() === 'aus' || typeof FoodDB === 'undefined') return false;
  if (typeof connected === 'function' && !connected()) return false;
  if (!katState) katStart();
  return katState !== 'unavailable';
}
/* Zeiger lesen (beim ersten Bedarf, nach Rückkehr in die App spätestens stündlich). Neue Ausgaben werden so automatisch erkannt. */
function katStart() {
  if (katState === 'opening') return;
  const before = katState; katState = before === 'ready' ? 'ready' : 'opening';
  katClient().open().then(() => { katState = 'ready'; }, () => { katState = 'unavailable'; })
    .finally(() => { katOpened = Date.now(); if (katState !== before || route().v === 'settings') katRefresh(); });
}
function katRefresh() {
  try { if (route().v === 'add' && searchText.trim()) { katRes = null; refreshResults(); } else if (route().v === 'settings') render(); } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && katMode() !== 'aus' && katState && katState !== 'opening' && Date.now() - katOpened > 3600e3) katStart();
});
window.addEventListener('online', () => { if (katState === 'unavailable' || (katDb && katDb.offline)) katStart(); });
let katDb = null, katRes = null, katT = null, katReview = null;
const katInfo = {}, katBlocked = new Set(), katShown = new Map(); // katInfo: Herkunft/Qualität je App-ID (nur Anzeige); katBlocked: GTIN mit Prüfpflicht (sperrt den OFF-Rückfall); katShown: angezeigte Treffer je Katalog-ID@Ausgabe
/* Testbestand: feste Liste möglicher Ablageorte (keine freie Eingabe). Der erste mit current.json gilt. */
const KAT_TEST_ROOTS = ['/gutessen-daten-test/', '/GutEssen-Testexport-2026-12-18.1/gutessen-daten-test/', '/gutessen-daten-test/gutessen-daten-test/'];
let katRoot = null;
function katReader(read) {
  const map = (root, p) => root + p.slice(KAT_TEST_BASE.length);
  return async p => {
    if (!katRoot) {
      for (const root of KAT_TEST_ROOTS) { const cur = await read(map(root, KAT_TEST_BASE + 'current.json')); if (cur != null) { katRoot = root; break; } }
      if (!katRoot) return null;
    }
    return read(map(katRoot, p));
  };
}
function katClient() {
  if (!katDb) {
    const test = katMode() === 'test', read = FoodDB.dropboxReader(accessToken);
    katDb = FoodDB.create({ base: test ? KAT_TEST_BASE : KAT_BASE, read: test ? katReader(read) : read,
      store: typeof caches !== 'undefined' ? FoodDB.cacheStore(test ? 'gutessen-fooddb-test' : 'gutessen-fooddb') : FoodDB.memoryStore() });
  }
  return katDb;
}
/* Saubere Kopie im bisherigen OFF/BLS-Format: Katalogfelder landen nie im Tagebuch. */
function katClean(f) {
  const c = { id: f.id, name: f.name, brand: f.brand || '', n: f.n.slice(), unit: f.unit, portions: (f.portions || []).slice(), src: f.src === 'bls' ? 'bls' : 'off' };
  if (f.ean) c.ean = f.ean; if (f.asOf) c.asOf = f.asOf;
  return c;
}
function katRemember(f) {
  katInfo[f.id] = { q: f.catalog.q || {}, lic: f.catalog.lic, release: f.release, src: f.src, srcId: f.catalog.id.split(':')[1], confirmed: !!f.catalog.confirmed };
  if (FoodDB.needsReview(f) && f.catalog.gtin) katBlocked.add(f.catalog.gtin);
}
const katLocal = f => f.src === 'bls' && typeof BLS !== 'undefined' && BLS && BLS.byId['bls-' + f.catalog.id.split(':')[1]];
/* Treffer öffnen: übernehmbar → bisherige Mengenseite; sonst Prüfansicht. Nie mit einem anderen Lebensmittel. */
async function katOpen(hit, d, ml) {
  let f;
  try { f = await katClient().full(hit); }
  catch (e) { toast(e.message); if (e.code === 'stale') { katRes = null; refreshResults(); } return false; }
  if (!f || f.catalog.id !== hit.catalog.id) { toast('Der Lebensmittelbestand wurde aktualisiert. Bitte neu suchen.'); return false; }
  katRemember(f); katReview = null;
  if (katLocal(f)) { location.hash = `#/menge/${d}/${ml}/${encodeURIComponent('bls-' + f.catalog.id.split(':')[1])}`; return true; }
  if (FoodDB.usable(f)) { offCache[f.id] = katClean(f); location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(f.id)}`; return true; }
  katReview = { f, d, ml, unit: f.catalog.q.s === 'basis_unclear' ? null : FoodDB.unitOf(f.unit), ok: false };
  location.hash = `#/katalog/${d}/${ml}/${encodeURIComponent(f.id)}`;
  return true;
}
/* Barcode: zuerst eigene (macht lookupEan), dann Bestand. true = erledigt, false = OFF-Rückfall erlaubt. */
async function katalogBarcode(ean, d, ml) {
  if (!katalogAktiv()) return false;
  let hits;
  try { hits = await katClient().barcode(ean); } catch (e) { return katBlocked.has(FoodDB.gtin14(ean)) ? (toast('Lebensmittelbestand nicht erreichbar'), true) : false; }
  if (!hits.length) return false;
  const f = hits.find(FoodDB.usable) || hits[0];
  if (!await katOpen(f, d, ml)) scanBusy = false; // Fehler gemeldet, Scanner bleibt bereit; kein Rückfall um die Prüfung herum
  return true;
}
const katNut = f => (f.unit ? `${f.n[0] == null ? '–' : r0(f.n[0])} kcal · Zu ${f.n[4] == null ? '–' : fmtG(f.n[4])} · Ew ${f.n[1] == null ? '–' : fmtG(f.n[1])} je 100 ${f.unit}` : 'Bezugsbasis unbekannt') + (f.src === 'bls' ? ' · BLS' : '');
function katRow(f) {
  const note = FoodDB.qualityNote(f), key = f.catalog.id + '@' + f.release;
  if (katShown.size > 500) katShown.clear(); katShown.set(key, f);
  return `<button class="row food estrow" data-act="katPick" data-k="${esc(key)}"><span class="listtext"><span class="fname">${esc(f.name)}${f.brand ? ` <span class="brand">${esc(f.brand)}</span>` : ''}</span><span class="liststat">${esc(katNut(f))}${note ? ` · <span class="katnote">${esc(note)}</span>` : ''}</span></span><span class="chev">${I.chev}</span></button>`;
}
function katSearch(q) {
  clearTimeout(katT);
  katRes = { q, busy: true, list: null, err: '' };
  katT = setTimeout(async () => {
    try {
      const list = await katClient().search(q);
      const mine = Object.values(view.foods).filter(f => !f.hidden);
      // Ein Treffer je Produkt: eigene Lebensmittel (auch korrigierte) gehen vor, BLS-Einträge, die oben schon stehen, entfallen
      const blsShown = new Set(typeof searchBls === 'function' && BLS ? searchBls(q).map(f => f.id) : []);
      const shown = FoodDB.dedupe(mine, list).filter(f => !mine.includes(f) && !(katLocal(f) && blsShown.has('bls-' + f.catalog.id.split(':')[1])));
      list.forEach(f => { if (FoodDB.needsReview(f) && f.catalog.gtin) katBlocked.add(f.catalog.gtin); });
      const hint = [list.dropped && list.dropped.length ? 'Ohne „' + list.dropped.join(' ') + '“ gefunden.' : '', list.split && list.split.length ? 'Gesucht als „' + list.split.join(', ') + '“.' : '', list.fuzzy ? 'Ähnliche Schreibweise: ' + list.similar.join(', ') + '.' : '', FoodDB.searchHint(list)].filter(Boolean).join(' ');
      if (katRes && katRes.q === q) katRes = { q, busy: false, list: shown, hint, err: '' };
    } catch (e) { if (katRes && katRes.q === q) katRes = { q, busy: false, list: null, err: e.message }; }
    if (searchText.trim() === q) refreshResults();
  }, 250);
}
/* Ersetzt im Testpfad den Abschnitt „Markenprodukte (Open Food Facts)“. OFF online bleibt als Rückfall per Taste. */
function katalogSection(q, d, ml) {
  if (q.length >= 1 && (!katRes || katRes.q !== q)) katSearch(q);
  const r = katRes && katRes.q === q ? katRes : { busy: true };
  const db = katDb, note = !db || !db.release ? '' : db.offline || (db.lastError && db.lastError.code === 'offline') ? `<p class="hint">Ohne Verbindung: Stand ${esc(db.release)} aus dem Gerätespeicher.</p>`
    : db.lastError ? `<p class="hint">Neue Ausgabe nicht übernommen: ${esc(db.lastError.message)} Es gilt weiter ${esc(db.release)}.</p>` : '';
  const own = new Set(Object.values(view.foods).filter(f => !f.hidden).map(f => FoodDB.gtin14(f.ean)).filter(Boolean)); // eigene Lebensmittel gehen vor
  if (r.list) r.list = r.list.filter(k => !own.has(FoodDB.gtin14(k.ean)));
  const offList = offRes && offRes.q === q ? offRes.list.filter(f => !katBlocked.has(FoodDB.gtin14(f.ean)) && !(r.list || []).some(k => FoodDB.gtin14(k.ean) === FoodDB.gtin14(f.ean))) : null;
  return `<section class="group"><div class="grouphead"><span class="grouptitle">${katMode() === 'test' ? 'Lebensmittelbestand (Test)' : 'Weitere Lebensmittel und Markenprodukte'}</span></div>
    ${r.busy ? '<div class="card"><div class="empty"><span class="spinner"></span> Suche im Lebensmittelbestand …</div></div>'
      : r.err ? `<div class="card"><div class="empty">${esc(r.err)}</div></div>`
      : r.list.length ? `<div class="card">${r.list.map(katRow).join('')}</div>` : '<div class="card"><div class="empty">Kein Produkt gefunden</div></div>'}
    ${r.hint ? `<p class="hint">${esc(r.hint)}</p>` : ''}${note}
    ${offList ? (offList.length ? `<div class="card">${offList.map(f => foodRow(f, d, ml)).join('')}</div>` : '')
      : offBusy && offQ === q ? '<div class="card"><div class="empty"><span class="spinner"></span> Suche bei Open Food Facts …</div></div>'
      : q.length >= 3 ? `<button class="dashed" data-act="offSearch">${I.search} Zusätzlich bei Open Food Facts suchen</button>` : ''}
    ${offErr ? `<p class="hint">${esc(offErr)}</p>` : ''}</section>`;
}
/* Einstellungen: Stand des Lebensmittelbestands, Schalter, Prüfung auf neue Ausgabe. */
function katalogSettings() {
  const mode = katMode();
  if (mode !== 'aus' && !katState && typeof FoodDB !== 'undefined' && connected()) katStart();
  const db = katDb, m = db && db.manifest, c = (m && m.counts) || {};
  const when = db && db.checked ? new Date(db.checked).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const state = mode === 'aus' ? 'Ausgeschaltet. Die Suche nutzt BLS und Open Food Facts online wie bisher.'
    : !connected() ? 'Nach der Dropbox-Anmeldung verfügbar.'
    : katState === 'opening' || !katState ? 'Wird geprüft …'
    : katState === 'unavailable' || !m ? `Nicht erreichbar${db && db.lastError ? ': ' + esc(db.lastError.message) : ''}. Die Suche nutzt Open Food Facts online.`
    : `<b>Stand ${esc(m.release)}</b> · ${Number(c.records || 0).toLocaleString('de-DE')} Lebensmittel${c.gtins ? ' · ' + Number(c.gtins).toLocaleString('de-DE') + ' Strichcodes' : ''}`
      + `${db.offline ? ' · ohne Verbindung, aus dem Gerätespeicher' : when ? ' · zuletzt geprüft ' + esc(when) : ''}${mode === 'test' ? ' · TESTBESTAND' : ''}`;
  return `<section class="group"><div class="grouphead"><span class="grouptitle">Lebensmittelbestand</span></div>
    <div class="card"><div class="para">${state}</div>
      <div class="para" style="padding-top:0">Aus GutEssen Data, in eurer Dropbox unter <b>Apps › Wohnmobil-Checkliste › gutessen-daten</b>. Nur lesend. Eigene Lebensmittel und Korrekturen bleiben in naehrwerte.json und gehen immer vor.</div>
      <div class="btnrow">${mode === 'aus' ? '<button class="secondary" data-act="katOn">Einschalten</button>'
        : `<button class="secondary" data-act="katCheck">Auf neuen Stand prüfen</button><button class="secondary" data-act="katOff">Ausschalten</button>`}</div></div></section>`;
}
const KAT_N = ['kcal', 'Eiweiß g', 'Fett g', 'Kohlenhydrate g', 'davon Zucker g', 'Ballaststoffe g', 'Salz g', 'Wasser g'];
const KAT_REASON = { basis_unclear: 'Bei diesem Produkt ist nicht belegt, ob sich die Werte auf 100 g oder 100 ml beziehen.', conflict: 'Die Quelle enthält widersprüchliche Angaben. Strittige Werte sind leer.' };
/* Prüfansicht: Bezugsbasis wählen (keine Vorauswahl bei unbekannter Basis), Werte eingeben oder bestätigen, ausdrücklich bestätigen. */
function vKatalog(r) {
  const k = katReview;
  if (!k || k.f.id !== r.id) return vMissing('#/neu/' + r.d + '/' + r.ml);
  const f = k.f, q = f.catalog.q || {}, raw = f.catalog.raw;
  const reason = KAT_REASON[q.s] || (f.n[0] == null ? 'Die Quelle enthält keine Kalorienangabe.' : 'Bitte Werte prüfen.');
  return `<div class="screen">
    <header class="top">${topBar('#/neu/' + r.d + '/' + r.ml)}<h1 class="foodtitle">${esc(f.name)}</h1><div class="sub">${esc(f.brand || '')} · ${f.src === 'bls' ? 'BLS' : 'Open Food Facts'} · Werte prüfen</div></header>
    <main class="content"><form class="card" id="katform">
      <p class="para">${esc(reason)}${f.catalog.refRaw ? ' Quelle: „' + esc(f.catalog.refRaw) + '“.' : ''} Bitte mit der Packung vergleichen.</p>
      <div class="field"><label>Werte gelten</label><div class="seg3" role="radiogroup">${['g', 'ml'].map(u => `<button type="button" role="radio" aria-checked="${k.unit === u}" class="${k.unit === u ? 'on' : ''}" data-act="katUnit" data-u="${u}">je 100 ${u}</button>`).join('')}</div></div>
      <div class="field katlist">${KAT_N.map((label, j) => `<div class="katrow"><div class="katlbl"><label for="kat${j}">${label}</label>${raw && raw[j] != null && raw[j] !== f.n[j] ? `<span class="liststat">Quelle: ${esc(editNumber(raw[j]))}</span>` : ''}</div><input id="kat${j}" class="katN" inputmode="decimal" value="${esc(editNumber(f.n[j]))}" autocomplete="off"></div>`).join('')}</div>
      <label class="field katcheck"><input type="checkbox" id="katok" ${k.ok ? 'checked' : ''}><span>Bezugsbasis und Werte mit der Packung geprüft</span></label>
      <p class="hint" style="padding:0 14px 12px">Leere Felder bleiben unbekannt und zählen nicht als 0. Die Angaben gelten nur für euch, der Lebensmittelbestand bleibt unverändert.</p>
    </form></main>
    <div class="bottom"><button class="primary" data-act="katConfirm">Übernehmen</button></div></div>`;
}
/* Kleiner Hinweis auf der Mengenseite: Qualität, kcal aus kJ, Quelle mit Link und Lizenz getrennt. */
function katalogNote(id) {
  const k = katInfo[id]; if (!k) return '';
  const status = k.confirmed ? 'von euch bestätigt' : k.q.s === 'ok' ? 'geprüft' : k.q.s === 'unchecked' ? 'ungeprüft' : '';
  const kj = (k.q.f || []).includes('kcal_from_kj') ? 'kcal aus kJ umgerechnet' : '';
  const src = k.src === 'bls' ? '<a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener">BLS 4.0</a> (CC BY 4.0)'
    : `<a href="https://world.openfoodfacts.org/product/${encodeURIComponent(k.srcId)}" target="_blank" rel="noopener">Open Food Facts</a> (ODbL)`;
  return `<div class="sub katnote">${[status, kj].filter(Boolean).map(esc).join(' · ')}${status || kj ? ' · ' : ''}${src} · Bestand ${esc(k.release || '')}</div>`;
}
function katReadForm() {
  const n = KAT_N.map((_, j) => { const v = decimal($('#kat' + j)?.value ?? ''); return v; });
  return { n, ok: !!$('#katok')?.checked };
}
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-act^="kat"]'); if (!b) return;
  const r = route();
  if (b.dataset.act === 'katOn' || b.dataset.act === 'katOff') {
    try { if (b.dataset.act === 'katOff') localStorage.setItem(KAT_KEY, 'aus'); else localStorage.removeItem(KAT_KEY); } catch (err) {}
    katDb = null; katState = ''; katRes = null; render(); return;
  }
  if (b.dataset.act === 'katCheck') { katStart(); render(); return; }
  if (b.dataset.act === 'katPick') { const f = katShown.get(b.dataset.k); if (f) await katOpen(f, r.d, r.ml); } // genau der angezeigte Treffer
  if (b.dataset.act === 'katUnit' && katReview) {
    katReview.unit = b.dataset.u;
    document.querySelectorAll('[data-act="katUnit"]').forEach(x => { const on = x.dataset.u === katReview.unit; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  }
  if (b.dataset.act === 'katConfirm' && katReview) {
    const { n, ok } = katReadForm();
    if (n.some(v => Number.isNaN(v))) { toast('Bitte nur Zahlen eingeben'); return; }
    try {
      const c = FoodDB.confirm(katReview.f, { unit: katReview.unit, n, confirmed: ok });
      katRemember(c); katInfo[c.id].confirmed = true;
      offCache[c.id] = katClean(c);
      const { d, ml } = katReview; katReview = null;
      location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(c.id)}`;
    } catch (err) { toast(err.message); }
  }
});
