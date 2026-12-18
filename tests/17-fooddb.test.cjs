'use strict';
/* Schnittstelle gutessen-fooddb v1 (Entwurf): Export → Dropbox-Ordner → Suche/Barcode im Client. Nur synthetische Daten. */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict'), zlib = require('node:zlib');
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

(async () => {
  for (const [a, b] of V.tokens) assert.equal(DB.tokens(a).join(' '), b, 'Normalisierung ' + a);
  for (const [a, b] of V.gtin) assert.equal(DB.gtin14(a), b, 'GTIN ' + a);
  for (const [a, b] of V.bucket) assert.equal(DB.gtinBucket(a), b);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gutessen-fooddb-'));
  try {
    const recs = records();
    const res = build(recs, dir, '2026-12-18.1', null, { splitAt: 1000 });
    assert.equal(res.manifest.counts.records, recs.length - 1, 'zurückgezogene Datensätze nicht im Suchbestand');
    assert.ok(res.manifest.blocks >= 6);
    assert.throws(() => build(recs, dir, '2026-12-18.1'), /unveränderlich/);

    const reads = [];
    const read = async p => { reads.push(p); const f = path.join(dir, p.replace(/^\/gutessen-daten\//, '')); return fs.existsSync(f) ? fs.readFileSync(f) : null; };
    const db = DB.create({ read });
    await db.open();

    // Barcode: ein Abruf, auch mit 13-stelliger Eingabe; zurückgezogen → nichts
    reads.length = 0;
    const [m] = await db.barcode('4006040001515');
    assert.equal(reads.length, 1);
    assert.equal(m.id, 'off-4006040001515', 'ID wie bisherige OFF-Einträge');
    assert.equal(m.ean, '4006040001515');
    assert.deepEqual(m.portions, [{ n: 'Portion', g: 15 }]);
    assert.equal(m.n[7], null, 'fehlender Wasserwert bleibt null');
    assert.equal(DB.qualityNote(m), null, 'geprüft und vollständig: kein Hinweis');
    assert.deepEqual(await db.barcode('4000000000037'), []);
    assert.deepEqual(await db.barcode('4000000000038'), [], 'falsche Prüfziffer');

    // Textsuche: eigene vor BLS vor OFF, Marke und Hersteller durchsuchbar, mehrere Wörter, Wortteile
    const ha = await db.search('hafer');
    assert.equal(ha[0].id, 'bls-C133000');
    assert.equal((await db.search('haferd'))[0].id, 'off-4000000000044', 'Wortanfang');
    const rap = (await db.search('rapunzel'))[0];
    assert.equal(rap.name, 'Mandelmus');
    assert.ok(rap.light, 'Trefferliste aus Kurzzeilen');
    const rapFull = await db.full(rap);
    assert.deepEqual(rapFull.portions, [{ n: 'Portion', g: 15 }]);
    assert.equal(rapFull.n[2], 55, 'vollständige acht Werte nach Auswahl');
    assert.equal((await db.search('naturkost mandel'))[0].id, 'off-4006040001515');
    assert.equal((await db.search('oatly barista')).length, 1);
    const jo = await db.search('joghurt erdbeer');
    assert.deepEqual(jo.map(f => f.id).sort(), ['off-4000000000013', 'off-4000000000020'], 'Wortteil „joghurt“ in „Fruchtjoghurt“');
    assert.equal(DB.dedupe(jo).length, 1, 'Dublettengruppe nur einmal');
    assert.equal((await db.search('riegel')).length, 0, 'zurückgezogen nicht suchbar');
    assert.equal((await db.search('mandelmus ra')).length, 1, 'kurzes Wort filtert');
    assert.equal((await db.search('xyzabc')).length, 0);

    // Großer Wortanfang: „sch“ nutzt die Bestenliste, „schink“ die feine Unterteilung
    assert.ok(res.manifest.termShards.some(k => k.length > 3 && k.startsWith('sch')), 'Aufteilung großer Anfänge');
    reads.length = 0;
    const sch = await db.search('sch');
    assert.equal(sch.length, 30);
    assert.ok(reads.filter(p => p.includes('/terms/')).length === 1);
    assert.ok((await db.search('schink')).every(f => /^Schinken/.test(f.name)));
    const s2 = await db.search('schink sorte 1');
    assert.ok(s2.length > 0 && s2.every(f => /^Schinken/.test(f.name)));

    // Fehlende Nährwerte: null, Hinweis
    const tee = (await db.search('krautertee'))[0];
    assert.equal(tee.n[0], null);
    assert.equal(DB.qualityNote(tee), 'ohne kcal');
    assert.ok(DB.needsReview(tee), 'ohne kcal keine automatische Übernahme');
    assert.equal(DB.qualityNote(jo[0]), 'ungeprüft · 2 fehlen');
    assert.ok(!DB.needsReview(await db.full(jo[0])), 'geklärte Bezugsbasis, Prüfung offen: verwendbar mit Kennzeichnung');

    // Ungeklärte Bezugsbasis und Widerspruch: auffindbar per Text und Barcode, aber keine automatische Übernahme
    const pesto = await db.search('pesto');
    assert.deepEqual(pesto.map(f => f.name).sort(), ['Pesto Genovese', 'Pesto Rosso']);
    pesto.forEach(f => assert.equal(DB.qualityNote(f), 'Werte prüfen'));
    const [gen] = await db.barcode('4000000000068');
    assert.ok(DB.needsReview(gen));
    assert.ok(gen.n.every(v => v === null), 'keine Werte zur Übernahme');
    assert.equal(gen.catalog.raw[0], 120, 'Quellwerte nur zur Ansicht');
    assert.equal(gen.unit, null, 'unbekannte Bezugsbasis bleibt null, keine Umwandlung in g oder ml');
    assert.equal(gen.catalog.refRaw, 'je Portion (unklar)');
    assert.equal(pesto.find(f => f.name === 'Pesto Genovese').unit, null, 'auch in der Trefferzeile null');
    assert.equal(DB.usable(gen), false, 'keine automatische Übernahme');
    assert.ok(pesto.every(f => DB.needsReview(f) && !DB.usable(f)), 'Trefferzeilen nie direkt übernehmbar');
    // Manuelle Übernahme nur nach geklärter Bezugsbasis und ausdrücklicher Bestätigung
    const vals = [120, 1.5, 12, 2, 1, null, 0.9, null];
    assert.throws(() => DB.confirm(gen, { n: vals, confirmed: true }), /Bezugsbasis/);
    assert.throws(() => DB.confirm(gen, { unit: 'kg', n: vals, confirmed: true }), /Bezugsbasis/);
    assert.throws(() => DB.confirm(gen, { unit: 'g', n: vals }), /nicht bestätigt/);
    assert.throws(() => DB.confirm(gen, { unit: 'g', confirmed: true }), /unvollständig/);
    assert.throws(() => DB.confirm(pesto[0], { unit: 'g', n: vals, confirmed: true }), /vollständigen Datensatz/);
    const ok = DB.confirm(gen, { unit: 'g', n: vals, confirmed: true });
    assert.ok(DB.usable(ok) && ok.unit === 'g' && ok.n[0] === 120 && ok.catalog.confirmed.unit === 'g');
    assert.equal(gen.unit, null, 'Bestätigung ändert den Katalogdatensatz nicht');
    assert.equal(DB.toFood({ id: 'off:1', src: 'off', srcId: '1', name: 'x', unit: 'kg', n: [] }).unit, null, 'unbekannte Angabe → null');
    assert.equal(DB.toFood({ id: 'off:1', src: 'off', srcId: '1', name: 'x', n: [] }).unit, null, 'fehlende Angabe → null');
    const [ros] = await db.barcode('4000000000075');
    assert.ok(DB.needsReview(ros));
    assert.equal(ros.n[0], null, 'widersprüchlicher Wert nicht übernommen');
    assert.equal(ros.n[2], 30, 'unstrittige Werte bleiben');
    assert.throws(() => build([{ ...recs[0], id: 'x', q: { s: 'basis_unclear' } }], dir, 'falsch.1'), /n ganz null/);
    assert.throws(() => build([{ ...recs[0], id: 'x', q: { s: 'vielleicht' } }], dir, 'falsch.2'), /q.s muss/);
    assert.throws(() => build([{ ...recs[0], id: 'x', unit: null }], dir, 'falsch.3'), /unit = null nur/);
    assert.throws(() => build([{ ...recs[3], id: 'x', unit: 'g', n: Array(8).fill(null), q: { s: 'basis_unclear' } }], dir, 'falsch.4'), /unit = null/);
    const noUnit = { ...recs[0], id: 'x' }; delete noUnit.unit;
    assert.throws(() => build([noUnit], dir, 'falsch.5'), /unit muss/);
    assert.throws(() => build([{ ...recs[0], id: 'x', unit: 'kg' }], dir, 'falsch.6'), /unit muss/);

    // Zwischenspeicher: wiederholte Suche ohne neue Abrufe
    reads.length = 0; await db.search('hafer'); assert.equal(reads.length, 0);

    // Vorrang eigener Lebensmittel in der App: gleiche GTIN wird nicht doppelt gezeigt
    const mine = [{ id: 'off-4006040001515', ean: '4006040001515', name: 'Mandelmus (unser)' }];
    assert.equal(DB.dedupe(mine, await db.search('mandelmus')).length, 1);

    // Folgeausgabe mit Änderungsliste und Zeigerwechsel
    const next = recs.filter(r => r.id !== 'off:4000000000044').map(r => r.id === 'bls:C133000' ? { ...r, n: [350, ...r.n.slice(1)] } : r);
    next.push({ id: 'off:4000000000082', src: 'off', srcId: '4000000000082', gtin: '04000000000082', name: 'Neues Müsli', unit: 'g', n: [370, 9, 6, 64, 15, 8, 0.1, null], q: q('ok'), lic: 'ODbL-1.0' });
    const r2 = build(next, dir, '2026-12-25.1', '2026-12-18.1', { splitAt: 1000 });
    assert.deepEqual(r2.manifest.changes, { from: '2026-12-18.1', upserts: 2, withdrawals: 1 });
    const ops = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'releases/2026-12-25.1/changes.jsonl.gz'))).toString().split('\n').map(JSON.parse);
    assert.ok(ops.some(o => o.op === 'withdraw' && o.id === 'off:4000000000044'));
    await db.open();
    assert.equal(db.manifest.release, '2026-12-25.1');
    assert.equal((await db.search('hafer'))[0].n[0], 350);
    assert.ok(fs.existsSync(path.join(dir, 'releases/2026-12-18.1/manifest.json')), 'alte Ausgabe bleibt');

    // Prüfsumme des Manifests im Zeiger
    const cur = JSON.parse(fs.readFileSync(path.join(dir, 'current.json')));
    assert.equal(cur.manifestSha256, require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(dir, 'releases/2026-12-25.1/manifest.json'))).digest('hex'));

    // Dropbox-Leser: fehlende Datei = null, sonst Fehler
    const rd = DB.dropboxReader(async () => 'T', async (u, o) => { assert.equal(JSON.parse(o.headers['Dropbox-API-Arg']).path, '/gutessen-daten/x'); return new Response('{}', { status: 409 }); });
    assert.equal(await rd('/gutessen-daten/x'), null);

    // Beispieldaten für GutEssen Data lassen sich bauen
    const bsp = build(readJsonl(path.join(__dirname, 'data/fooddb-beispiel.jsonl')), path.join(dir, 'beispiel'), '2026-12-18.1');
    assert.deepEqual(bsp.manifest.counts, { records: 10, withdrawn: 1, gtins: 7, own: 1, bls: 2, off: 7 });

    // Bestehende App bleibt unberührt
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok(!html.includes('fooddb.js'), 'noch nicht in die App eingebunden');
    console.log('Lebensmittelbestand-Schnittstelle bestanden');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
