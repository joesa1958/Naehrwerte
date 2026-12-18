'use strict';
/* Schnittstelle gutessen-fooddb v1: Export → Dropbox-Ordner → Suche/Barcode im Client. Nur synthetische Daten. */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict'), zlib = require('node:zlib'), crypto = require('node:crypto');
const DB = require('../fooddb.js'), { build, readJsonl } = require('../tools/fooddb-build.cjs');
const V = require('./data/fooddb-vectors.json');

function ean(body) { const s = String(body).padStart(12, '0'); const sum = [...s].reverse().reduce((n, c, i) => n + Number(c) * (i % 2 ? 1 : 3), 0); return s + ((10 - sum % 10) % 10); }
const q = s => ({ s });
function records() {
  const r = [
    { id: 'bls:C133000', src: 'bls', srcId: 'C133000', name: 'Hafer Flocken', unit: 'g', n: [348, 13.2, 6.7, 53.3, 0.7, 11, 0, 10.1], q: q('ok'), lic: 'CC-BY-4.0' },
    { id: 'bls:M111000', src: 'bls', srcId: 'M111000', name: 'Joghurt 3,5 % Fett', unit: 'g', n: [61, 3.3, 3.5, 4, 4, 0, 0.1, 87], q: q('ok'), lic: 'CC-BY-4.0' },
    { id: 'own:k1', src: 'own', srcId: 'k1', name: 'Anne Müsli', unit: 'g', n: [380, 10, 8, 60, 12, 9, 0.1, null], q: q('ok'), lic: 'privat' },
    { id: 'off:4006040001515', src: 'off', srcId: '4006040001515', gtin: '04006040001515', name: 'Mandelmus', brand: 'Rapunzel', maker: 'Rapunzel Naturkost', unit: 'g',
      n: [649, 24, 55, 6, 4.3, 12, 0.02, null], portions: [['Portion', 15]], q: q('ok'), lic: 'ODbL-1.0', pop: 50, asOf: '2026-12-17' },
    { id: 'off:4000000000013', src: 'off', srcId: '4000000000013', gtin: '04000000000013', name: 'Erdbeer Fruchtjoghurt', brand: 'Testhof', unit: 'g',
      n: [95, 3, 2.5, 15, 14, null, null, null], q: q('unchecked'), lic: 'ODbL-1.0', pop: 5, dup: 'fj-testhof' },
    { id: 'off:4000000000020', src: 'off', srcId: '4000000000020', gtin: '04000000000020', name: 'Fruchtjoghurt Erdbeere', brand: 'Testhof', unit: 'g',
      n: [95, 3, 2.5, 15, 14, null, null, null], q: q('unchecked'), lic: 'ODbL-1.0', pop: 1, dup: 'fj-testhof' },
    { id: 'off:4000000000037', src: 'off', srcId: '4000000000037', gtin: '04000000000037', name: 'Alter Riegel', unit: 'g', n: [400, 5, 20, 50, 30, 2, 0.2, null], q: q('withdrawn'), lic: 'ODbL-1.0' },
    { id: 'off:4000000000068', src: 'off', srcId: '4000000000068', gtin: '04000000000068', name: 'Pesto Genovese', brand: 'Testhof', unit: null, refRaw: 'je Portion (unklar)',
      n: [null, null, null, null, null, null, null, null], nRaw: [120, 1.5, 12, 2, 1, null, 0.9, null], q: { s: 'basis_unclear', f: ['basis_unclear'] }, lic: 'ODbL-1.0' },
    { id: 'off:4000000000075', src: 'off', srcId: '4000000000075', gtin: '04000000000075', name: 'Pesto Rosso', brand: 'Testhof', unit: 'g',
      n: [null, 5, 30, 8, 6, 2, 2.1, null], nRaw: [180, 5, 30, 8, 6, 2, 2.1, null], q: { s: 'conflict', f: ['kcal_mismatch'] }, lic: 'ODbL-1.0' },
    { id: 'off:4000000000044', src: 'off', srcId: '4000000000044', gtin: '04000000000044', name: 'Haferdrink Barista', brand: 'Oatly', unit: 'ml', n: [59, 1, 3, 6.6, 4, 0.8, 0.1, null], q: q('ok'), lic: 'ODbL-1.0', pop: 30 },
    { id: 'off:4000000000051', src: 'off', srcId: '4000000000051', gtin: '04000000000051', name: 'Kräutertee', unit: 'ml', n: [null, null, null, null, null, null, null, null], q: q('unchecked'), lic: 'ODbL-1.0' }
  ];
  // Füllbestand, damit mehrere Blöcke, Teilindizes und eine Aufteilung entstehen
  for (let i = 0; i < 6000; i++) r.push({ id: 'off:' + ean(5000000 + i), src: 'off', srcId: ean(5000000 + i), gtin: ean(5000000 + i).padStart(14, '0'),
    name: ['Schokolade', 'Schinken', 'Schmand', 'Hafer Keks', 'Joghurt Natur'][i % 5] + ' Sorte ' + i, brand: 'Marke' + (i % 40), unit: 'g',
    n: [500, 5, 25, 60, 40, 3, 0.3, null], q: q(i % 3 ? 'unchecked' : 'ok'), lic: 'ODbL-1.0', pop: i % 97 });
  return r;
}
let checks = 0; const ok = (...a) => { checks++; assert.ok(...a); }, eq = (...a) => { checks++; assert.equal(...a); }, deq = (...a) => { checks++; assert.deepEqual(...a); };
const rejects = async (p, re, m) => { checks++; await assert.rejects(p, re, m); }, throws = (f, re, m) => { checks++; assert.throws(f, re, m); };

(async () => {
  for (const [a, b] of V.tokens) eq(DB.tokens(a).join(' '), b, 'Normalisierung ' + a);
  for (const [a, b] of V.gtin) eq(DB.gtin14(a), b, 'GTIN ' + a);
  for (const [a, b] of V.bucket) eq(DB.gtinBucket(a), b);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gutessen-fooddb-'));
  try {
    const recs = records(), A = '2026-12-18.1', B = '2026-12-25.1', X = '2026-12-31.1', opt = { splitAt: 1000 };
    const res = build(recs, dir, A, null, opt);
    eq(res.manifest.counts.records, recs.length - 1, 'zurückgezogene Datensätze nicht im Suchbestand');
    ok(res.manifest.blocks >= 6);
    ok(/^[0-9a-f]{64}$/.test(res.manifest.checksumsSha256), 'Prüfsummenliste im Manifest verankert');
    throws(() => build(recs, dir, A), /unveränderlich/);

    let reads = [], fail = null;
    const read = async p => { reads.push(p); if (fail) fail(p); const f = path.join(dir, p.replace(/^\/gutessen-daten\//, '')); return fs.existsSync(f) ? fs.readFileSync(f) : null; };
    const store = DB.memoryStore();
    const db = DB.create({ read, store });
    await db.open();
    ok(db.anchored, 'verankerte Ausgabe');
    eq(db.release, A);

    // Barcode: ein Abruf; ungültige, reine Null- und zurückgezogene Codes → nichts
    reads = [];
    const [m] = await db.barcode('4006040001515');
    eq(reads.length, 1);
    eq(m.id, 'off-4006040001515', 'ID wie bisherige OFF-Einträge');
    eq(m.ean, '4006040001515');
    eq(m.release, A, 'Treffer kennt seine Ausgabe');
    deq(m.portions, [{ n: 'Portion', g: 15 }]);
    eq(m.n[7], null, 'fehlender Wasserwert bleibt null');
    eq(DB.qualityNote(m), null, 'geprüft und vollständig: kein Hinweis');
    deq(await db.barcode('4000000000037'), [], 'Rücknahme nicht per Code');
    deq(await db.barcode('4000000000038'), [], 'falsche Prüfziffer');
    deq(await db.barcode('00000000'), [], 'reine Nullen');
    deq(await db.barcode('00000000000000'), []);

    // Textsuche
    eq((await db.search('hafer'))[0].id, 'bls-C133000');
    eq((await db.search('haferd'))[0].id, 'off-4000000000044', 'Wortanfang');
    const rap = (await db.search('rapunzel'))[0];
    eq(rap.name, 'Mandelmus'); ok(rap.light); eq(rap.release, A);
    const rapFull = await db.full(rap);
    deq(rapFull.portions, [{ n: 'Portion', g: 15 }]);
    eq(rapFull.n[2], 55, 'vollständige acht Werte nach Auswahl');
    eq((await db.search('naturkost mandel'))[0].id, 'off-4006040001515');
    eq((await db.search('oatly barista')).length, 1);
    const jo = await db.search('joghurt erdbeer');
    deq(jo.map(f => f.id).sort(), ['off-4000000000013', 'off-4000000000020'], 'Wortteil „joghurt“ in „Fruchtjoghurt“');
    eq(DB.dedupe(jo).length, 1, 'Dublettengruppe nur einmal');
    eq((await db.search('riegel')).length, 0, 'Rücknahme nicht per Text');
    eq((await db.search('mandelmus ra')).length, 1, 'kurzes Wort filtert');
    eq((await db.search('xyzabc')).length, 0);

    // Suchgrenzen sichtbar
    const sh = await db.search('ha');
    eq(sh.reason, 'short'); ok(/mindestens 3/.test(DB.searchHint(sh)));
    const sch = await db.search('sch');
    eq(sch.length, 30); ok(sch.limited && sch.total > 30); ok(/30 von \d+ Treffern/.test(DB.searchHint(sch)));
    eq(DB.searchHint(await db.search('rapunzel')), '');
    ok(res.manifest.termShards.some(k => k.length > 3 && k.startsWith('sch')), 'Aufteilung großer Anfänge');
    ok((await db.search('schink sorte 1')).every(f => /^Schinken/.test(f.name)));

    // Fehlende Werte, Qualität, Prüfpflicht
    const tee = (await db.search('krautertee'))[0];
    eq(tee.n[0], null); eq(DB.qualityNote(tee), 'ohne kcal'); ok(DB.needsReview(tee));
    eq(DB.qualityNote(jo[0]), 'ungeprüft · 2 fehlen');
    const joFull = await db.full(jo[0]);
    ok(!DB.needsReview(joFull) && DB.usable(joFull), 'geklärte Basis, Prüfung offen: verwendbar');
    const pesto = await db.search('pesto');
    deq(pesto.map(f => f.name).sort(), ['Pesto Genovese', 'Pesto Rosso']);
    pesto.forEach(f => eq(DB.qualityNote(f), 'Werte prüfen'));
    const [gen] = await db.barcode('4000000000068');
    ok(DB.needsReview(gen)); ok(gen.n.every(v => v === null)); eq(gen.catalog.raw[0], 120);
    eq(gen.unit, null, 'unbekannte Basis bleibt null'); eq(gen.catalog.refRaw, 'je Portion (unklar)');
    eq(pesto.find(f => f.name === 'Pesto Genovese').unit, null, 'auch in der Trefferzeile null');
    eq(DB.usable(gen), false);
    ok(pesto.every(f => DB.needsReview(f) && !DB.usable(f)), 'Trefferzeilen nie direkt übernehmbar');
    const [ros] = await db.barcode('4000000000075');
    ok(DB.needsReview(ros)); eq(ros.n[0], null); eq(ros.n[2], 30);
    const vals = [120, 1.5, 12, 2, 1, null, 0.9, null];
    throws(() => DB.confirm(gen, { n: vals, confirmed: true }), /Bezugsbasis/);
    throws(() => DB.confirm(gen, { unit: 'kg', n: vals, confirmed: true }), /Bezugsbasis/);
    throws(() => DB.confirm(gen, { unit: 'g', n: vals }), /nicht bestätigt/);
    throws(() => DB.confirm(gen, { unit: 'g', confirmed: true }), /unvollständig/);
    throws(() => DB.confirm(pesto[0], { unit: 'g', n: vals, confirmed: true }), /vollständigen Datensatz/);
    const conf = DB.confirm(gen, { unit: 'g', n: vals, confirmed: true });
    ok(DB.usable(conf) && conf.unit === 'g' && conf.n[0] === 120 && conf.catalog.confirmed.unit === 'g');
    eq(gen.unit, null, 'Bestätigung ändert den Katalogdatensatz nicht');
    eq(DB.toFood({ id: 'off:1', src: 'off', srcId: '1', name: 'x', unit: 'kg', n: [] }).unit, null);

    // Zwischenspeicher: wiederholte Suche ohne neue Abrufe; beschädigter Eintrag wird neu geladen
    reads = []; await db.search('hafer'); eq(reads.length, 0);
    const key = [...store.m.keys()].find(k => k.endsWith('/gtin/151.json.gz'));
    ok(key, 'Barcode-Fach im Zwischenspeicher');
    store.m.set(key, new Uint8Array([1, 2, 3]));
    const db2 = DB.create({ read, store });
    eq((await db2.barcode('4006040001515')).length, 1);
    eq(db2.stats.repaired, 1, 'beschädigter Cache-Eintrag ersetzt'); ok(store.m.get(key).length > 3);

    // Vorrang eigener Lebensmittel: gleiche GTIN nicht doppelt
    eq(DB.dedupe([{ id: 'off-4006040001515', ean: '4006040001515', name: 'Mandelmus (unser)' }], await db.search('mandelmus')).length, 1);

    // Folgeausgabe: andere Ränge (Hafer Flocken entfällt), Änderungsliste, Treffer bleibt an seiner Ausgabe
    const next = recs.filter(r => r.id !== 'off:4000000000044' && r.id !== 'bls:C133000').map(r => r.id === 'bls:M111000' ? { ...r, n: [62, ...r.n.slice(1)] } : r);
    next.push({ id: 'bls:C133001', src: 'bls', srcId: 'C133001', name: 'Hafer Kleie', unit: 'g', n: [320, 17, 7, 40, 1, 15, 0, 9], q: q('ok'), lic: 'CC-BY-4.0' });
    const hitA = (await db.search('rapunzel'))[0], blsA = (await db.search('joghurt fett'))[0];
    eq(blsA.id, 'bls-M111000');
    const r2 = build(next, dir, B, A, opt);
    deq(r2.manifest.changes, { from: A, upserts: 2, withdrawals: 2 });
    const ops = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'releases', B, 'changes.jsonl.gz'))).toString().split('\n').map(JSON.parse);
    ok(ops.some(o => o.op === 'withdraw' && o.id === 'off:4000000000044'));
    reads = []; await Promise.all([db.open(), db.open(), db.open()]);
    eq(reads.filter(p => p.endsWith('current.json')).length, 1, 'gleichzeitige Prüfungen nur einmal');
    eq(db.release, B);
    eq((await db.search('joghurt fett'))[0].n[0], 62);
    eq((await db.full(hitA)).catalog.id, 'off:4006040001515', 'alter Treffer liefert dasselbe Produkt');
    eq((await db.full(blsA)).n[0], 61, 'alter Treffer aus seiner Ausgabe');
    // Alte Ausgabe nicht mehr verfügbar: per GTIN in der aktiven, ohne GTIN Hinweis „neu suchen“
    await rejects(db.full({ ...blsA, release: '2026-01-01.1' }), e => e.code === 'stale' && /neu suchen/.test(e.message));
    eq((await db.full({ ...hitA, release: '2026-01-01.1', rank: 0 })).catalog.id, 'off:4006040001515', 'Ersatz nur per stabiler ID');
    await rejects(db.full({ ...hitA, catalog: { ...hitA.catalog, id: 'off:4000000000099', gtin: '04000000000099' } }), e => e.code === 'stale', 'nie ein anderes Produkt am selben Rang');
    ok(fs.existsSync(path.join(dir, 'releases', A, 'manifest.json')), 'alte Ausgabe bleibt');

    // Integrität: falscher Hash im Zeiger → vorherige geprüfte Ausgabe bleibt aktiv
    const curPath = path.join(dir, 'current.json'), good = fs.readFileSync(curPath), ptr = JSON.parse(good);
    fs.writeFileSync(curPath, JSON.stringify({ ...ptr, manifestSha256: 'a'.repeat(64) }));
    await rejects(DB.create({ read }).open(), e => e.code === 'corrupt', 'falscher Hash ohne geprüften Stand → Fehler');
    await db.open(); eq(db.release, B); eq(db.lastError.code, 'corrupt', 'Fehler gemeldet, Stand bleibt');
    fs.writeFileSync(curPath, JSON.stringify({ ...ptr, formatVersion: 2 }));
    await rejects(DB.create({ read }).open(), e => e.code === 'format');
    fs.writeFileSync(curPath, JSON.stringify({ ...ptr, release: '../x' }));
    await rejects(DB.create({ read }).open(), e => e.code === 'pointer');
    fs.writeFileSync(curPath, good);
    fail = () => { throw new Error('HTTP 429'); };
    await rejects(DB.create({ read }).open(), e => e.code === 'offline', '429/offline ohne Stand');
    await db.open(); eq(db.release, B, '429/offline mit Stand: weiterarbeiten'); fail = null;

    // Fehlende oder beschädigte Datei der neuen Ausgabe → Rückfall auf die vorherige geprüfte Ausgabe
    const dbF = DB.create({ read });
    const ptrA = { ...ptr, release: A, manifestSha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'releases', A, 'manifest.json'))).digest('hex') };
    fs.writeFileSync(curPath, JSON.stringify(ptrA)); await dbF.open(); eq(dbF.release, A);
    fs.writeFileSync(curPath, good); await dbF.open(); eq(dbF.release, B);
    const shard = path.join(dir, 'releases', B, 'terms', 'pes.json.gz'), shardBytes = fs.readFileSync(shard);
    fs.writeFileSync(shard, zlib.gzipSync('{"p":"pes","terms":[],"post":[]}'));
    eq((await dbF.search('pesto')).length, 2, 'manipulierter Teilindex verworfen, vorherige Ausgabe genutzt');
    eq(dbF.stats.fallbacks, 1); eq(dbF.release, A); eq(dbF.lastError.code, 'corrupt');
    fs.writeFileSync(shard, shardBytes);
    fs.renameSync(shard, shard + '.weg');
    await rejects(DB.create({ read }).search('pesto'), e => e.code === 'missing', 'fehlende Datei ohne Rückfall: klare Meldung');
    fs.renameSync(shard + '.weg', shard);

    // Ältere v1-Ausgabe ohne Anker (z. B. Pilot 2026-12-18.1): lesbar, Prüfsummen schützen vor Beschädigung
    const mp = path.join(dir, 'releases', B, 'manifest.json'), mo = JSON.parse(fs.readFileSync(mp)); delete mo.checksumsSha256;
    const mb = Buffer.from(JSON.stringify(mo)); fs.writeFileSync(mp, mb);
    fs.writeFileSync(curPath, JSON.stringify({ ...ptr, manifestSha256: crypto.createHash('sha256').update(mb).digest('hex') }));
    const dbU = DB.create({ read }); await dbU.open();
    eq(dbU.anchored, false); eq((await dbU.search('pesto')).length, 2);

    // Aufbau: Schema-Prüfungen
    const base = recs[0], bad = o => [{ ...base, ...o }];
    throws(() => build(bad({ q: { s: 'basis_unclear' } }), dir, X), /n ganz null|unit = null|nRaw/);
    throws(() => build(bad({ q: { s: 'vielleicht' } }), dir, X), /q.s muss/);
    throws(() => build(bad({ unit: null }), dir, X), /unit = null nur/);
    throws(() => build(bad({ unit: 'kg' }), dir, X), /unit muss/);
    const noUnit = { ...base }; delete noUnit.unit; throws(() => build([noUnit], dir, X), /unit muss/);
    throws(() => build(bad({ lic: undefined }), dir, X), /lic muss/);
    throws(() => build(bad({ lic: 'ODbL-1.0' }), dir, X), /lic muss/);
    throws(() => build(bad({ src: 'fddb', id: 'fddb:C133000' }), dir, X), /src nur/);
    throws(() => build(bad({ id: 'bls:X' }), dir, X), /id muss/);
    throws(() => build([base, base], dir, X), /doppelt/);
    throws(() => build([{ ...recs[8], nRaw: undefined }], dir, X), /nRaw ist bei conflict Pflicht/);
    throws(() => build([{ ...recs[7], nRaw: null }], dir, X), /nRaw ist bei basis_unclear Pflicht/);
    throws(() => build(bad({ q: { s: 'ok', f: 'kaputt' } }), dir, X), /q.f/);
    throws(() => build([{ ...recs[3], gtinAlt: ['123'] }], dir, X), /gtinAlt/);
    throws(() => build([{ ...recs[3], gtinAlt: [recs[3].gtin] }], dir, X), /gtinAlt/);
    throws(() => build([{ ...recs[3], gtin: '00000000000000' }], dir, X), /gültige GTIN/);
    throws(() => build([base], dir, 'falsch'), /Ausgabekennung/);
    ok(!fs.existsSync(path.join(dir, 'releases', X)), 'abgelehnter Aufbau legt nichts an');

    // Dropbox-Leser: fehlende Datei = null, sonst Fehler
    const rd = DB.dropboxReader(async () => 'T', async (u, o) => { eq(JSON.parse(o.headers['Dropbox-API-Arg']).path, '/gutessen-daten/x'); return new Response('{}', { status: 409 }); });
    eq(await rd('/gutessen-daten/x'), null);
    await rejects(DB.dropboxReader(async () => 'T', async () => new Response('', { status: 429 }))('/x'), /429/);

    // Beispieldaten für GutEssen Data lassen sich bauen
    const bsp = build(readJsonl(path.join(__dirname, 'data/fooddb-beispiel.jsonl')), path.join(dir, 'beispiel'), A);
    deq(bsp.manifest.counts, { records: 10, withdrawn: 1, gtins: 7, own: 1, bls: 2, off: 7 });

    // Produktive App kennt keinen Pfad zum Bestand; Anbindung nur über den Testpfad (siehe 18-katalog-app)
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    ok(!/gutessen-daten/.test(html), 'kein Pfad zum Bestand in index.html');
    console.log(`Lebensmittelbestand-Schnittstelle ${checks} bestanden`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
