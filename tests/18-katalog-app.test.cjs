'use strict';
/* App-Anbindung an den Lebensmittelbestand (V59: standardmäßig an, Testpfad per ?katalog=test). Synthetischer Bestand über simuliertes Dropbox. */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const { build } = require('../tools/fooddb-build.cjs');
const BASE = '/gutessen-daten-test/';
const recs = [
  { id: 'bls:C133000', src: 'bls', srcId: 'C133000', name: 'Hafer Flocken', unit: 'g', n: [348, 13.2, 6.7, 53.3, 0.7, 11, 0, 10.1], q: { s: 'ok' }, lic: 'CC-BY-4.0' },
  { id: 'off:4006040001515', src: 'off', srcId: '4006040001515', gtin: '04006040001515', name: 'Mandelmus', brand: 'Rapunzel', unit: 'g', n: [649, 24, 55, 6, 4.3, 12, 0.02, null], q: { s: 'unchecked', f: ['kcal_from_kj'] }, lic: 'ODbL-1.0', pop: 5 },
  { id: 'off:4000000000068', src: 'off', srcId: '4000000000068', gtin: '04000000000068', name: 'Pesto Genovese', brand: 'Testhof', unit: null, refRaw: 'je Portion (unklar)',
    n: Array(8).fill(null), nRaw: [120, 1.5, 12, 2, 1, null, 0.9, null], q: { s: 'basis_unclear', f: ['basis_unclear'] }, lic: 'ODbL-1.0' },
  { id: 'off:4000000000075', src: 'off', srcId: '4000000000075', gtin: '04000000000075', name: 'Pesto Rosso', brand: 'Testhof', unit: 'g',
    n: [null, 5, 30, 8, 6, 2, 2.1, null], nRaw: [180, 5, 30, 8, 6, 2, 2.1, null], q: { s: 'conflict', f: ['kcal_mismatch'] }, lic: 'ODbL-1.0' },
  { id: 'off:4000000000044', src: 'off', srcId: '4000000000044', gtin: '04000000000044', name: 'Haferdrink Barista', brand: 'Oatly', unit: 'ml', n: [59, 1, 3, 6.6, 4, 0.8, 0.1, null], q: { s: 'ok' }, lic: 'ODbL-1.0', pop: 30 },
  { id: 'off:4000000000082', src: 'off', srcId: '4000000000082', gtin: '04000000000082', name: 'Bohnen weiß', brand: 'Testhof', unit: 'g',
    n: [null, 6.1, 0.6, 11, 0, 6.2, 0.67, null], nRaw: [86, 6.1, 0.6, 11, 0, 6.2, 0.67, null], q: { s: 'conflict', f: ['energy_units_disagree'] }, lic: 'ODbL-1.0' },
  { id: 'off:4000000000037', src: 'off', srcId: '4000000000037', gtin: '04000000000037', name: 'Alter Riegel', unit: 'g', n: [400, 5, 20, 50, 30, 2, 0.2, null], q: { s: 'withdrawn' }, lic: 'ODbL-1.0' }
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gutessen-katalog-'));
build(recs, dir, '2026-12-18.1');
// Folgeausgabe mit anderen Rängen: ein neues, wichtigeres Produkt steht vor Mandelmus
build([...recs.map(r => r.id === 'off:4000000000082' ? { ...r, nRaw: [95, 6.1, 0.6, 11, 0, 6.2, 0.67, null] } : r), { id: 'off:4000000000013', src: 'off', srcId: '4000000000013', gtin: '04000000000013', name: 'Mandelmus weiß', brand: 'Rapunzel', unit: 'g', n: [640, 20, 58, 6, 4, 10, 0, null], q: { s: 'ok' }, lic: 'ODbL-1.0', pop: 99 }], path.join(dir, 'b'), '2026-12-25.1');
const files = (root, rel = '') => fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(root, path.join(rel, e.name)) : [rel ? rel + '/' + e.name : e.name]);
const catalog = root => Object.fromEntries(files(root).map(f => [BASE + f, fs.readFileSync(path.join(root, f))]));
const A = catalog(dir), B = catalog(path.join(dir, 'b'));
Object.assign(B, Object.fromEntries(Object.entries(A).filter(([k]) => k.includes('/releases/2026-12-18.1/')))); // alte Ausgabe bleibt liegen

require('./browser.cjs')('Lebensmittelbestand in der App', async ({ p, ctx, state, check, go, ev }) => {
  const d = await ev(() => dkey());
  await ev(() => katalogAktiv()); await p.waitForFunction(() => katState === 'unavailable');
  check('Ohne Bestand in Dropbox wie V58', await ev(() => { searchText = 'pesto'; const h = addResults(dkey(), 'mittag'); searchText = ''; return [katalogAktiv(), h.includes('Markenprodukte (Open Food Facts)'), h.includes('Weitere Lebensmittel')]; }), [false, true, false]);
  const foodsBefore = await ev(() => JSON.stringify(view.foods));
  Object.assign(state.health, A);
  let offHits = 0, offPesto = 0;
  await ctx.route(/openfoodfacts\.org/, r => { if (/search_terms=pesto/.test(r.request().url())) offPesto++; offHits++; r.fulfill({ json: { products: [{ code: '4000000000068', product_name: 'Pesto Genovese online', nutriments: { 'energy-kcal_100g': 300, proteins_100g: 4, fat_100g: 30, carbohydrates_100g: 5, sugars_100g: 3, fiber_100g: 1, salt_100g: 1 } }], status: 0 }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.goto('https://gutessen.invalid/?katalog=test#/neu/' + d + '/mittag'); await p.waitForFunction(() => typeof writer !== 'undefined' && writer);
  check('Testschalter per Adresse', await ev(() => [katalogAktiv(), localStorage.getItem('naehrwerte.katalog')]), [true, '/gutessen-daten-test/']);

  // Textsuche mit Kennzeichnung, Übernahme einer verwendbaren Zeile, Katalogfelder nicht im Tagebuch
  await p.fill('#q', 'mandelmus rapunzel');
  await p.waitForSelector('[data-act="katPick"]');
  check('Treffer dezent gekennzeichnet', await p.innerText('[data-act="katPick"]'), 'Mandelmus Rapunzel\n649 kcal · Zu 4,3 · Ew 24 je 100 g · ungeprüft');
  check('OFF online nicht automatisch', offHits, 0);
  await p.click('[data-act="katPick"]');
  await p.waitForSelector('#amount');
  check('Mengenseite mit Quelle und kcal aus kJ', await p.innerText('.katnote'), 'ungeprüft · kcal aus kJ umgerechnet · Open Food Facts (ODbL) · Bestand 2026-12-18.1');
  await p.click('[data-act="addEntry"]'); await p.waitForTimeout(100);
  const saved = await ev(() => { const f = view.foods['off-4006040001515']; return [f.unit, f.src, Object.keys(f).filter(k => ['catalog', 'release', 'light', 'rank', 'maker'].includes(k)), view.log.alpha[dkey()].some(e => e.food === 'off-4006040001515')]; });
  check('Eintrag im bisherigen OFF-Format', saved, ['g', 'off', [], true]);
  await go('neu/' + d + '/mittag'); await p.fill('#q', 'mandelmus rapunzel');
  await p.waitForFunction(() => katRes && katRes.q === 'mandelmus rapunzel' && !katRes.busy); await p.waitForTimeout(50);
  check('Eigenes Lebensmittel geht vor, kein Doppel aus dem Bestand', await ev(() => [document.querySelectorAll('[data-act="katPick"]').length, document.body.innerText.includes('Mandelmus Rapunzel')]), [0, true]);

  // Prüfpflichtiger Treffer per Text: OFF-Rückfall darf ihn nicht umgehen
  await go('neu/' + d + '/mittag'); await p.fill('#q', 'pesto'); await p.waitForSelector('[data-act="katPick"]');
  check('Werte prüfen sichtbar', (await p.$$eval('.katnote', e => e.map(x => x.textContent))).sort(), ['Werte prüfen', 'Werte prüfen']);
  check('Unbekannte Basis in der Zeile', await p.innerText('body').then(t => t.includes('Bezugsbasis unbekannt')), true);
  await p.click('[data-act="offSearch"]'); await p.waitForTimeout(200);
  check('OFF-Rückfall gefiltert', [offPesto >= 1, await p.innerText('#results').then(t => t.includes('Pesto Genovese online'))], [true, false]);

  // Konflikt per Barcode → Prüfansicht, Bestätigung nötig, Quellwerte nur Anzeige
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000075')); await p.waitForSelector('#katform');
  check('Deutliche Abweichung erkannt', [await p.innerText('.katbadge'), (await p.innerText('#katenergy')).replace(/\s+/g, ' ')].map((v, i) => i ? ['Angegeben 180 kcal', 'Nährstoffen 326 kcal', '−146 kcal'].every(x => v.includes(x)) : v), ['Deutliche Abweichung', true]);
  await p.fill('#katAmt', '50');
  check('Abweichung bei der Verzehrmenge', await p.innerText('#katPortion'), '−' + Math.round((146 - 3.3) / 2) + ' kcal bei 50 g');
  check('Bei deutlicher Abweichung: Etikett zuerst', await p.getAttribute('[data-act="katFix"]', 'class'), 'primary');
  check('Korrekturformular erst auf Wunsch', await p.isVisible('#katfix'), false);
  await p.click('[data-act="katFix"]');
  check('Konflikt öffnet Prüfansicht', [await ev(() => location.hash.startsWith('#/katalog/')), await p.inputValue('#kat0'), (await p.innerText('#katform')).includes('Quelle: 180')], [true, '', true]);
  await p.click('[data-act="katConfirm"]'); await p.waitForTimeout(50);
  check('Ohne Bestätigung keine Übernahme', [await ev(() => location.hash.startsWith('#/katalog/')), await p.innerText('#toast')], [true, 'Werte nicht bestätigt.']);
  await p.check('#katok'); await p.click('[data-act="katConfirm"]'); await p.waitForTimeout(50);
  check('Ohne kcal keine Übernahme', await p.innerText('#toast'), 'Nährwerte unvollständig oder unplausibel.');
  await p.fill('#kat0', '180'); await p.click('[data-act="katConfirm"]'); await p.waitForSelector('#amount');
  check('Bestätigt übernommen', await ev(() => [offCache['off-4000000000075'].n[0], offCache['off-4000000000075'].unit]), [180, 'g']);

  // Unbekannte Basis per Barcode → keine Vorauswahl, erst nach Wahl der Basis
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000068')); await p.waitForSelector('#katform');
  check('Unklare Basis: unverändert erst nach Basiswahl', await p.isDisabled('[data-act="katAccept"]'), true);
  await p.click('[data-act="katFix"]');
  check('Keine Vorauswahl der Basis', await p.$$eval('[data-act="katUnit"]', e => e.map(x => x.getAttribute('aria-checked'))), ['false', 'false']);
  check('Keine Werte vorbelegt', await p.$$eval('.katN', e => e.map(x => x.value).join('')), '');
  for (const [i, v] of [[0, '120'], [1, '1,5'], [2, '12'], [3, '2'], [4, '1'], [6, '0,9']]) await p.fill('#kat' + i, v);
  await p.check('#katok'); await p.click('[data-act="katConfirm"]'); await p.waitForTimeout(50);
  check('Ohne Basis keine Übernahme', [await ev(() => location.hash.startsWith('#/katalog/')), await p.innerText('#toast')], [true, 'Bezugsbasis (je 100 g oder je 100 ml) nicht geklärt.']);
  await p.click('[data-act="katUnit"][data-u="ml"]'); await p.click('[data-act="katConfirm"]'); await p.waitForSelector('#amount');
  check('Basis ml bestätigt', await ev(() => [offCache['off-4000000000068'].unit, offCache['off-4000000000068'].n[5], offCache['off-4000000000068'].n[1]]), ['ml', null, 1.5]);

  // Flüssigkeit, ungültige Codes, Rücknahme
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000044')); await p.waitForSelector('#amount');
  check('Flüssigkeit je 100 ml', await ev(() => [location.hash.includes('off-4000000000044'), offCache['off-4000000000044'].unit]), [true, 'ml']);
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000038')); await p.waitForTimeout(50);
  check('Falsche Prüfziffer ungültig', [await ev(() => location.hash.startsWith('#/scan/')), await p.innerText('#toast')], [true, 'Ungültiger Strichcode']);
  check('Reine Nullen ohne Katalogtreffer', await ev(async () => (await katClient().barcode('00000000')).length), 0);
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000037')); await p.waitForTimeout(150);
  check('Rücknahme nicht aus dem Bestand', await ev(() => location.hash.startsWith('#/lebensmittel/neu/')), true);

  // Geringe Abweichung: verständlicher Grund, unverändert übernehmen, je Person gemerkt, keine erneute Warnung
  await go('scan/' + d + '/mittag'); await ev(() => lookupEan('4000000000082')); await p.waitForSelector('#katenergy');
  check('Geringe Abweichung', [await p.innerText('.katbadge'), (await p.innerText('#katform')).includes('kJ- und kcal-Angabe der Quelle passen nicht zusammen')], ['Geringe Abweichung', true]);
  await p.click('[data-act="katAccept"]'); await p.waitForSelector('#amount');
  check('Unverändert übernommen, nicht als geprüft', await ev(() => { const f = view.foods['off-4000000000082']; return [offCache['off-4000000000082'].n[0], !!f.katAccept.alpha.fp, !!f.corrected, !!f.checked]; }), [86, true, false, false]);
  check('Hinweis auf der Mengenseite', await p.innerText('.katnote').then(t => t.includes('Abweichung bewusst übernommen (keine Etikettprüfung)')), true);
  check('Keine erneute Warnung', await ev(async () => { const h = await katClient().barcode('4000000000082'); await katOpen(h[0], dkey(), 'mittag'); return location.hash.startsWith('#/menge/'); }), true);
  check('Bestand unverändert', await ev(async () => (await katClient().barcode('4000000000082'))[0].n[0]), null);
  await go('einstellungen'); await p.click('[data-act="who"][data-id="beta"]');
  await go('menge/' + d + '/mittag/off-4000000000082'); await p.waitForSelector('.katnote');
  check('Andere Person: noch nicht bewertet', (await p.innerText('.katnote')).includes('für dich noch nicht bewertet'), true);
  await p.click('[data-act="katReassess"]'); await p.waitForSelector('#katenergy');
  check('Andere Person bewertet selbst', await ev(() => location.hash.startsWith('#/katalog/')), true);
  await p.click('[data-act="katCancel"]');
  check('Abbrechen ohne Änderung', await ev(() => [location.hash.startsWith('#/neu/'), Object.keys(view.foods['off-4000000000082'].katAccept)]), [true, ['alpha']]);
  await go('einstellungen'); await p.click('[data-act="who"][data-id="alpha"]');

  // Versionswechsel zwischen Suche und Auswahl: nie ein anderes Lebensmittel
  await go('neu/' + d + '/mittag'); await p.fill('#q', 'oatly'); await p.waitForFunction(() => katRes && katRes.q === 'oatly' && !katRes.busy && document.querySelectorAll('[data-act="katPick"]').length === 1);
  check('Treffer aus alter Ausgabe', await ev(() => [katRes.list[0].release, katRes.list[0].rank, katRes.list[0].name]), ['2026-12-18.1', 1, 'Haferdrink Barista']);
  Object.assign(state.health, B); await ev(() => katClient().open());
  check('Neue Ausgabe aktiv', await ev(() => katClient().release), '2026-12-25.1');
  await ev(() => { delete offCache['off-4000000000044']; });
  await p.click('[data-act="katPick"]');  await p.waitForSelector('#amount');
  check('Alter Treffer bleibt beim selben Produkt', await ev(() => [location.hash.endsWith('off-4000000000044'), offCache['off-4000000000044'].name]), [true, 'Haferdrink Barista']);
  await go('menge/' + d + '/mittag/off-4000000000082'); await p.waitForFunction(() => /neu bewerten/.test(document.querySelector('.katnote')?.innerText || ''));
  await p.click('[data-act="katReassess"]'); await p.waitForSelector('#katenergy');
  check('Geänderte Angaben: erneute Bewertung', await p.innerText('#katenergy').then(t => t.includes('Angegeben\t95 kcal') || /Angegeben\s+95 kcal/.test(t)), true);

  // Fehler: falscher Hash in neuer Zeigerdatei → geprüfter Stand bleibt; offline → Meldung ohne Skriptfehler
  const ptr = JSON.parse(state.health[BASE + 'current.json']); state.health[BASE + 'current.json'] = JSON.stringify({ ...ptr, release: '2026-12-18.1', manifestSha256: 'b'.repeat(64) });
  await ev(() => katClient().open());
  await go('neu/' + d + '/mittag'); await p.fill('#q', 'haferdrink'); await p.waitForSelector('[data-act="katPick"]');
  check('Falscher Hash: Stand bleibt, Hinweis', [await ev(() => katClient().release), (await p.innerText('#results')).includes('Neue Ausgabe nicht übernommen')], ['2026-12-25.1', true]);
  await ev(() => katClient().search('hafer')); // schon einmal gesucht
  await ev(() => { katDb = null; katRes = null; }); state.offline = true;
  await go('neu/' + d + '/mittag'); await p.fill('#q', 'hafer'); await p.waitForFunction(() => katRes && katRes.q === 'hafer' && !katRes.busy && document.querySelector('[data-act="katPick"]'));
  check('Offline: Start aus dem Gerätespeicher', [await ev(() => [katClient().release, katClient().offline]), (await p.innerText('#results')).includes('Ohne Verbindung: Stand 2026-12-25.1')], [['2026-12-25.1', true], true]);
  await p.fill('#q', 'pesto'); await p.waitForFunction(() => katRes && katRes.q === 'pesto' && !katRes.busy);
  check('Offline: nicht geladene Teile verständlich', (await p.innerText('#results')).includes('Ohne Verbindung sind nur schon gesuchte Teile'), true);
  state.offline = false;

  // Bestehende Lebensmittel unverändert, nur neue hinzugekommen
  const after = await ev(() => view.foods), before = JSON.parse(foodsBefore);
  check('Bestehende Lebensmittel unverändert', Object.keys(before).every(k => JSON.stringify(after[k]) === JSON.stringify(before[k])), true);
  await p.goto('https://gutessen.invalid/?katalog=aus#/'); await p.waitForFunction(() => typeof writer !== 'undefined' && writer);
  check('Testschalter aus', await ev(() => katalogAktiv()), false);

  // Testbestand im entpackten Export-Ordner statt direkt unter /gutessen-daten-test/
  for (const k of Object.keys(state.health)) if (k.startsWith(BASE)) delete state.health[k];
  for (const [k, v] of Object.entries(A)) state.health['/GutEssen-Testexport-2026-12-18.1' + k] = v;
  await p.goto('https://gutessen.invalid/?katalog=test#/neu/' + d + '/mittag'); await p.waitForFunction(() => typeof writer !== 'undefined' && writer);
  await p.fill('#q', 'oatly'); await p.waitForFunction(() => katRes && katRes.q === 'oatly' && !katRes.busy);
  check('Export-Ordner gefunden', await ev(() => [katRoot, katRes.list.map(f => f.name)]), ['/GutEssen-Testexport-2026-12-18.1/gutessen-daten-test/', ['Haferdrink Barista']]);


  // Betrieb: Bestand unter /gutessen-daten/, ohne Testschalter
  for (const [k, v] of Object.entries(A)) state.health['/gutessen-daten/' + k.slice(BASE.length)] = v;
  await p.goto('https://gutessen.invalid/?katalog=an#/neu/' + d + '/mittag'); await p.waitForFunction(() => typeof writer !== 'undefined' && writer);
  check('Betrieb: standardmäßig an', await ev(() => [katMode(), localStorage.getItem('naehrwerte.katalog')]), ['an', null]);
  await p.fill('#q', 'mandelmus'); await p.waitForFunction(() => katRes && katRes.q === 'mandelmus' && !katRes.busy);
  check('Betrieb: eigener Ort, Abschnittstitel', [await ev(() => katClient().release), (await p.textContent('#results')).includes('Weitere Lebensmittel und Markenprodukte')], ['2026-12-18.1', true]);

  // Fehlertolerante Suche
  for (const [q, want] of [['mandlmus', 'Mandelmus'], ['madnelmus', 'Mandelmus'], ['hafedrink', 'Haferdrink Barista'], ['pseto rosso', 'Pesto Rosso']]) {
    await ev(() => { delete view.foods['off-4006040001515']; }); // eigene Kopie würde den Bestandstreffer verdecken
    await p.fill('#q', q); await p.waitForFunction(q => katRes && katRes.q === q && !katRes.busy, q);
    check('Tippfehler „' + q + '“', await ev(() => [(katRes.list || []).map(f => f.name)[0], /Ähnliche Schreibweise/.test(katRes.hint)]), [want, true]);
  }
  // Wort ohne gemeinsamen Treffer: genauere Wörter bleiben, Hinweis
  await p.fill('#q', 'haferdrink kakao'); await p.waitForFunction(() => katRes && katRes.q === 'haferdrink kakao' && !katRes.busy);
  check('Teiltreffer mit Hinweis', await ev(() => [katRes.list.map(f => f.name), katRes.hint.includes('Ohne „kakao“')]), [['Haferdrink Barista'], true]);
  // Name und Barcode führen zum selben Datensatz
  await p.fill('#q', 'haferdrink oatly'); await p.waitForFunction(() => katRes && katRes.q === 'haferdrink oatly' && !katRes.busy);
  check('Name und Barcode gleich', await ev(async () => [katRes.list[0].catalog.id, (await katClient().barcode('4000000000044'))[0].catalog.id]), ['off:4000000000044', 'off:4000000000044']);
  // Marke allein findet Produkte
  await p.fill('#q', 'testhof'); await p.waitForFunction(() => katRes && katRes.q === 'testhof' && !katRes.busy);
  check('Suche nach Marke', await ev(() => katRes.list.map(f => f.name).sort()), ['Pesto Genovese', 'Pesto Rosso']);

  // Einstellungen: Stand sichtbar, ausschalten → wie V58, einschalten
  await go('einstellungen'); await p.waitForFunction(() => document.body.innerText.includes('Stand 2026-12-18.1'));
  check('Einstellungen zeigen Stand', (await p.innerText('main')).includes('6 Lebensmittel'), true);
  await p.click('[data-act="katOff"]');
  check('Ausgeschaltet', await ev(() => { searchText = 'pesto'; const h = addResults(dkey(), 'mittag'); searchText = ''; return [katalogAktiv(), h.includes('Markenprodukte (Open Food Facts)')]; }), [false, true]);
  await p.click('[data-act="katOn"]'); await p.waitForFunction(() => katState === 'ready');
  check('Wieder eingeschaltet', await ev(() => katalogAktiv()), true);
}, { persistent: true }).catch(e => { console.error(e); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
