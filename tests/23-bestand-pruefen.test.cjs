'use strict';
/* V63: Einstellungen › Lebensmittelbestand · „Auf neuen Stand prüfen“ zeigt Beginn, Ergebnis und Fehler; „Ausschalten“ gibt Rückmeldung.
   Nur synthetischer Bestand über simuliertes Dropbox (Produktivpfad /gutessen-daten/). */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { build } = require('../tools/fooddb-build.cjs');
const BASE = '/gutessen-daten/';
const recs = [
  { id: 'bls:C133000', src: 'bls', srcId: 'C133000', name: 'Hafer Flocken', unit: 'g', n: [348, 13.2, 6.7, 53.3, 0.7, 11, 0, 10.1], q: { s: 'ok' }, lic: 'CC-BY-4.0' },
  { id: 'off:4000000000044', src: 'off', srcId: '4000000000044', gtin: '04000000000044', name: 'Haferdrink Barista', brand: 'Oatly', unit: 'ml', n: [59, 1, 3, 6.6, 4, 0.8, 0.1, null], q: { s: 'ok' }, lic: 'ODbL-1.0', pop: 30 }
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gutessen-pruefen-'));
build(recs, dir, '2026-12-18.1');
build([...recs, { id: 'off:4000000000013', src: 'off', srcId: '4000000000013', gtin: '04000000000013', name: 'Mandelmus weiß', brand: 'Rapunzel', unit: 'g', n: [640, 20, 58, 6, 4, 10, 0, null], q: { s: 'ok' }, lic: 'ODbL-1.0' }], path.join(dir, 'b'), '2026-12-25.1');
const files = (root, rel = '') => fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(root, path.join(rel, e.name)) : [rel ? rel + '/' + e.name : e.name]);
const catalog = root => Object.fromEntries(files(root).map(f => [BASE + f, fs.readFileSync(path.join(root, f))]));
const A = catalog(dir), B = catalog(path.join(dir, 'b'));

require('./browser.cjs')('Bestand prüfen und ausschalten', async ({ p, state, check, go, ev }) => {
  Object.assign(state.health, A);
  const docBefore = JSON.stringify(state.doc);
  let pointerReads = 0, hold = null;
  await p.route('**/files/download', async r => {
    const a = JSON.parse(r.request().headers()['dropbox-api-arg'] || '{}');
    if (a.path === BASE + 'current.json') { pointerReads++; if (hold) await hold; }
    return r.fallback();
  });
  const status = () => p.locator('.katcheck').innerText();
  const btn = p.locator('[data-act="katCheck"]');

  await go('einstellungen'); await p.waitForFunction(() => document.body.innerText.includes('Stand 2026-12-18.1'));
  check('Ausgangslage: Stand sichtbar, noch keine Meldung', [await btn.innerText(), await p.locator('.katcheck').isHidden()], ['Auf neuen Stand prüfen', true]);

  // Beginn sichtbar: Prüfung hängt, bis wir sie freigeben
  let release; hold = new Promise(r => { release = r; });
  const n0 = pointerReads;
  await btn.click();
  await p.waitForSelector('.katcheck.run');
  check('Beginn sichtbar', [await status(), await btn.innerText(), await btn.isDisabled()], ['Prüfe auf neuen Stand …', 'Wird geprüft …', true]);
  await btn.click({ force: true }); await ev(() => katCheckNow()); // doppelt tippen
  release(); hold = null;
  await p.waitForSelector('.katcheck.same');
  check('Ergebnis gleicher Stand', /^\d\d:\d\d:\d\d · Kein neuer Stand\. 2026-12-18\.1 ist aktuell\.$/.test(await status()), true);
  check('Doppeltes Tippen prüft nur einmal', pointerReads - n0, 1);
  check('Taste wieder bereit', [await btn.innerText(), await btn.isDisabled()], ['Auf neuen Stand prüfen', false]);
  check('Hinweis erscheint', await p.locator('#toast, .toast').first().innerText().catch(() => ''), 'Lebensmittelbestand ist aktuell');

  // Neue Ausgabe in Dropbox
  Object.assign(state.health, B);
  await btn.click(); await p.waitForSelector('.katcheck.new');
  check('Ergebnis neuer Stand', (await status()).endsWith('Neuer Stand 2026-12-25.1 übernommen (vorher 2026-12-18.1).'), true);
  check('Kopfzeile zeigt neuen Stand', (await p.innerText('main')).includes('Stand 2026-12-25.1 · 3 Lebensmittel'), true);

  // Fehler: keine Verbindung → alter Stand bleibt, Fehler sichtbar
  state.offline = true;
  await btn.click(); await p.waitForSelector('.katcheck.error');
  check('Fehler sichtbar, Stand bleibt', [(await status()).includes('Prüfung fehlgeschlagen'), (await status()).endsWith('Weiter gilt Stand 2026-12-25.1.'), await ev(() => katalogAktiv())], [true, true, true]);
  check('Fehler auch in der Statuszeile', (await p.innerText('main')).includes('letzte Prüfung fehlgeschlagen'), true);
  state.offline = false;
  await btn.click(); await p.waitForSelector('.katcheck.same');
  check('Nach Fehler wieder normal', (await p.innerText('main')).includes('letzte Prüfung fehlgeschlagen'), false);

  // Ausschalten mitten in einer Prüfung: Ergebnis darf den Schalter nicht überschreiben
  hold = new Promise(r => { release = r; });
  await btn.click(); await p.waitForSelector('.katcheck.run');
  await p.click('[data-act="katOff"]');
  check('Ausschalten sofort sichtbar', [(await p.innerText('main')).includes('Ausgeschaltet.'), await p.locator('[data-act="katOn"]').count(), await p.locator('.katcheck').isHidden()], [true, 1, true]);
  release(); hold = null; await p.waitForTimeout(300);
  check('Späte Antwort ändert nichts', [await ev(() => [katalogAktiv(), katState, katMode()]), (await p.innerText('main')).includes('Ausgeschaltet.')], [[false, '', 'aus'], true]);
  check('Suche wie V58', await ev(() => { searchText = 'hafer'; const h = addResults(dkey(), 'mittag'); searchText = ''; return h.includes('Markenprodukte (Open Food Facts)'); }), true);

  // Einschalten: Prüfung beginnt sofort und ist sichtbar
  await p.click('[data-act="katOn"]');
  await p.waitForFunction(() => document.body.innerText.includes('Stand 2026-12-25.1'));
  check('Wieder eingeschaltet', [await ev(() => katalogAktiv()), await p.locator('[data-act="katCheck"]').count()], [true, 1]);
  check('Tagebuch unverändert', JSON.stringify(state.doc), docBefore);
}).catch(e => { console.error(e); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
