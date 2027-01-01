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
let katState = '', katOpened = 0, katOpening = null, katGen = 0;
/* V63: Rückmeldung der manuellen Prüfung („Auf neuen Stand prüfen“): phase 'run' | 'same' | 'new' | 'error', text, at. */
let katManual = null;
function katalogAktiv() {
  if (katMode() === 'aus' || typeof FoodDB === 'undefined') return false;
  if (typeof connected === 'function' && !connected()) return false;
  if (!katState) katStart();
  return katState !== 'unavailable';
}
/* Zeiger lesen (beim ersten Bedarf, nach Rückkehr in die App spätestens stündlich). Neue Ausgaben werden so automatisch erkannt.
   Gibt die laufende Prüfung als Promise zurück. katGen verhindert, dass eine Prüfung nach Aus-/Einschalten noch den Zustand setzt. */
function katStart() {
  if (katOpening) return katOpening;
  const before = katState, gen = katGen; katState = before === 'ready' ? 'ready' : 'opening';
  return katOpening = katClient().open().then(() => { if (gen === katGen) katState = 'ready'; }, () => { if (gen === katGen) katState = 'unavailable'; })
    .finally(() => { if (gen !== katGen) return; katOpening = null; katOpened = Date.now(); if (katState !== before || route().v === 'settings') katRefresh(); });
}
/* V63: Manuelle Prüfung mit sichtbarem Beginn, Ergebnis und Fehler. Doppeltes Tippen startet keine zweite Prüfung. */
async function katCheckNow() {
  if (katManual && katManual.phase === 'run') return;
  const gen = katGen, prev = katDb && katDb.manifest ? katDb.manifest.release : null;
  katManual = { phase: 'run', text: 'Prüfe auf neuen Stand …' };
  if (route().v === 'settings') render();
  await katStart();
  if (gen !== katGen) return; // inzwischen aus- oder eingeschaltet
  const db = katDb, m = db && db.manifest, err = db && db.lastError, at = Date.now();
  const why = err ? String(err.message || err).replace(/[.\s]+$/, '') : 'Lebensmittelbestand nicht erreichbar';
  if (katState !== 'ready' || !m) katManual = { phase: 'error', at, text: `Prüfung fehlgeschlagen: ${why}. Die Suche nutzt Open Food Facts online.` };
  else if (err) katManual = { phase: 'error', at, text: `Prüfung fehlgeschlagen: ${why}. Weiter gilt Stand ${m.release}.` };
  else if (!prev || m.release !== prev) { katManual = { phase: 'new', at, text: prev ? `Neuer Stand ${m.release} übernommen (vorher ${prev}).` : `Stand ${m.release} geladen.` }; katRes = null; }
  else katManual = { phase: 'same', at, text: `Kein neuer Stand. ${m.release} ist aktuell.` };
  if (typeof toast === 'function') toast(katManual.phase === 'error' ? 'Prüfung fehlgeschlagen' : katManual.phase === 'new' ? 'Neuer Stand übernommen' : 'Lebensmittelbestand ist aktuell');
  if (route().v === 'settings') render();
}
function katRefresh() {
  try { if (route().v === 'add' && searchText.trim()) { katRes = null; refreshResults(); } else if (route().v === 'settings') render(); } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && katMode() !== 'aus' && katState && katState !== 'opening' && Date.now() - katOpened > 3600e3) katStart();
});
window.addEventListener('online', () => { if (katState === 'unavailable' || (katDb && katDb.offline)) katStart(); });
let katDb = null, katRes = null, katT = null, katReview = null;
const katInfo = {}, katBlocked = new Set(), katShown = new Map(), katChecked = new Set(), katStale = new Set(); // katInfo: Herkunft/Qualität je App-ID (nur Anzeige); katBlocked: GTIN mit Prüfpflicht (sperrt den OFF-Rückfall); katShown: angezeigte Treffer je Katalog-ID@Ausgabe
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
async function katOpen(hit, d, ml, { reassess = false } = {}) {
  let f;
  try { f = await katClient().full(hit); }
  catch (e) { toast(e.message); if (e.code === 'stale') { katRes = null; refreshResults(); } return false; }
  if (!f || f.catalog.id !== hit.catalog.id) { toast('Der Lebensmittelbestand wurde aktualisiert. Bitte neu suchen.'); return false; }
  katRemember(f); katReview = null;
  if (katLocal(f)) { location.hash = `#/menge/${d}/${ml}/${encodeURIComponent('bls-' + f.catalog.id.split(':')[1])}`; return true; }
  if (FoodDB.usable(f)) { offCache[f.id] = katClean(f); location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(f.id)}`; return true; }
  // Von dieser Person schon bewusst übernommen und Angaben unverändert: keine erneute Warnung
  const own = view.foods[f.id], acc = own && !own.hidden && own.katAccept && own.katAccept[who()];
  if (acc && acc.fp === FoodDB.fingerprint(f)) { katInfo[f.id].accepted = true; location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(f.id)}`; return true; }
  const pg = own && own.lastG || (f.portions && f.portions[0] && f.portions[0].g) || 100;
  katReview = { f, d, ml, unit: f.catalog.q.s === 'basis_unclear' ? null : FoodDB.unitOf(f.unit), ok: false, fix: false, amt: pg, vals: null, reassess };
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
  const note = f.changed ? 'Angaben geändert – neu bewerten' : FoodDB.qualityNote(f), key = f.catalog.id + '@' + f.release;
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
      // Bewusst übernommene Abweichung, Angaben im Bestand inzwischen geändert: Treffer wieder zeigen (neu bewerten). Eigene Korrekturen gehen immer vor.
      const changed = new Set(list.filter(f => { const o = view.foods[f.id], a = o && !o.corrected && o.katAccept && o.katAccept[who()]; return a && a.sp && a.sp !== FoodDB.summaryPrint(f); }).map(f => f.id));
      const shown = FoodDB.dedupe(mine.filter(f => !changed.has(f.id)), list).filter(f => !mine.includes(f) && !(katLocal(f) && blsShown.has('bls-' + f.catalog.id.split(':')[1])));
      shown.forEach(f => { if (changed.has(f.id)) f.changed = true; });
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
  if (r.list) r.list = r.list.filter(k => k.changed || !own.has(FoodDB.gtin14(k.ean)));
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
      + `${db.offline ? ' · ohne Verbindung, aus dem Gerätespeicher' : when ? ' · zuletzt geprüft ' + esc(when) : ''}${db.lastError && !db.offline ? ' · letzte Prüfung fehlgeschlagen' : ''}${mode === 'test' ? ' · TESTBESTAND' : ''}`;
  const km = mode !== 'aus' && katManual, run = km && km.phase === 'run';
  const kmTime = km && km.at ? new Date(km.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' · ' : '';
  const kmLine = km ? `<div class="para katcheck ${km.phase}" role="status" aria-live="polite">${run ? '<span class="spinner"></span>' : ''}${esc(kmTime + km.text)}</div>` : '<div class="para katcheck" role="status" aria-live="polite" hidden></div>';
  return `<section class="group"><div class="grouphead"><span class="grouptitle">Lebensmittelbestand</span></div>
    <div class="card"><div class="para">${state}</div>${kmLine}
      <div class="para" style="padding-top:0">Aus GutEssen Data, in eurer Dropbox unter <b>Apps › Wohnmobil-Checkliste › gutessen-daten</b>. Nur lesend. Eigene Lebensmittel und Korrekturen bleiben in naehrwerte.json und gehen immer vor.</div>
      <div class="btnrow">${mode === 'aus' ? '<button class="secondary" data-act="katOn">Einschalten</button>'
        : `<button class="secondary" data-act="katCheck"${run ? ' disabled' : ''}>${run ? 'Wird geprüft …' : 'Auf neuen Stand prüfen'}</button><button class="secondary" data-act="katOff">Ausschalten</button>`}</div></div></section>`;
}
const KAT_N = ['kcal', 'Eiweiß g', 'Fett g', 'Kohlenhydrate g', 'davon Zucker g', 'Ballaststoffe g', 'Salz g', 'Wasser g'];
const KAT_REASON = { basis_unclear: 'Bei diesem Produkt ist nicht belegt, ob sich die Werte auf 100 g oder 100 ml beziehen.', conflict: 'Die Quelle enthält widersprüchliche Angaben.' };
const KAT_LEVEL = {
  minor: ['Geringe Abweichung', 'Für die Tagesbilanz unerheblich. Die Angaben können so übernommen werden.'],
  notable: ['Merkliche Abweichung', 'Für die Tagesbilanz meist vertretbar. Bei häufigem Verzehr lohnt ein Blick aufs Etikett.'],
  major: ['Deutliche Abweichung', 'Die Angaben passen nicht zusammen. Bitte mit dem Etikett vergleichen.']
};
const katSigned = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmtG(Math.abs(v));
/* Abweichung bezogen auf die Verzehrmenge (Grundlage: Abweichung nach Abzug von Rundung und erklärbaren Anteilen). */
function katPortionText(e, amt, unit) {
  const g = num(amt); if (!(g > 0)) return '–';
  const per = e.adj * g / 100, sign = e.diff < 0 ? -1 : 1;
  return `${katSigned(Math.round(per) * sign)} kcal bei ${fmtG(g)} ${unit || 'g'}${per <= FoodDB.ENERGY_TOL.portionMinor ? ' · unerheblich' : ''}`;
}
/* Prüfansicht: Grund, Energievergleich mit Bewertung, drei Wege: unverändert übernehmen · mit Etikett korrigieren · abbrechen. */
function vKatalog(r) {
  const k = katReview;
  if (!k || k.f.id !== r.id) return vMissing('#/neu/' + r.d + '/' + r.ml);
  const f = k.f, q = f.catalog.q || {}, raw = f.catalog.raw, e = FoodDB.energyCheck(f), unitTxt = k.unit || 'g/ml';
  const why = [KAT_REASON[q.s] || (f.n[0] == null ? 'Die Quelle enthält keine Kalorienangabe.' : 'Bitte Werte prüfen.'), ...FoodDB.reasons(f)];
  let acceptErr = ''; try { FoodDB.accept(f, { unit: k.unit || 'g' }); } catch (err) { acceptErr = err.message; }
  if (!acceptErr && !k.unit) acceptErr = 'Zuerst oben die Bezugsbasis wählen.';
  const lvl = e.reliable ? KAT_LEVEL[e.level] : null;
  const energy = e.reliable ? `<div class="katenergy lvl-${e.level}" id="katenergy">
      <div class="katbadge">${lvl[0]}</div>
      <div class="katcmp">
        <span>Angegeben</span><b>${fmtG(e.declared)} kcal</b>
        <span>Berechnet aus Nährstoffen</span><b>${fmtG(e.calc)} kcal</b>
        <span>Abweichung je 100 ${unitTxt}</span><b>${katSigned(e.diff)} kcal · ${fmtG(Math.round(Math.abs(e.diff) / Math.max(e.declared, e.calc, 1) * 100))} %</b>
        <span>Ohne Rundungsanteil</span><b>${e.adj ? katSigned(e.diff < 0 ? -e.adj : e.adj) + ' kcal · ' + fmtG(e.rel) + ' %' : 'keine'}</b>
        <span><label for="katAmt">Bei dieser Menge</label> <input id="katAmt" inputmode="decimal" value="${esc(String(k.amt))}" autocomplete="off"> ${esc(k.unit || 'g')}</span><b id="katPortion">${katPortionText(e, k.amt, k.unit)}</b>
      </div>
      <p class="hint">${lvl[1]}${e.notes.length ? ' ' + e.notes.map(esc).join(' ') : ''}</p>
      <p class="hint small">Berechnung: Eiweiß und Kohlenhydrate 4, Fett 9, Ballaststoffe 2 kcal je g (LMIV). Rundung der Etikettwerte (±${fmtG(e.tol)} kcal) ist abgezogen.</p>
    </div>` : `<p class="hint katnoenergy">${esc(e.why || '')}</p>`;
  return `<div class="screen">
    <header class="top">${topBar('#/neu/' + r.d + '/' + r.ml)}<h1 class="foodtitle">${esc(f.name)}</h1><div class="sub">${esc(f.brand || '')} · ${f.src === 'bls' ? 'BLS' : 'Open Food Facts'} · Angaben prüfen</div></header>
    <main class="content"><div class="card" id="katform">
      <div class="para katwhy">${why.map(esc).join(' ')}${f.catalog.refRaw ? ' Quelle: „' + esc(f.catalog.refRaw) + '“.' : ''}</div>
      ${energy}
      <div class="field"><label>Werte gelten</label><div class="seg3" role="radiogroup">${['g', 'ml'].map(u => `<button type="button" role="radio" aria-checked="${k.unit === u}" class="${k.unit === u ? 'on' : ''}" data-act="katUnit" data-u="${u}">je 100 ${u}</button>`).join('')}</div></div>
      <div class="katchoice">
        <button type="button" class="${e.reliable && e.level === 'major' ? 'secondary' : 'primary'}" data-act="katAccept" ${acceptErr ? 'disabled' : ''}>Angaben unverändert übernehmen</button>
        ${acceptErr ? `<p class="hint">${esc(acceptErr)}</p>` : `<p class="hint">Gilt als bewusst übernommen, nicht als Etikettprüfung. Wird für ${esc(person() ? person().name : 'dich')} gemerkt.</p>`}
        <button type="button" class="${e.reliable && e.level === 'major' ? 'primary' : 'secondary'}" data-act="katFix">Mit dem Etikett prüfen und korrigieren</button>
        <button type="button" class="linkbtn" data-act="katCancel">Abbrechen</button>
      </div>
      <form id="katfix" ${k.fix ? '' : 'hidden'}>
        <div class="field katlist">${KAT_N.map((label, j) => `<div class="katrow"><div class="katlbl"><label for="kat${j}">${label}</label>${raw && raw[j] != null && raw[j] !== f.n[j] ? `<span class="liststat">Quelle: ${esc(editNumber(raw[j]))}</span>` : ''}</div><input id="kat${j}" class="katN" inputmode="decimal" value="${esc(k.vals ? k.vals[j] : editNumber(f.n[j]))}" autocomplete="off"></div>`).join('')}</div>
        <label class="field katcheck"><input type="checkbox" id="katok" ${k.ok ? 'checked' : ''}><span>Bezugsbasis und Werte mit der Packung geprüft</span></label>
        <p class="hint" style="padding:0 14px 12px">Leere Felder bleiben unbekannt und zählen nicht als 0. Die Angaben gelten nur für euch, der Lebensmittelbestand bleibt unverändert.</p>
        <div style="padding:0 14px 14px"><button type="button" class="primary" data-act="katConfirm">Korrektur übernehmen</button></div>
      </form>
    </div></main></div>`;
}
/* Kleiner Hinweis auf der Mengenseite: Qualität, kcal aus kJ, bewusst übernommene Abweichung, Quelle mit Link und Lizenz. */
function katalogNote(id) {
  const k = katInfo[id], own = view.foods[id], acc = own && own.katAccept;
  if (!k && !acc) return '';
  const me = acc && acc[who()], others = acc ? Object.keys(acc).filter(p => p !== who()).map(p => (view.people.find(x => x.id === p) || {}).name || p) : [];
  const status = k && k.confirmed ? 'von euch mit Etikett geprüft' : me || (!acc && k && k.accepted) ? 'Abweichung bewusst übernommen (keine Etikettprüfung)'
    : others.length ? 'von ' + others.join(', ') + ' mit Abweichung übernommen, für dich noch nicht bewertet' : k && k.q.s === 'ok' ? 'geprüft' : k && k.q.s === 'unchecked' ? 'ungeprüft' : '';
  const kj = k && (k.q.f || []).includes('kcal_from_kj') ? 'kcal aus kJ umgerechnet' : '';
  const srcId = k ? k.srcId : String(id).replace(/^off-/, '');
  const src = (k ? k.src : own && own.src) === 'bls' ? '<a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener">BLS 4.0</a> (CC BY 4.0)'
    : `<a href="https://world.openfoodfacts.org/product/${encodeURIComponent(srcId)}" target="_blank" rel="noopener">Open Food Facts</a> (ODbL)`;
  // Angaben im Bestand seit der Übernahme geändert? Einmal je Sitzung leise nachsehen (1 kleiner Abruf).
  const ck = id + '@' + (katDb && katDb.release || '');
  if (me && own.ean && !katChecked.has(ck) && katalogAktiv()) {
    katChecked.add(ck);
    katClient().barcode(own.ean).then(hits => { const f = hits.find(x => x.id === id);
      if (f && FoodDB.fingerprint(f) !== me.fp) { katStale.add(id); const el = document.querySelector('.katnote'); if (el) el.outerHTML = katalogNote(id); } }).catch(() => {});
  }
  const stale = me && katStale.has(id);
  const again = acc && (!me || stale) && own.ean ? ` <button class="linkbtn" data-act="katReassess" data-ean="${esc(own.ean)}">${stale ? 'Angaben geändert – neu bewerten' : 'Jetzt bewerten'}</button>` : '';
  return `<div class="sub katnote">${[status, kj].filter(Boolean).map(esc).join(' · ')}${status || kj ? ' · ' : ''}${src}${k && k.release ? ' · Bestand ' + esc(k.release) : ''}${again}</div>`;
}
/* Eingaben der Prüfansicht über ein Neuzeichnen retten (z. B. beim Wechsel der Bezugsbasis). */
function katKeepForm() {
  if (!katReview) return;
  if ($('#kat0')) katReview.vals = KAT_N.map((_, j) => $('#kat' + j).value);
  if ($('#katok')) katReview.ok = $('#katok').checked;
  if ($('#katAmt')) katReview.amt = $('#katAmt').value;
}
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'katAmt' && katReview) {
    katReview.amt = e.target.value; const out = $('#katPortion'), en = FoodDB.energyCheck(katReview.f);
    if (out && en.reliable) out.textContent = katPortionText(en, katReview.amt, katReview.unit);
  }
});
function katReadForm() {
  const n = KAT_N.map((_, j) => { const v = decimal($('#kat' + j)?.value ?? ''); return v; });
  return { n, ok: !!$('#katok')?.checked };
}
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-act^="kat"]'); if (!b) return;
  const r = route();
  if (b.dataset.act === 'katOn' || b.dataset.act === 'katOff') {
    try { if (b.dataset.act === 'katOff') localStorage.setItem(KAT_KEY, 'aus'); else localStorage.removeItem(KAT_KEY); } catch (err) {}
    katGen++; katOpening = null; katManual = null; katDb = null; katState = ''; katRes = null; render();
    if (typeof toast === 'function') toast(b.dataset.act === 'katOff' ? 'Lebensmittelbestand ausgeschaltet' : 'Lebensmittelbestand eingeschaltet');
    return;
  }
  if (b.dataset.act === 'katCheck') { katCheckNow(); return; }
  if (b.dataset.act === 'katPick') { const f = katShown.get(b.dataset.k); if (f) await katOpen(f, r.d, r.ml); } // genau der angezeigte Treffer
  if (b.dataset.act === 'katUnit' && katReview) {
    katReview.unit = b.dataset.u;
    katKeepForm(); render(); return;
  }
  if (b.dataset.act === 'katFix' && katReview) { katReview.fix = true; const fx = $('#katfix'); if (fx) { fx.hidden = false; fx.scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
  if (b.dataset.act === 'katCancel' && katReview) { const { d, ml } = katReview; katReview = null; location.hash = `#/neu/${d}/${ml}`; return; }
  if (b.dataset.act === 'katReassess') {
    try { const hits = await katClient().barcode(b.dataset.ean), f = hits[0]; if (f) await katOpen(f, r.d, r.ml, { reassess: true }); else toast('Im Lebensmittelbestand nicht mehr vorhanden'); }
    catch (err) { toast(err.message); }
    return;
  }
  if (b.dataset.act === 'katAccept' && katReview) {
    try {
      const by = who(), a = FoodDB.accept(katReview.f, { unit: katReview.unit, by }), prev = view.foods[a.id];
      const clean = katClean(a);
      clean.katAccept = { ...((prev && prev.katAccept) || {}), [by]: { fp: a.catalog.accepted.fp, sp: FoodDB.summaryPrint(katReview.f), release: a.release || '', at: a.catalog.accepted.at } };
      commit({ t: 'food', f: clean }, true); // je Person dauerhaft gemerkt (in naehrwerte.json); der Bestand bleibt unverändert
      katRemember(a); katInfo[a.id].accepted = true;
      offCache[a.id] = clean;
      const { d, ml } = katReview; katReview = null;
      location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(a.id)}`;
    } catch (err) { toast(err.message); }
    return;
  }
  if (b.dataset.act === 'katConfirm' && katReview) {
    const { n, ok } = katReadForm();
    if (n.some(v => Number.isNaN(v))) { toast('Bitte nur Zahlen eingeben'); return; }
    try {
      const c = FoodDB.confirm(katReview.f, { unit: katReview.unit, n, confirmed: ok });
      katRemember(c); katInfo[c.id].confirmed = true;
      offCache[c.id] = { ...katClean(c), corrected: true }; // eigene Korrektur: geht künftig dem Bestand vor
      const { d, ml } = katReview; katReview = null;
      location.hash = `#/menge/${d}/${ml}/${encodeURIComponent(c.id)}`;
    } catch (err) { toast(err.message); }
  }
});
