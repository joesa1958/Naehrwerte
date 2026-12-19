'use strict';
/* GutEssen · Lesezugriff auf den erweiterten Lebensmittelbestand (Entwurf, Schnittstelle gutessen-fooddb v1)
   Ab V59 über katalog.js eingebunden.
   Der Bestand liegt als unveränderliche, gzip-komprimierte JSON-Teildateien je Ausgabe in Dropbox:
     <root>current.json                     Zeiger auf die gültige Ausgabe (einzige veränderliche Datei)
     <root>releases/<R>/manifest.json       Beschreibung der Ausgabe
     <root>releases/<R>/rec/<n>.json.gz     Datensätze, Block n = Rang n*blockSize …
     <root>releases/<R>/gtin/<kkk>.json.gz  Barcode-Fächer, kkk = Stellen 11–13 der GTIN-14
     <root>releases/<R>/terms/<p>.json.gz   Suchwort-Teilindex, p = Wortanfang (3+ Zeichen)
   Jede Datei einer Ausgabe ändert sich nie. Darum dauerhaft zwischenspeicherbar. */
(function (root) {
  const FORMAT = 'gutessen-fooddb', FORMAT_VERSION = 1;
  const COLS = ['id', 'src', 'srcId', 'gtin', 'name', 'brand', 'maker', 'unit', 'n', 'portions', 'q', 'asOf', 'lic', 'dup', 'nRaw', 'refRaw'];
  /* Bezugsbasis: 'g' (je 100 g), 'ml' (je 100 ml) oder null (unbekannt). Unbekannt wird NIE in g oder ml umgedeutet. */
  const unitOf = u => u === 'g' || u === 'ml' ? u : null;
  /* Qualitätsstufen (q.s). n enthält nur automatisch übernehmbare Werte; nRaw die Quellwerte zur Ansicht.
     ok = geprüft · unchecked = Bezugsbasis geklärt, Prüfung offen · basis_unclear = Bezugsbasis ungeklärt (n ganz null)
     conflict = widersprüchliche Werte (betroffene Werte in n null) · withdrawn = zurückgezogen (nicht suchbar) */
  const STATUS = ['ok', 'unchecked', 'basis_unclear', 'conflict', 'withdrawn'];
  /* Kurzzeile für Trefferlisten (in den Suchwort-Teilindizes): reicht für die Anzeige ohne Abruf des Datensatzes. */
  const SUM_COLS = ['id', 'src', 'srcId', 'name', 'brand', 'unit', 'kcal', 'p', 'sugar', 'qs', 'miss', 'dup', 'gtin'];
  const missingOf = n => (n || []).slice(0, 7).filter(v => v == null).length;
  function summaryOf(r) {
    const n = r.n || [];
    return [r.id, r.src, r.srcId, r.name, r.brand || '', unitOf(r.unit), n[0] ?? null, n[1] ?? null, n[4] ?? null, (r.q && r.q.s) || '', missingOf(n), r.dup || '', r.gtin || null];
  }

  /* Dieselbe Normalisierung wie norm() in nutrition.js. Der Export muss sie exakt nachbilden (Prüfwerte in tests/data/fooddb-vectors.json). */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
  /* Suchwörter: nur a–z und 0–9 (Dateinamen der Teilindizes). Einige Sonderbuchstaben werden ersetzt, übrige trennen Wörter. */
  const FOLD = { 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ı': 'i' };
  const tokens = s => norm(s).replace(/[øæœłđı]/g, c => FOLD[c]).split(/[^a-z0-9]+/).filter(Boolean);
  const MIN_PREFIX = 3;

  function gtin14(value) {
    const s = String(value ?? '').trim();
    if (!/^(?:\d{8}|\d{12,14})$/.test(s) || /^0+$/.test(s)) return ''; // reine Nullcodes wie im Export ausgeschlossen
    const sum = [...s].reverse().reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0 ? s.padStart(14, '0') : '';
  }
  /* Fach = Stellen 11 bis 13 der GTIN-14 (vor der Prüfziffer). Gleichmäßig verteilt, 1000 Fächer. */
  const gtinBucket = g => g.slice(10, 13);

  /* Welche Teilindizes ein Wortanfang braucht: der längste Schlüssel, mit dem das Wort beginnt, und alle feineren Unterteilungen,
     die mit dem Wort beginnen. Ist der Schlüssel selbst aufgeteilt, enthält er „top“ = die besten Ränge des ganzen Anfangs. */
  function termShard(token, shardKeys) {
    if (token.length < MIN_PREFIX) return null;
    let pre = null;
    for (let l = MIN_PREFIX; l <= token.length; l++) { const k = token.slice(0, l); if (shardKeys.has(k)) pre = k; }
    const subs = [...shardKeys].filter(k => k.length > token.length && k.startsWith(token));
    if (pre === token && subs.length > 4) return { keys: [pre], top: true };
    const keys = [...(pre ? [pre] : []), ...subs];
    return keys.length ? { keys, top: false } : null;
  }

  /* Trefferlisten sind Ränge (aufsteigend = wichtiger), gespeichert als Abstände. */
  const undelta = d => { const out = new Array(d.length); let x = 0; for (let i = 0; i < d.length; i++) out[i] = x += d[i]; return out; };
  function union(lists) {
    if (lists.length === 1) return lists[0];
    const s = new Set(); for (const l of lists) for (const x of l) s.add(x);
    return [...s].sort((a, b) => a - b);
  }
  function intersect(a, b) {
    const out = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { out.push(a[i]); i++; j++; } else if (a[i] < b[j]) i++; else j++; }
    return out;
  }

  async function bytesToJson(data) {
    if (data == null) return null;
    if (typeof data === 'string') return JSON.parse(data);
    let u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (u8[0] === 0x1f && u8[1] === 0x8b) {
      const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
      u8 = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return JSON.parse(new TextDecoder().decode(u8));
  }

  /* Datensatz (Zeile) → Lebensmittel im Format der App. IDs bleiben mit bestehenden Tagebucheinträgen verträglich:
     BLS → bls-<Code>, OFF → off-<Originalcode>, eigene → wie geliefert. */
  const appId = r => r.src === 'bls' ? 'bls-' + r.srcId : r.src === 'off' ? 'off-' + r.srcId : String(r.id).replace(':', '-');
  function toFood(row, cols = COLS) {
    const r = Array.isArray(row) ? Object.fromEntries(cols.map((c, i) => [c, row[i]])) : row;
    const id = appId(r);
    const n = Array.from({ length: 8 }, (_, i) => { const v = (r.n || [])[i]; return v == null || !Number.isFinite(v) ? null : v; });
    return { id, name: r.name, brand: r.brand || '', maker: r.maker || '', ean: r.gtin ? String(r.srcId && r.src === 'off' ? r.srcId : r.gtin) : '',
      n, unit: unitOf(r.unit), portions: Array.isArray(r.portions) ? r.portions.map(p => ({ n: p[0] ?? p.n, g: p[1] ?? p.g })) : [],
      src: r.src, asOf: r.asOf || null, catalog: { id: r.id, gtin: r.gtin || null, q: r.q || {}, lic: r.lic || '', dup: r.dup || '',
        raw: Array.isArray(r.nRaw) ? r.nRaw.map(v => v == null || !Number.isFinite(v) ? null : v) : null, refRaw: r.refRaw || '' } };
  }

  /* Trefferzeile → vorläufiges Lebensmittel (light). Vor dem Eintragen mit db.full() den vollständigen Datensatz laden. */
  function fromSummary(row, rank) {
    const r = Object.fromEntries(SUM_COLS.map((c, i) => [c, row[i]]));
    return { id: appId(r), name: r.name, brand: r.brand, maker: '', ean: r.src === 'off' ? String(r.srcId) : r.gtin || '', unit: unitOf(r.unit),
      n: [r.kcal, r.p, null, null, r.sugar, null, null, null], portions: [], src: r.src, light: true, rank,
      catalog: { id: r.id, gtin: r.gtin, q: { s: r.qs }, miss: r.miss, dup: r.dup } };
  }
  /* Dezenter Hinweis zur Datenqualität für die Trefferzeile. null = kein Hinweis (geprüft und vollständig). */
  function qualityNote(f) {
    const q = (f.catalog && f.catalog.q) || {}, missing = f.light ? f.catalog.miss : missingOf(f.n);
    if (q.s === 'withdrawn') return 'zurückgezogen';
    if (q.s === 'basis_unclear') return 'Werte prüfen';
    if (q.s === 'conflict') return 'Werte prüfen';
    if (f.n[0] == null) return 'ohne kcal';
    if (q.s !== 'ok') return 'ungeprüft' + (missing ? ' · ' + missing + ' fehlen' : '');
    return missing ? missing + ' fehlen' : null;
  }
  /* Darf die App die Werte ohne Rückfrage übernehmen? Nein bei unbekannter Bezugsbasis, Widerspruch, fehlenden kcal
     und bei Trefferzeilen (light), die erst mit full() vollständig geladen werden. */
  const needsReview = f => { const s = f.catalog && f.catalog.q && f.catalog.q.s;
    return !!f.light || unitOf(f.unit) == null || s === 'basis_unclear' || s === 'conflict' || s === 'withdrawn' || f.n[0] == null; };
  /* Einziger Weg zur Übernahme eines prüfpflichtigen Lebensmittels: Bezugsbasis ausdrücklich geklärt (g oder ml),
     8 Werte ausdrücklich bestätigt (null = unbekannt), confirmed === true. Quellwerte (nRaw) werden nie selbsttätig kopiert. */
  function confirm(f, { unit, n, confirmed } = {}) {
    if (f.light) throw new Error('Erst den vollständigen Datensatz laden.');
    if (confirmed !== true) throw new Error('Werte nicht bestätigt.');
    if (unitOf(unit) == null) throw new Error('Bezugsbasis (je 100 g oder je 100 ml) nicht geklärt.');
    if (!Array.isArray(n) || n.length !== 8 || n.some((v, i) => v !== null && !(Number.isFinite(v) && v >= 0 && v <= (i ? 100 : 1000))) || n[0] == null)
      throw new Error('Nährwerte unvollständig oder unplausibel.');
    if (n[3] != null && n[4] != null && n[4] > n[3] + 1e-8) throw new Error('Zucker größer als Kohlenhydrate.');
    return { ...f, unit, n: n.slice(), catalog: { ...f.catalog, confirmed: { unit, at: new Date().toISOString() } } };
  }
  /* Übernehmbar ist ein Lebensmittel, wenn es keine Prüfung braucht oder ausdrücklich bestätigt wurde. */
  const usable = f => !!f && (!needsReview(f) || (!!(f.catalog && (f.catalog.confirmed || f.catalog.accepted)) && unitOf(f.unit) != null && f.n[0] != null));

  /* ---------- Bewertung widersprüchlicher Angaben ----------
     Energie aus Nährstoffen nach LMIV (VO (EU) 1169/2011, Anhang XIV): Eiweiß 4, Kohlenhydrate 4, Fett 9, Ballaststoffe 2 kcal/g.
     Alkohol, mehrwertige Alkohole und organische Säuren sind im Bestand nicht enthalten und können eine höhere Angabe erklären.
     Rundung nach EU-Leitfaden zu Toleranzen (2012): Energie ganze kcal; Nährstoffe ab 10 g auf 1 g, darunter auf 0,1 g, unter 0,5 g „< 0,5 g“. */
  const KCAL_PER_G = { p: 4, f: 9, c: 4, fib: 2 };
  /* Toleranzen je 100 g/ml (nach Abzug der Rundung). Gering: höchstens 20 kcal ODER höchstens 10 % – das liegt innerhalb der
     zulässigen Deklarationstoleranzen (Nährstoffe 10–40 g: ±20 %) und unter der Ungenauigkeit geschätzter Mengen.
     Deutlich: mehr als 50 kcal UND mehr als 25 %, oder mehr als 30 kcal UND mehr als 40 % – nicht mehr mit Rundung, Toleranzen
     oder fehlenden Stoffen erklärbar. Dazwischen: merklich. */
  const ENERGY_TOL = { minorAbs: 20, minorRel: 10, majorAbs: 50, majorRel: 25, majorAbs2: 30, majorRel2: 40, portionMinor: 20 };
  const roundErr = v => v >= 10 ? 0.5 : v >= 0.5 ? 0.05 : 0.5;
  const sourceValues = f => { const raw = f.catalog && f.catalog.raw; return Array.from({ length: 8 }, (_, i) => { const v = raw && raw[i] != null ? raw[i] : f.n[i]; return v == null || !Number.isFinite(v) ? null : v; }); };
  /* Ergebnis: { reliable, declared, calc, diff (gerundet, mit Vorzeichen: Angabe − Rechnung), adj (nach Rundung/Unsicherheit), rel %, level, notes[], why } */
  function energyCheck(f) {
    const v = sourceValues(f), [kcal, p, fat, c, , fib] = v, notes = [];
    if (kcal == null) return { reliable: false, why: 'Die Quelle nennt keinen Energiewert.' };
    if ([p, fat, c].some(x => x == null)) return { reliable: false, declared: kcal, why: 'Eiweiß, Fett oder Kohlenhydrate fehlen. Eine Energie-Abweichung lässt sich daher nicht zuverlässig berechnen.' };
    if (p + fat + c + (fib || 0) > 105) return { reliable: false, declared: kcal, why: 'Die Nährstoffe ergeben zusammen mehr als 100 g je 100 g. Die Angaben sind in sich nicht stimmig.' };
    const calc = p * KCAL_PER_G.p + fat * KCAL_PER_G.f + c * KCAL_PER_G.c + (fib || 0) * KCAL_PER_G.fib;
    let tol = KCAL_PER_G.p * roundErr(p) + KCAL_PER_G.f * roundErr(fat) + KCAL_PER_G.c * roundErr(c) + (fib == null ? 0 : KCAL_PER_G.fib * roundErr(fib)) + 0.5;
    const diff = kcal - calc;
    let up = 0; // Ballaststoffe fehlen: Angabe darf um deren Energie höher liegen
    if (fib == null) { up = KCAL_PER_G.fib * Math.min(10, Math.max(0, 100 - p - fat - c)); if (diff > tol) notes.push('Ballaststoffe fehlen in der Quelle; bis zu ' + Math.round(up) + ' kcal höhere Angabe gelten daher als erklärbar.'); }
    const adj = Math.max(0, diff > 0 ? diff - tol - up : -diff - tol);
    const rel = adj / Math.max(kcal, calc, 1) * 100;
    const level = adj <= ENERGY_TOL.minorAbs || rel <= ENERGY_TOL.minorRel ? 'minor'
      : (adj > ENERGY_TOL.majorAbs && rel > ENERGY_TOL.majorRel) || (adj > ENERGY_TOL.majorAbs2 && rel > ENERGY_TOL.majorRel2) ? 'major' : 'notable';
    if (kcal > 900) notes.push('Mehr als 900 kcal je 100 sind nicht möglich. Vermutlich steht hier der kJ-Wert; das wären etwa ' + Math.round(kcal / 4.184) + ' kcal.');
    else if (diff > 0 && level !== 'minor') notes.push('Liegt die Angabe höher, können Alkohol oder Zuckeralkohole (z. B. in Bier oder zuckerfreien Süßwaren) der Grund sein.');
    return { reliable: true, declared: kcal, calc: Math.round(calc), diff: Math.round(diff), adj: Math.round(adj), rel: Math.round(rel), tol: Math.round(tol), level, notes };
  }
  /* Verständliche Beanstandungsgründe zu den Kennungen aus GutEssen Data. */
  const FLAG_TEXT = {
    energy_units_disagree: 'kJ- und kcal-Angabe der Quelle passen nicht zusammen.',
    kcal_mismatch: 'Energieangabe und Nährstoffe passen nicht zusammen.',
    label_disagreement: 'Verschiedene Etikettangaben zu diesem Produkt widersprechen sich.',
    multiple_declarations: 'Die Quelle enthält mehrere Nährwerttabellen (z. B. je 100 g und je Portion).',
    macro_over_100: 'Die Nährstoffe ergeben zusammen mehr als 100 g je 100 g.',
    basis_unclear: 'Unklar ist, ob die Werte je 100 g, je 100 ml oder je Portion gelten.',
    kcal_from_kj: 'Der kcal-Wert wurde aus der kJ-Angabe umgerechnet.'
  };
  function reasons(f) {
    const fl = (f.catalog && f.catalog.q && f.catalog.q.f) || [];
    return fl.map(k => FLAG_TEXT[k] || (k.startsWith('range:') ? 'Ein Wert liegt außerhalb des möglichen Bereichs (' + ({ water: 'Wasser', energy_kcal: 'Energie', sugar: 'Zucker', salt: 'Salz', fat: 'Fett', protein: 'Eiweiß' }[k.slice(6)] || k.slice(6)) + ').' : '')).filter(Boolean);
  }
  /* Kennung der Angaben, auf die sich eine bewusste Übernahme bezieht (ändert sich, sobald sich Werte, Basis oder Status ändern). */
  const fingerprint = f => JSON.stringify([f.catalog && f.catalog.id, unitOf(f.unit), sourceValues(f), (f.catalog && f.catalog.q && f.catalog.q.s) || '']);
  /* Dieselbe Kennung grob aus einer Trefferzeile (light) oder einem vollständigen Datensatz: Basis, kcal, Eiweiß, Zucker, Status. */
  const summaryPrint = f => JSON.stringify([unitOf(f.unit), f.n[0] ?? null, f.n[1] ?? null, f.n[4] ?? null, (f.catalog && f.catalog.q && f.catalog.q.s) || '']);
  /* Bewusst unverändert übernehmen: Quellwerte so, wie sie sind (fehlende bleiben unbekannt). Bezugsbasis muss feststehen.
     Ist ausdrücklich KEINE Etikettprüfung (catalog.accepted statt catalog.confirmed). */
  function accept(f, { unit, by } = {}) {
    if (f.light) throw new Error('Erst den vollständigen Datensatz laden.');
    const u = unitOf(unit) || unitOf(f.unit);
    if (!u) throw new Error('Bezugsbasis (je 100 g oder je 100 ml) zuerst wählen.');
    const n = sourceValues(f);
    if (n[0] == null) throw new Error('Ohne Energiewert ist keine Übernahme möglich. Bitte mit dem Etikett korrigieren.');
    if (n.some((v, i) => v != null && !(v >= 0 && v <= (i ? 100 : 900)))) throw new Error('Ein Wert ist unmöglich. Bitte mit dem Etikett korrigieren.');
    if (n[3] != null && n[4] != null && n[4] > n[3] + 1e-8) throw new Error('Zucker größer als Kohlenhydrate. Bitte mit dem Etikett korrigieren.');
    return { ...f, unit: u, n, catalog: { ...f.catalog, accepted: { unit: u, by: by || '', at: new Date().toISOString(), fp: fingerprint(f) } } };
  }

  /* Ein Treffer je Produkt: gleiche ID, gleiche GTIN oder gleiche Dublettengruppe (dup) werden zusammengefasst.
     Reihenfolge der Listen = Vorrang (eigene vor BLS vor Katalog). */
  function dedupe(...lists) {
    const seen = new Set(), out = [];
    for (const list of lists) for (const f of list || []) {
      const keys = [f.id, gtin14(f.ean) && 'g' + gtin14(f.ean), f.catalog && f.catalog.dup && 'd' + f.catalog.dup].filter(Boolean);
      if (keys.some(k => seen.has(k))) continue;
      keys.forEach(k => seen.add(k)); out.push(f);
    }
    return out;
  }

  /* Fehlertoleranz. prefixDistance = kleinster Bearbeitungsabstand zwischen dem Suchwort und einem Anfang des Wortes
     (Suchwörter sind Wortanfänge). Abbruch, sobald der Abstand max überschreitet. */
  function prefixDistance(t, w, max) {
    let prev = Array.from({ length: w.length + 1 }, (_, j) => j);
    for (let i = 1; i <= t.length; i++) {
      const row = [i]; let low = i;
      for (let j = 1; j <= w.length; j++) {
        let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (t[i - 1] === w[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && t[i - 1] === w[j - 2] && t[i - 2] === w[j - 1]) v = Math.min(v, prev2[j - 2] + 1); // vertauschte Buchstaben
        row.push(v); if (v < low) low = v;
      }
      if (low > max) return max + 1;
      var prev2 = prev; prev = row;
    }
    return Math.min(...prev);
  }
  const maxTypos = t => t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;
  /* Schreibvarianten für Fehler am Wortanfang (dort entscheidet sich der Teilindex): fehlender, vertauschter oder verdoppelter Buchstabe. */
  function startVariants(t, upto = 5) {
    const out = new Set();
    for (let i = 0; i < Math.min(upto, t.length); i++) {
      out.add(t.slice(0, i) + t.slice(i + 1));                                   // Buchstabe zu viel
      if (i + 1 < t.length) out.add(t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2)); // vertauscht
      out.add(t.slice(0, i) + t[i] + t.slice(i));                                // Buchstabe fehlt (verdoppelt)
      for (const c of 'aeiouhs') out.add(t.slice(0, i) + c + t.slice(i));         // häufig vergessene Buchstaben
      for (const c of 'aeiou') if ('aeiou'.includes(t[i])) out.add(t.slice(0, i) + c + t.slice(i + 1)); // falscher Vokal
    }
    out.delete(t);
    return [...out].filter(v => v.length >= MIN_PREFIX);
  }

  /* Feinsortierung der geladenen Kandidaten: ganzes Wort vor Wortanfang vor Wortteil, Rang als Gleichstand. */
  function score(f, qTokens, rank) {
    const name = tokens(f.name), all = tokens([f.name, f.brand, f.maker].join(' '));
    let s = rank / 1e6;
    qTokens.forEach((t, i) => {
      const alt = Array.isArray(t) ? t : [t], has = ws => alt.some(a => ws.includes(a)), pre = ws => alt.some(a => ws.some(w => w.startsWith(a)));
      if (has(name)) s -= 4; else if (pre(name)) s -= 3;
      else if (has(all)) s -= 2; else if (pre(all)) s -= 1;
      if (i === 0 && name[0] && alt.some(a => name[0].startsWith(a))) s -= 2;
    });
    if (f.n[0] == null) s += 3;
    return s;
  }

  const RELEASE_RE = /^\d{4}-\d{2}-\d{2}\.\d+$/;
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const asBytes = d => d == null ? null : typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof Uint8Array ? d : new Uint8Array(d);
  async function sha256(bytes) { return hex(await crypto.subtle.digest('SHA-256', bytes)); }
  class CatalogError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

  /* Client. read(path) liefert Bytes/Text oder null (Datei fehlt). store (optional) = dauerhafter Zwischenspeicher {get,set,delete,prune}.
     Sicherheitskette: current.json → manifestSha256 → manifest.json → checksumsSha256 → checksums.json.gz → SHA-256 jeder Datei.
     Eine neue Ausgabe wird erst nach geprüftem Manifest und geprüften Prüfsummen aktiv. Sonst bleibt die zuletzt geprüfte Ausgabe. */
  function create({ read, store = null, base = '/gutessen-daten/', maxMem = 64, keep = 2 } = {}) {
    const releases = new Map();          // geprüfte Ausgaben: id → { id, dir, manifest, shardKeys, sums, anchored }
    let cur = null, opening = null, lastError = null, offline = false, checked = 0;
    const mem = new Map(), stats = { reads: 0, cacheHits: 0, repaired: 0, fallbacks: 0 };

    async function verifiedBytes(rel, relPath) {
      const path = rel.dir + relPath, want = rel.sums && rel.sums[relPath];
      if (rel.sums && !want) throw new CatalogError('unknown', 'Datei gehört nicht zur Ausgabe: ' + relPath);
      let raw = store ? asBytes(await store.get(path)) : null, fromStore = raw != null;
      if (fromStore) stats.cacheHits++;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (raw == null) {
          stats.reads++;
          try { raw = asBytes(await read(path)); } catch (e) { throw Object.assign(new CatalogError('offline', 'Ohne Verbindung sind nur schon gesuchte Teile des Lebensmittelbestands verfügbar.'), { path }); }
          fromStore = false; if (raw == null) throw new CatalogError('missing', 'Teil des Lebensmittelbestands fehlt: ' + relPath);
        }
        if (!want || (raw.length === want.bytes && await sha256(raw) === want.sha256)) {
          if (!fromStore && store) await store.set(path, raw);
          return raw;
        }
        if (fromStore) { stats.repaired++; await store.delete(path); raw = null; continue; } // beschädigter Zwischenspeicher: neu laden
        break;
      }
      throw new CatalogError('corrupt', 'Teil des Lebensmittelbestands ist beschädigt: ' + relPath);
    }
    async function file(rel, relPath) {
      const key = rel.dir + relPath;
      if (mem.has(key)) { stats.cacheHits++; const v = mem.get(key); mem.delete(key); mem.set(key, v); return v; }
      const json = await bytesToJson(await verifiedBytes(rel, relPath));
      mem.set(key, json); if (mem.size > maxMem) mem.delete(mem.keys().next().value);
      return json;
    }
    async function load(pointer, readFn = read) {
      if (!pointer || pointer.format !== FORMAT) throw new CatalogError('pointer', 'Lebensmittelbestand nicht gefunden');
      if (!(pointer.formatVersion <= FORMAT_VERSION)) throw new CatalogError('format', 'Lebensmittelbestand hat ein neueres Format. Bitte App aktualisieren.');
      if (!RELEASE_RE.test(String(pointer.release)) || !/^[0-9a-f]{64}$/.test(String(pointer.manifestSha256))) throw new CatalogError('pointer', 'Zeiger auf den Lebensmittelbestand ist ungültig');
      const dir = base + 'releases/' + pointer.release + '/';
      stats.reads++;
      const mb = asBytes(await readFn(dir + 'manifest.json'));
      if (mb == null) throw new CatalogError('missing', 'Ausgabe ' + pointer.release + ' unvollständig');
      if (await sha256(mb) !== pointer.manifestSha256) throw new CatalogError('corrupt', 'Prüfsumme der Ausgabe ' + pointer.release + ' stimmt nicht');
      const m = JSON.parse(new TextDecoder().decode(mb));
      if (m.format !== FORMAT || m.release !== pointer.release || m.formatVersion !== pointer.formatVersion) throw new CatalogError('corrupt', 'Ausgabe passt nicht zum Zeiger');
      const rel = { id: m.release, dir, manifest: m, shardKeys: new Set(m.termShards), sums: null, anchored: false };
      // Prüfsummen: verankert über checksumsSha256 im Manifest. Ältere v1-Ausgaben ohne Anker: nur Schutz vor Beschädigung.
      const cb = await verifiedBytes(rel, 'checksums.json.gz');
      if (m.checksumsSha256 && await sha256(cb) !== m.checksumsSha256) throw new CatalogError('corrupt', 'Prüfsummenliste der Ausgabe stimmt nicht');
      rel.sums = await bytesToJson(cb); rel.anchored = !!m.checksumsSha256;
      if (store && readFn === read) await store.set(dir + 'manifest.json', mb); // für den Start ohne Netz
      return rel;
    }
    /* Liest den Zeiger neu. Fehler lassen die zuletzt geprüfte Ausgabe aktiv (lastError beschreibt den Grund). */
    function open() {
      return opening || (opening = (async () => {
        try {
          stats.reads++;
          const pb = asBytes(await read(base + 'current.json'));
          const pointer = pb && JSON.parse(new TextDecoder().decode(pb));
          if (cur && pointer && pointer.release === cur.id && pointer.manifestSha256 === cur.sha) { lastError = null; offline = false; checked = Date.now(); return cur.manifest; }
          const rel = await load(pointer); rel.sha = pointer.manifestSha256;
          releases.set(rel.id, rel); cur = rel; lastError = null; offline = false; checked = Date.now();
          const ids = [...releases.keys()]; while (ids.length > keep) releases.delete(ids.shift());
          if (store) await store.set(base + 'current.json', pb); // zuletzt geprüfter Zeiger, nur für den Start ohne Netz
          if (store && store.prune) await store.prune([...releases.values()].map(r => r.dir).concat(base + 'current.json'));
          return cur.manifest;
        } catch (e) {
          lastError = e;
          if (cur) return cur.manifest;
          // Start ohne Netz: zuletzt geprüfte Ausgabe aus dem Gerätespeicher, mit derselben Prüfkette
          if (store && !(e instanceof CatalogError && e.code !== 'offline')) try {
            const pb = asBytes(await store.get(base + 'current.json')), pointer = pb && JSON.parse(new TextDecoder().decode(pb));
            if (pointer) { const rel = await load(pointer, p => store.get(p)); rel.sha = pointer.manifestSha256;
              releases.set(rel.id, rel); cur = rel; offline = true; return cur.manifest; }
          } catch (e2) { /* kein brauchbarer Stand im Gerätespeicher */ }
          throw e instanceof CatalogError ? e : new CatalogError('offline', 'Lebensmittelbestand nicht erreichbar');
        } finally { opening = null; }
      })());
    }
    async function ready() { if (!cur) await open(); return cur; }
    /* Bei fehlender oder beschädigter Datei der aktiven Ausgabe auf die vorherige geprüfte Ausgabe zurückfallen (einmal). */
    async function withFallback(fn) {
      const rel = await ready();
      try { return await fn(rel); } catch (e) {
        if (!(e instanceof CatalogError) || !['missing', 'corrupt', 'unknown'].includes(e.code)) throw e;
        const prev = [...releases.values()].filter(r => r !== rel).pop();
        if (!prev) throw e;
        releases.delete(rel.id); cur = prev; lastError = e; stats.fallbacks++;
        return fn(prev);
      }
    }
    const bind = (f, rel) => { f.release = rel.id; return f; };
    async function rowsOf(rel, ranks) {
      const bs = rel.manifest.blockSize, blocks = [...new Set(ranks.map(r => Math.floor(r / bs)))];
      const loaded = Object.fromEntries(await Promise.all(blocks.map(async b => [b, await file(rel, 'rec/' + b + '.json.gz')])));
      return ranks.map(r => { const b = loaded[Math.floor(r / bs)]; return b && b.rows[r % bs]; });
    }
    async function barcodeIn(rel, g) {
      const bucket = await file(rel, 'gtin/' + gtinBucket(g) + '.json.gz');
      const hits = bucket && bucket.map[g];
      return hits ? hits.map(row => bind(toFood(row, rel.manifest.cols), rel)) : [];
    }
    async function barcode(code) {
      const g = gtin14(code); if (!g) return [];
      return withFallback(rel => barcodeIn(rel, g));
    }
    /* Mehrere Wörter: alle müssen passen (Wortanfang, auch Wortteile laut Index). Wörter unter 3 Zeichen filtern nur.
       Ergebnis: Liste mit total (alle Treffer im Index), shown, limited (nicht alle gezeigt), reason ('short' = kein Suchwort ab 3 Zeichen). */
    async function search(q, { limit = 30, candidates = 60, maxBlocks = 4, fuzzy = true, fuzzyShards = 8 } = {}) {
      const qt = tokens(q);
      const indexed = [...new Set(qt.filter(t => t.length >= MIN_PREFIX))].sort((a, b) => b.length - a.length);
      if (!indexed.length) return Object.assign([], { total: 0, shown: 0, limited: false, reason: qt.length ? 'short' : null });
      return withFallback(async rel => {
        const loaded = [];
        const fuzzyWords = new Set(), splitWords = [];
        const shardsFor = async v => { const need = termShard(v, rel.shardKeys); if (!need) return { need: null, shards: [] };
          const shards = await Promise.all(need.keys.map(k => file(rel, 'terms/' + k + '.json.gz'))); loaded.push(...shards); return { need, shards }; };
        // Treffer eines Wortanfangs (ohne Fehlertoleranz); exact = nur ganze Wörter
        const plain = async (v, exact = false) => {
          const { need, shards } = await shardsFor(v);
          const parts = !exact && need && need.top && shards[0] && shards[0].top ? [undelta(shards[0].top)] : [];
          for (const sh of shards) if (sh) sh.terms.forEach((term, i) => { if (exact ? term === v : term.startsWith(v)) parts.push(undelta(sh.post[i])); });
          return { list: parts.length ? union(parts) : [], need, shards };
        };
        const lists = [], alts = [];
        await Promise.all(indexed.map(async (t, ti) => {
          alts[ti] = [t];
          let { list, need, shards } = await plain(t);
          // ae/oe/ue wie ä/ö/ü („kaese“ findet „Käse“)
          const uml = t.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
          if (uml !== t && uml.length >= MIN_PREFIX) { const u = await plain(uml); if (u.list.length) { list = union([list, u.list]); alts[ti].push(uml); } }
          if (list.length >= 10 || !fuzzy) { lists[ti] = list; return; }
          // Zusammengesetztes Wort, das im Bestand auch getrennt steht („tomatensuppe“ → „tomaten“ + „suppe“, „haferflocken“ → „Hafer Flocken“)
          const before = loaded.length;
          for (let i = t.length - MIN_PREFIX; i >= MIN_PREFIX && t.length >= 2 * MIN_PREFIX; i--) {
            const left = t.slice(0, i), right = t.slice(i);
            const l = await plain(left, true); if (!l.list.length) continue;
            const r = await plain(right); const both = intersect(l.list, r.list);
            if (both.length) { if (!list.length) splitWords.push(left + ' ' + right); list = union([list, both]); alts[ti].push(left, right); break; }
            if (loaded.length - before > 12) break;
          }
          if (list.length) { lists[ti] = list; return; }
          if (list.length || !maxTypos(t)) { lists[ti] = list; return; }
          // Ähnliche Wörter (höchstens fuzzyShards weitere Teilindizes)
          const keys = new Set(), d = maxTypos(t), parts = [];
          const deepest = v => { let k = null; for (let l = MIN_PREFIX; l <= Math.min(v.length, 7); l++) if (rel.shardKeys.has(v.slice(0, l))) k = v.slice(0, l); return k; };
          for (const v of [t, ...startVariants(t)]) { const k = deepest(v); if (k && !(need && need.keys.includes(k))) keys.add(k); if (keys.size >= fuzzyShards) break; }
          const more = await Promise.all([...keys].map(k => file(rel, 'terms/' + k + '.json.gz')));
          loaded.push(...more);
          for (const sh of [...shards, ...more]) if (sh) sh.terms.forEach((term, i) => {
            if (prefixDistance(t, term, d) <= d) { parts.push(undelta(sh.post[i])); fuzzyWords.add(term); if (Math.abs(term.length - t.length) <= d) alts[ti].push(term); } });
          lists[ti] = parts.length ? union(parts) : [];
        }));
        const meet = idx => idx.map(i => lists[i]).sort((a, b) => a.length - b.length).reduce((a, b) => intersect(a, b));
        let hit = meet(indexed.map((_, i) => i)), dropped = [];
        // Kein gemeinsamer Treffer aller Wörter: ein Wort weglassen, die längeren (genaueren) Wörter bleiben
        if (!hit.length && indexed.length > 1) for (let i = indexed.length - 1; i >= 0 && !hit.length; i--) {
          const rest = meet(indexed.map((_, j) => j).filter(j => j !== i));
          if (rest.length) { hit = rest; dropped = [indexed[i]]; }
        }
        const total = hit.length; hit = hit.slice(0, candidates);
        const sums = new Map();
        for (const sh of loaded) if (sh && sh.sum) for (const r of hit) if (!sums.has(r) && sh.sum[r]) sums.set(r, sh.sum[r]);
        const missing = hit.filter(r => !sums.has(r)), blocks = [], bs = rel.manifest.blockSize;
        for (const r of missing) { const b = Math.floor(r / bs); if (!blocks.includes(b)) { if (blocks.length >= maxBlocks) break; blocks.push(b); } }
        const recs = await Promise.all(blocks.map(b => file(rel, 'rec/' + b + '.json.gz')));
        blocks.forEach((b, i) => { if (recs[i]) for (const r of missing) if (Math.floor(r / bs) === b) {
          const row = recs[i].rows[r % bs]; if (row) sums.set(r, summaryOf(Object.fromEntries(rel.manifest.cols.map((c, j) => [c, row[j]])))); } });
        const foods = hit.filter(r => sums.has(r)).map(r => ({ f: bind(fromSummary(sums.get(r), r), rel), r }));
        const short = qt.filter(t => t.length < MIN_PREFIX);
        // Bewertung mit den tatsächlich gefundenen Schreibweisen (Tippfehler, ae/ä, getrennte Wörter)
        const scoreTokens = [...indexed.flatMap((t, i) => dropped.includes(t) ? [] : [alts[i]]), ...short.map(t => [t])];
        const list = foods.filter(({ f }) => short.every(t => tokens([f.name, f.brand].join(' ')).some(w => w.startsWith(t))))
          .sort((a, b) => score(a.f, scoreTokens, a.r) - score(b.f, scoreTokens, b.r)).slice(0, limit).map(x => x.f);
        return Object.assign(list, { total, shown: list.length, limited: total > list.length && !short.length, release: rel.id, reason: null,
          fuzzy: fuzzyWords.size > 0, similar: [...fuzzyWords].sort((a, b) => a.length - b.length).slice(0, 5), split: splitWords, dropped });
      });
    }
    /* Vollständiger Datensatz zu einem Treffer. Immer aus der Ausgabe des Treffers; die stabile Katalog-ID muss übereinstimmen.
       Ist die Ausgabe nicht mehr verfügbar, wird per GTIN in der aktiven Ausgabe gesucht; sonst Fehler „neu suchen“. */
    async function full(f) {
      if (!f.light) return f;
      const want = f.catalog && f.catalog.id, rel = releases.get(f.release);
      if (rel) try {
        const row = (await rowsOf(rel, [f.rank]))[0];
        const food = row && bind(toFood(row, rel.manifest.cols), rel);
        if (food && food.catalog.id === want) return food;
      } catch (e) { if (!(e instanceof CatalogError)) throw e; } // alte Ausgabe nicht mehr lesbar: per GTIN weiter
      const g = gtin14(f.catalog && f.catalog.gtin);
      if (g) { const now = await ready(), hit = (await barcodeIn(now, g)).find(x => x.catalog.id === want); if (hit) return hit; }
      throw new CatalogError('stale', 'Der Lebensmittelbestand wurde aktualisiert. Bitte neu suchen.');
    }
    return { open, search, barcode, full, stats,
      get manifest() { return cur && cur.manifest; }, get release() { return cur && cur.id; },
      get anchored() { return !!(cur && cur.anchored); }, get lastError() { return lastError; },
      get offline() { return offline; }, get checked() { return checked; } };
  }
  /* Rückmeldung zur Suche (dezent, für die Trefferliste). */
  function searchHint(res) {
    if (!res) return '';
    if (res.reason === 'short') return 'Für den Lebensmittelbestand mindestens 3 Buchstaben eingeben.';
    if (res.limited) return `${res.shown} von ${res.total} Treffern. Für weitere genauer suchen.`;
    return '';
  }

  /* Lesen aus dem Dropbox-App-Ordner. token() liefert ein gültiges Zugriffstoken. Fehlende Datei → null. */
  function dropboxReader(token, fetchFn = (...a) => window.testFetch(...a)) {
    return async path => {
      const r = await fetchFn('https://files.invalid/2/files/download', { method: 'POST',
        headers: { Authorization: 'Bearer ' + await token(), 'Dropbox-API-Arg': JSON.stringify({ path }) } });
      if (r.status === 409) return null;
      if (!r.ok) throw new Error('Dropbox antwortet nicht (' + r.status + ')');
      return new Uint8Array(await r.arrayBuffer());
    };
  }
  /* Dauerhafter Zwischenspeicher im Browser (Cache Storage). Ausgaben sind unveränderlich, daher kein Ablaufdatum. */
  function cacheStore(name = 'gutessen-fooddb') {
    const url = p => 'https://fooddb.invalid' + encodeURI(p);
    return {
      async get(p) { const c = await caches.open(name), r = await c.match(url(p)); return r ? new Uint8Array(await r.arrayBuffer()) : null; },
      async set(p, data) { const c = await caches.open(name); await c.put(url(p), new Response(data)); },
      async delete(p) { const c = await caches.open(name); await c.delete(url(p)); },
      /* Nur Dateien der behaltenen Ausgaben (aktuelle und vorherige) bleiben im Speicher. */
      async prune(dirs) { const c = await caches.open(name), keep = dirs.map(url);
        for (const req of await c.keys()) if (!keep.some(k => req.url.startsWith(k))) await c.delete(req); }
    };
  }
  /* Einfacher Speicher im Arbeitsspeicher (Tests, Rückfall ohne Cache Storage). */
  function memoryStore() {
    const m = new Map();
    return { m, async get(p) { return m.has(p) ? m.get(p) : null; }, async set(p, d) { m.set(p, d); }, async delete(p) { m.delete(p); },
      async prune(dirs) { for (const k of [...m.keys()]) if (!dirs.some(d => k.startsWith(d))) m.delete(k); } };
  }

  const api = { FORMAT, FORMAT_VERSION, COLS, SUM_COLS, summaryOf, fromSummary, MIN_PREFIX, norm, tokens, gtin14, gtinBucket, termShard, undelta, union, intersect, bytesToJson, toFood, qualityNote, needsReview, confirm, usable, unitOf, STATUS, dedupe, energyCheck, ENERGY_TOL, KCAL_PER_G, reasons, fingerprint, summaryPrint, accept, sourceValues, create, dropboxReader, cacheStore, memoryStore, searchHint, CatalogError, RELEASE_RE, sha256 };
  if (typeof module !== 'undefined') module.exports = api; else root.FoodDB = api;
})(typeof self !== 'undefined' ? self : this);
