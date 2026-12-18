#!/usr/bin/env node
'use strict';
/* Referenz-Export für die Schnittstelle gutessen-fooddb v1 (Entwurf).
   Liest das Austauschformat (eine JSON-Zeile je Datensatz, siehe FOODDB_SCHNITTSTELLE.md) und schreibt eine Ausgabe:
     node tools/fooddb-build.cjs <eingabe.jsonl> <zielordner> <ausgabe-id> [vorherige-ausgabe-id]
   Der Zielordner entspricht dem Dropbox-Ordner /gutessen-daten/. Bestehende Ausgaben werden nie verändert.
   GutEssen Data darf den Export in einer anderen Sprache bauen; Ergebnis und Normalisierung müssen übereinstimmen. */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const DB = require('../fooddb.js');

const BLOCK = 256, SPLIT_AT = 40000, SUM_TOP = 40, SUM_RARE = 200, TOP = 3000, MAX_KEY = 7, VOCAB_MIN = 3, PART_MIN = 4;
const SRC_ORDER = { own: 0, bls: 1, off: 2 };

function readJsonl(file) {
  return fs.readFileSync(file, 'utf8').split('\n').filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch (e) { throw new Error('Zeile ' + (i + 1) + ': ' + e.message); }
  });
}
const LIC = { bls: 'CC-BY-4.0', off: 'ODbL-1.0', own: 'privat' };
function check(r) {
  if (!r.id || !r.src || !r.name || !r.srcId) throw new Error('Pflichtfeld fehlt: ' + JSON.stringify(r).slice(0, 120));
  if (!LIC[r.src]) throw new Error(r.id + ': src nur ' + Object.keys(LIC).join(', '));
  if (r.id !== r.src + ':' + r.srcId) throw new Error(r.id + ': id muss <src>:<srcId> sein');
  if (r.lic !== LIC[r.src]) throw new Error(r.id + ': lic muss für ' + r.src + ' ' + LIC[r.src] + ' sein');
  if (!Array.isArray(r.n) || r.n.length !== 8) throw new Error(r.id + ': n braucht genau 8 Werte (null für unbekannt)');
  r.n.forEach((v, i) => { if (v !== null && !(Number.isFinite(v) && v >= 0 && v <= (i ? 100 : 1000))) throw new Error(r.id + ': n[' + i + '] unplausibel'); });
  if (r.n[3] != null && r.n[4] != null && r.n[4] > r.n[3] + 1e-8) throw new Error(r.id + ': Zucker größer als Kohlenhydrate');
  const st = r.q && r.q.s;
  if (!DB.STATUS.includes(st)) throw new Error(r.id + ': q.s muss einer von ' + DB.STATUS.join(', ') + ' sein');
  if (st === 'basis_unclear' && r.n.some(v => v != null)) throw new Error(r.id + ': bei ungeklärter Bezugsbasis n ganz null, Quellwerte in nRaw');
  if (st === 'basis_unclear' && r.unit !== null) throw new Error(r.id + ': bei ungeklärter Bezugsbasis unit = null');
  if (r.unit === null && st !== 'basis_unclear' && st !== 'withdrawn') throw new Error(r.id + ': unit = null nur mit Status basis_unclear');
  if (r.refRaw != null && typeof r.refRaw !== 'string') throw new Error(r.id + ': refRaw ist Text');
  if (r.nRaw != null && !(Array.isArray(r.nRaw) && r.nRaw.length === 8 && r.nRaw.every(v => v === null || (Number.isFinite(v) && v >= 0)))) throw new Error(r.id + ': nRaw braucht 8 Werte');
  if ((st === 'basis_unclear' || st === 'conflict') && !Array.isArray(r.nRaw)) throw new Error(r.id + ': nRaw ist bei ' + st + ' Pflicht');
  if (r.q.f != null && !(Array.isArray(r.q.f) && r.q.f.every(x => typeof x === 'string' && /^[a-z0-9_:.-]{1,60}$/.test(x)))) throw new Error(r.id + ': q.f ist eine Liste kurzer Kennungen');
  if (r.gtinAlt != null && !(Array.isArray(r.gtinAlt) && r.gtinAlt.every(g => DB.gtin14(g) === g && g !== r.gtin) && new Set(r.gtinAlt).size === r.gtinAlt.length)) throw new Error(r.id + ': gtinAlt nur gültige, andere GTIN-14');
  if (r.gtinAlt && r.gtinAlt.length && !r.gtin) throw new Error(r.id + ': gtinAlt nur zusammen mit gtin');
  if (r.gtin && DB.gtin14(r.gtin) !== r.gtin) throw new Error(r.id + ': gtin muss gültige GTIN-14 sein');
  if (!('unit' in r) || (r.unit !== null && r.unit !== 'g' && r.unit !== 'ml')) throw new Error(r.id + ': unit muss g, ml oder null (unbekannt) sein');
}
const QORDER = { ok: 0, unchecked: 1, conflict: 2, basis_unclear: 3 };
const rankKey = r => [SRC_ORDER[r.src] ?? 3, QORDER[r.q.s] ?? 4, -(r.pop || 0), -r.n.filter(v => v != null).length, DB.norm(r.name)];
function cmp(a, b) { const x = rankKey(a), y = rankKey(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; }
const delta = list => list.map((x, i) => i ? x - list[i - 1] : x);
const gz = obj => zlib.gzipSync(JSON.stringify(obj), { level: 9 });

function build(records, outDir, release, previous, { splitAt = SPLIT_AT } = {}) {
  if (!DB.RELEASE_RE.test(release) || (previous && !DB.RELEASE_RE.test(previous))) throw new Error('Ausgabekennung muss JJJJ-MM-TT.n sein');
  records.forEach(check);
  const ids = new Set(); records.forEach(r => { if (ids.has(r.id)) throw new Error(r.id + ': id doppelt'); ids.add(r.id); });
  const live = records.filter(r => !(r.q && r.q.s === 'withdrawn')).sort(cmp);
  const dir = path.join(outDir, 'releases', release);
  if (fs.existsSync(dir)) throw new Error('Ausgabe ' + release + ' existiert bereits – Ausgaben sind unveränderlich');
  for (const d of ['rec', 'gtin', 'terms']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const files = {}, put = (rel, buf) => { fs.writeFileSync(path.join(dir, rel), buf); files[rel] = { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') }; };
  const row = r => DB.COLS.map(c => c === 'portions' ? (r.portions || []).map(p => Array.isArray(p) ? p : [p.n, p.g]) : r[c] ?? (c === 'n' ? [] : null));

  // Datensätze in Rangfolge, Blöcke zu je BLOCK
  for (let b = 0; b * BLOCK < live.length; b++) put('rec/' + b + '.json.gz', gz({ rows: live.slice(b * BLOCK, (b + 1) * BLOCK).map(row) }));

  // Barcode-Fächer mit vollständigem Datensatz (ein Abruf je Scan)
  const buckets = {};
  live.forEach(r => [r.gtin, ...(r.gtinAlt || [])].filter(Boolean).forEach(g => {
    const b = buckets[DB.gtinBucket(g)] || (buckets[DB.gtinBucket(g)] = {});
    (b[g] || (b[g] = [])).push(row(r));
  }));
  Object.entries(buckets).forEach(([k, map]) => put('gtin/' + k + '.json.gz', gz({ map })));

  // Wortschatz für Wortteile: Wörter, die oft allein stehen (z. B. „joghurt“ → findet „Fruchtjoghurt“)
  const freq = new Map();
  live.forEach(r => new Set(DB.tokens(r.name)).forEach(t => freq.set(t, (freq.get(t) || 0) + 1)));
  const vocab = new Set([...freq].filter(([t, n]) => n >= VOCAB_MIN && t.length >= PART_MIN && !/^\d+$/.test(t)).map(([t]) => t));
  const terms = new Map();
  live.forEach((r, rank) => {
    const set = new Set();
    for (const t of DB.tokens([r.name, r.brand, r.maker, ...(r.kw || [])].join(' '))) {
      if (t.length < DB.MIN_PREFIX) continue;
      set.add(t);
      for (let i = 1; i <= t.length - PART_MIN; i++) if (vocab.has(t.slice(i))) set.add(t.slice(i));
    }
    set.forEach(t => (terms.get(t) || terms.set(t, []).get(t)).push(rank));
  });

  // Teilindizes nach Wortanfang. Zu große Anfänge werden um ein Zeichen verlängert; der Anfang behält „top“.
  const shardKeys = [];
  // Kurzzeilen: für seltene Wörter alle Treffer, sonst die besten SUM_TOP. Gewicht für die Aufteilung: Kurzzeile ≈ 20 Einträge.
  const sumFor = list => { const set = new Set(); list.forEach(([, p]) => (p.length <= SUM_RARE ? p : p.slice(0, SUM_TOP)).forEach(r => set.add(r))); return set; };
  const sumObj = (set, extra = []) => { const o = {}; [...set, ...extra].sort((a, b) => a - b).forEach(r => { o[r] = DB.summaryOf(live[r]); }); return o; };
  function shard(key, list) {
    const sums = sumFor(list), size = list.reduce((n, [, p]) => n + p.length, 0) + sums.size * 20;
    if (size > splitAt && key.length < MAX_KEY) {
      const own = list.filter(([t]) => t.length === key.length), groups = new Map();
      list.filter(([t]) => t.length > key.length).forEach(e => { const k = e[0].slice(0, key.length + 1); (groups.get(k) || groups.set(k, []).get(k)).push(e); });
      const top = [...new Set(list.flatMap(([, p]) => p.slice(0, TOP)))].sort((a, b) => a - b).slice(0, TOP);
      put('terms/' + key + '.json.gz', gz({ p: key, terms: own.map(e => e[0]), post: own.map(e => delta(e[1])), top: delta(top), sum: sumObj(sumFor(own), top.slice(0, SUM_TOP)) }));
      shardKeys.push(key);
      groups.forEach((l, k) => shard(k, l));
      return;
    }
    put('terms/' + key + '.json.gz', gz({ p: key, terms: list.map(e => e[0]), post: list.map(e => delta(e[1])), sum: sumObj(sums) }));
    shardKeys.push(key);
  }
  const byPre = new Map();
  [...terms].sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(e => { const k = e[0].slice(0, DB.MIN_PREFIX); (byPre.get(k) || byPre.set(k, []).get(k)).push(e); });
  byPre.forEach((l, k) => shard(k, l));

  const counts = { records: live.length, withdrawn: records.length - live.length, gtins: Object.values(buckets).reduce((n, b) => n + Object.keys(b).length, 0) };
  for (const s of Object.keys(SRC_ORDER)) counts[s] = live.filter(r => r.src === s).length;
  const manifest = { format: DB.FORMAT, formatVersion: DB.FORMAT_VERSION, release, previous: previous || null, created: new Date().toISOString(),
    cols: DB.COLS, sumCols: DB.SUM_COLS, blockSize: BLOCK, blocks: Math.ceil(live.length / BLOCK), minPrefix: DB.MIN_PREFIX, termShards: shardKeys.sort(), counts,
    sources: [
      { src: 'bls', name: 'Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut', lic: 'CC-BY-4.0' },
      { src: 'off', name: 'Open Food Facts', lic: 'ODbL-1.0' },
      { src: 'own', name: 'Eigene Lebensmittel GutEssen Data', lic: 'privat' }] };
  // Änderungsliste zur Vorgängerausgabe (für spätere Offline-Datenbank)
  if (previous) {
    const prevDump = path.join(outDir, 'releases', previous, 'full.jsonl.gz');
    if (fs.existsSync(prevDump)) {
      const old = new Map(zlib.gunzipSync(fs.readFileSync(prevDump)).toString().split('\n').filter(Boolean).map(l => { const r = JSON.parse(l); return [r.id, r]; }));
      const now = new Map(live.map(r => [r.id, r])), ops = [];
      now.forEach((r, id) => { if (!old.has(id) || JSON.stringify(old.get(id)) !== JSON.stringify(r)) ops.push({ op: 'upsert', rec: r }); });
      old.forEach((r, id) => { if (!now.has(id)) ops.push({ op: 'withdraw', id }); });
      put('changes.jsonl.gz', zlib.gzipSync(ops.map(o => JSON.stringify(o)).join('\n'), { level: 9 }));
      manifest.changes = { from: previous, upserts: ops.filter(o => o.op === 'upsert').length, withdrawals: ops.filter(o => o.op === 'withdraw').length };
    }
  }
  put('full.jsonl.gz', zlib.gzipSync(live.map(r => JSON.stringify(r)).join('\n'), { level: 9 }));
  put('checksums.json.gz', gz(files));
  manifest.checksumsSha256 = files['checksums.json.gz'].sha256; // verankert die Prüfsummenliste im Manifest
  const mbuf = Buffer.from(JSON.stringify(manifest));
  fs.writeFileSync(path.join(dir, 'manifest.json'), mbuf);
  // Zeiger zuletzt schreiben: erst wenn die ganze Ausgabe da ist, sehen die Apps sie
  fs.writeFileSync(path.join(outDir, 'current.json'), JSON.stringify({ format: DB.FORMAT, formatVersion: DB.FORMAT_VERSION, release,
    manifestSha256: crypto.createHash('sha256').update(mbuf).digest('hex') }));
  const bytes = Object.values(files).reduce((n, f) => n + f.bytes, 0);
  return { manifest, files: Object.keys(files).length + 1, bytes };
}

if (require.main === module) {
  const [input, out, release, previous] = process.argv.slice(2);
  if (!input || !out || !release) { console.error('Aufruf: node tools/fooddb-build.cjs <eingabe.jsonl> <zielordner> <ausgabe-id> [vorherige]'); process.exit(2); }
  const t = Date.now(), r = build(readJsonl(input), out, release, previous);
  console.log(`Ausgabe ${release}: ${r.manifest.counts.records} Datensätze, ${r.files} Dateien, ${(r.bytes / 1048576).toFixed(1)} MB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
module.exports = { build, readJsonl };
