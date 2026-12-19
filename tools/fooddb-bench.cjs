#!/usr/bin/env node
'use strict';
/* Messung mit synthetischem Bestand in Originalgröße (Standard 431.027 Datensätze). Keine echten Daten.
   node tools/fooddb-bench.cjs [anzahl]  → Dateigrößen, Bauzeit, Abrufe und Rechenzeit je Suche (ohne Netz). */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const DB = require('../fooddb.js'), { build } = require('./fooddb-build.cjs');
const N = Number(process.argv[2] || 431027);
let seed = 7; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }; // xorshift32
const pick = a => a[Math.floor(rnd() ** 2 * a.length)]; // schief verteilt wie echte Namen
const BASE = 'hafer weizen roggen dinkel mais reis nudel spaghetti brot brotchen toast keks kuchen torte waffel riegel muesli flocken milch joghurt quark kase sahne butter margarine ol essig senf ketchup mayonnaise sosse suppe bruhe pizza lasagne wurst schinken salami speck hahnchen pute rind schwein lachs thunfisch hering garnelen ei tofu linsen bohnen erbsen kichererbsen tomate gurke paprika zwiebel knoblauch kartoffel karotte apfel birne banane orange zitrone erdbeer himbeer heidelbeer kirsch pfirsich mango ananas traube nuss mandel haselnuss walnuss erdnuss cashew kokos schokolade kakao kaffee tee saft limonade cola wasser bier wein honig zucker marmelade sirup chips cracker popcorn eis pudding'.split(' ');
const MOD = 'bio vollkorn light zero classic natur extra fein zart knusprig cremig mild scharf geraucht gerieben gehackt tiefgekuhlt frisch getrocknet glutenfrei vegan laktosefrei protein mini maxi family'.split(' ');
const words = [...BASE]; for (const a of BASE.slice(0, 60)) for (const b of BASE.slice(20, 80)) if (a !== b && rnd() < 0.25) words.push(a + b); // Zusammensetzungen
const brands = Array.from({ length: 6000 }, (_, i) => 'marke' + i.toString(36));
function rec(i) { const r = rec0(i), n = r.n; if (n[3] != null && n[4] != null && n[4] > n[3]) n[4] = n[3]; return r; }
function rec0(i) {
  const src = i < 82 ? 'own' : i < 82 + 7140 ? 'bls' : 'off';
  const name = [pick(words), rnd() < 0.6 ? pick(words) : '', rnd() < 0.5 ? pick(MOD) : '', rnd() < 0.3 ? pick(MOD) : ''].filter(Boolean).join(' ');
  const code = String(400000000000 + i * 7); const sum = [...code].reverse().reduce((n, c, k) => n + Number(c) * (k % 2 ? 1 : 3), 0); const e = code + ((10 - sum % 10) % 10);
  const miss = () => rnd() < 0.15 ? null : Math.round(rnd() * 300) / 10;
  return { id: src + ':' + (src === 'off' ? e : i), src, srcId: src === 'off' ? e : String(i), gtin: src === 'off' ? e.padStart(14, '0') : null,
    name: name[0].toUpperCase() + name.slice(1), brand: src === 'off' ? pick(brands) : '', maker: '', unit: rnd() < 0.15 ? 'ml' : 'g',
    n: [rnd() < 0.03 ? null : Math.round(rnd() * 600), miss(), miss(), miss(), miss(), miss(), rnd() < 0.2 ? null : Math.round(rnd() * 30) / 10, src === 'bls' ? 50 : null],
    portions: rnd() < 0.3 ? [['Portion', 30]] : [], q: { s: rnd() < 0.1 ? 'ok' : 'unchecked' }, lic: src === 'off' ? 'ODbL-1.0' : src === 'own' ? 'privat' : 'CC-BY-4.0', pop: Math.floor(rnd() ** 4 * 500), asOf: '2026-12-17' };
}
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fooddb-bench-'));
  try {
    let t = Date.now(); const recs = Array.from({ length: N }, (_, i) => rec(i)); const tGen = Date.now() - t;
    t = Date.now(); const r = build(recs, dir, '2026-01-01.1'); const tBuild = Date.now() - t;
    const rel = path.join(dir, 'releases/2026-01-01.1'), size = d => fs.readdirSync(path.join(rel, d)).map(f => fs.statSync(path.join(rel, d, f)).size);
    const stat = d => { const s = size(d).sort((a, b) => a - b); return { dateien: s.length, MB: +(s.reduce((a, b) => a + b, 0) / 1048576).toFixed(1), median_KB: +(s[s.length >> 1] / 1024).toFixed(1), max_KB: +(s[s.length - 1] / 1024).toFixed(1) }; };
    const out = { datensaetze: N, erzeugen_s: tGen / 1000, bauen_s: tBuild / 1000, rec: stat('rec'), gtin: stat('gtin'), terms: stat('terms'),
      full_MB: +(fs.statSync(path.join(rel, 'full.jsonl.gz')).size / 1048576).toFixed(1), manifest_KB: +(fs.statSync(path.join(rel, 'manifest.json')).size / 1024).toFixed(1), suchen: [] };
    const reads = []; const db = DB.create({ read: async p => { reads.push(p); const f = path.join(dir, p.replace(/^\/gutessen-daten\//, '')); return fs.existsSync(f) ? fs.readFileSync(f) : null; } });
    await db.open();
    for (const q of ['haf', 'hafer', 'haferflocken bio', 'joghurt erdbeer', 'schokolade vollkorn', 'kase', 'nuss', 'milch zero', recs[Math.floor(N * 0.7)].brand, 'xyz', 'hafr', 'jogurt erdbeer', 'schokolde', 'spagetti', 'margarnie', 'vollkron brot']) {
      reads.length = 0; t = process.hrtime.bigint(); const res = await db.search(q); const ms = Number(process.hrtime.bigint() - t) / 1e6;
      const kb = reads.reduce((n, p) => n + fs.statSync(path.join(dir, p.replace(/^\/gutessen-daten\//, ''))).size, 0) / 1024;
      out.suchen.push({ q, treffer: res.length, gesamt: res.total, abrufe: reads.length, KB: +kb.toFixed(0), rechnen_ms: +ms.toFixed(1) });
    }
    reads.length = 0; t = process.hrtime.bigint(); const b = await db.barcode(recs[Math.floor(N * 0.5)].srcId);
    out.barcode = { treffer: b.length, abrufe: reads.length, rechnen_ms: +(Number(process.hrtime.bigint() - t) / 1e6).toFixed(1) };
    console.log(JSON.stringify(out, null, 1));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
