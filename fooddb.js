'use strict';
/* GutEssen · Lesezugriff auf den erweiterten Lebensmittelbestand (Entwurf, Schnittstelle gutessen-fooddb v1)
   Noch NICHT in index.html eingebunden. Keine Wirkung auf die laufende App.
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
    if (!/^(?:\d{8}|\d{12,14})$/.test(s)) return '';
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
  const usable = f => !!f && (!needsReview(f) || (!!(f.catalog && f.catalog.confirmed) && unitOf(f.unit) != null && f.n[0] != null));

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

  /* Feinsortierung der geladenen Kandidaten: ganzes Wort vor Wortanfang vor Wortteil, Rang als Gleichstand. */
  function score(f, qTokens, rank) {
    const name = tokens(f.name), all = tokens([f.name, f.brand, f.maker].join(' '));
    let s = rank / 1e6;
    qTokens.forEach((t, i) => {
      if (name.includes(t)) s -= 4; else if (name.some(w => w.startsWith(t))) s -= 3;
      else if (all.includes(t)) s -= 2; else if (all.some(w => w.startsWith(t))) s -= 1;
      if (i === 0 && name[0] && name[0].startsWith(t)) s -= 2;
    });
    if (f.n[0] == null) s += 3;
    return s;
  }

  /* Client. read(path) liefert Bytes/Text oder null (Datei fehlt). store (optional) = dauerhafter Zwischenspeicher {get,set}. */
  function create({ read, store = null, base = '/gutessen-daten/', maxMem = 64 } = {}) {
    let manifest = null, dir = '', shardKeys = null;
    const mem = new Map(), stats = { reads: 0, cacheHits: 0 };
    async function file(rel, immutable = true) {
      const path = (immutable ? dir : base) + rel;
      if (immutable && mem.has(path)) { stats.cacheHits++; const v = mem.get(path); mem.delete(path); mem.set(path, v); return v; }
      let raw = immutable && store ? await store.get(path) : null;
      if (raw != null) stats.cacheHits++;
      else { stats.reads++; raw = await read(path); if (raw != null && immutable && store) await store.set(path, raw); }
      const json = await bytesToJson(raw);
      if (immutable && json != null) { mem.set(path, json); if (mem.size > maxMem) mem.delete(mem.keys().next().value); }
      return json;
    }
    async function open() {
      const cur = await file('current.json', false);
      if (!cur || cur.format !== FORMAT) throw new Error('Lebensmittelbestand nicht gefunden');
      if (manifest && manifest.release === cur.release) return manifest;
      dir = base + 'releases/' + cur.release + '/';
      const m = await file('manifest.json');
      if (!m || m.format !== FORMAT || m.formatVersion > FORMAT_VERSION) throw new Error('Lebensmittelbestand hat ein neueres Format. Bitte App aktualisieren.');
      manifest = m; shardKeys = new Set(m.termShards); mem.clear();
      return m;
    }
    async function rows(ranks) {
      const bs = manifest.blockSize, blocks = [...new Set(ranks.map(r => Math.floor(r / bs)))];
      const loaded = Object.fromEntries(await Promise.all(blocks.map(async b => [b, await file('rec/' + b + '.json.gz')])));
      return ranks.map(r => { const b = loaded[Math.floor(r / bs)]; return b && b.rows[r % bs]; }).filter(Boolean);
    }
    async function barcode(code) {
      if (!manifest) await open();
      const g = gtin14(code); if (!g) return [];
      const bucket = await file('gtin/' + gtinBucket(g) + '.json.gz');
      const hits = bucket && bucket.map[g];
      return hits ? hits.map(row => toFood(row, manifest.cols)) : [];
    }
    /* Mehrere Wörter: alle müssen passen (Wortanfang, auch Wortteile aus zusammengesetzten Wörtern laut Index).
       Wörter unter 3 Zeichen filtern nur die geladenen Kandidaten. */
    async function search(q, { limit = 30, candidates = 60, maxBlocks = 4 } = {}) {
      if (!manifest) await open();
      const qt = tokens(q); if (!qt.length) return [];
      const indexed = [...new Set(qt.filter(t => t.length >= MIN_PREFIX))].sort((a, b) => b.length - a.length);
      if (!indexed.length) return [];
      const loaded = [];
      const lists = await Promise.all(indexed.map(async t => {
        const need = termShard(t, shardKeys); if (!need) return [];
        const shards = await Promise.all(need.keys.map(k => file('terms/' + k + '.json.gz')));
        loaded.push(...shards);
        const parts = need.top && shards[0] && shards[0].top ? [undelta(shards[0].top)] : [];
        for (const sh of shards) if (sh) sh.terms.forEach((term, i) => { if (term.startsWith(t)) parts.push(undelta(sh.post[i])); });
        return parts.length ? union(parts) : [];
      }));
      let hit = lists.sort((a, b) => a.length - b.length).reduce((a, b) => intersect(a, b));
      const total = hit.length; hit = hit.slice(0, candidates);
      // Kurzzeilen aus den geladenen Teilindizes; fehlende aus höchstens maxBlocks Datensatzblöcken nachladen
      const sums = new Map();
      for (const sh of loaded) if (sh && sh.sum) for (const r of hit) if (!sums.has(r) && sh.sum[r]) sums.set(r, sh.sum[r]);
      const missing = hit.filter(r => !sums.has(r)), blocks = [];
      for (const r of missing) { const b = Math.floor(r / manifest.blockSize); if (!blocks.includes(b)) { if (blocks.length >= maxBlocks) break; blocks.push(b); } }
      const recs = await Promise.all(blocks.map(b => file('rec/' + b + '.json.gz')));
      blocks.forEach((b, i) => { if (recs[i]) for (const r of missing) if (Math.floor(r / manifest.blockSize) === b) {
        const row = recs[i].rows[r % manifest.blockSize]; if (row) sums.set(r, summaryOf(Object.fromEntries(manifest.cols.map((c, j) => [c, row[j]])))); } });
      const foods = hit.filter(r => sums.has(r)).map(r => ({ f: fromSummary(sums.get(r), r), r }));
      const short = qt.filter(t => t.length < MIN_PREFIX);
      return Object.assign(foods
        .filter(({ f }) => short.every(t => tokens([f.name, f.brand].join(' ')).some(w => w.startsWith(t))))
        .sort((a, b) => score(a.f, qt, a.r) - score(b.f, qt, b.r)).slice(0, limit).map(x => x.f), { total, shown: foods.length });
    }
    /* Vollständiger Datensatz zu einem Treffer (ein Abruf, danach zwischengespeichert). */
    async function full(f) {
      if (!f.light) return f;
      const row = (await rows([f.rank]))[0];
      return row ? toFood(row, manifest.cols) : null;
    }
    return { open, search, barcode, full, stats, get manifest() { return manifest; } };
  }

  /* Lesen aus dem Dropbox-App-Ordner. token() liefert ein gültiges Zugriffstoken. Fehlende Datei → null. */
  function dropboxReader(token, fetchFn = (...a) => fetch(...a)) {
    return async path => {
      const r = await fetchFn('https://content.dropboxapi.com/2/files/download', { method: 'POST',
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
      async set(p, data) { const c = await caches.open(name); await c.put(url(p), new Response(data)); }
    };
  }

  const api = { FORMAT, FORMAT_VERSION, COLS, SUM_COLS, summaryOf, fromSummary, MIN_PREFIX, norm, tokens, gtin14, gtinBucket, termShard, undelta, union, intersect, bytesToJson, toFood, qualityNote, needsReview, confirm, usable, unitOf, STATUS, dedupe, create, dropboxReader, cacheStore };
  if (typeof module !== 'undefined') module.exports = api; else root.FoodDB = api;
})(typeof self !== 'undefined' ? self : this);
