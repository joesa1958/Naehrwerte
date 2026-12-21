const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SRC = ROOT;
const DATA = path.join(__dirname,'data');

const PORT = process.env.BROWSER==='chromium'?8768:8767;
const results = [];
const ok = (name, cond, info = '') => { results.push({ name, ok: !!cond, info }); console.log((cond ? 'OK     ' : 'FEHLER ') + name + (info ? '  [' + info + ']' : '')); };
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;

// ---------- Beispieldaten auf „heute“ verschieben ----------
const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = new Date(), yesterday = new Date(Date.now() - 864e5);
function shiftDates(doc) {
  for (const p of Object.keys(doc.log)) {
    const keys = Object.keys(doc.log[p]).sort(), L = {};
    keys.reverse().forEach((k, i) => { L[dkey(new Date(Date.now() - i * 864e5))] = doc.log[p][k]; });
    doc.log[p] = L;
  }
  return doc;
}
const exampleDoc = shiftDates(JSON.parse(fs.readFileSync(path.join(DATA, 'naehrwerte.beispiel.json'), 'utf8')));
const healthTxt = fs.readFileSync(path.join(DATA, 'naehrwerte-health-alpha.beispiel.txt'), 'utf8');
const rezepte = fs.readFileSync(path.join(DATA, 'rezepte.beispiel.json'), 'utf8');

// ---------- statischer Webserver ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SRC, p);
  if (!f.startsWith(SRC+path.sep) || p.includes("..") || p.includes("/.") || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

// ---------- Attrappen für Dropbox / OFF / Claude ----------
const uploads = [];
async function mockNetwork(page, { connected = true } = {}) {
  await page.addInitScript(()=>{const orig=window.fetch;window.fetch=async (u,o)=>{if(o?.body instanceof Blob)o.body=await o.body.text();return orig(u,o)}})
  await page.route("https://**",r=>r.abort());
  let rev = 1, current = JSON.parse(JSON.stringify(exampleDoc));
  await page.route('https://api.dropboxapi.com/oauth2/token', r => r.fulfill({ json: { account_id:'mock-account',access_token: 'TEST', expires_in: 14400 } }));
  await page.route('https://api.dropboxapi.com/2/**', r => r.fulfill({ json: { account_id:'mock-account', rev: 'r' + rev, server_modified: new Date().toISOString() } }));
  await page.route('https://content.dropboxapi.com/2/files/download', async r => {
    const arg = JSON.parse(r.request().headers()['dropbox-api-arg'] || '{}');
    const meta = { account_id:'mock-account', rev: 'r' + rev, server_modified: new Date().toISOString() };
    const hdr = { 'Dropbox-API-Result': JSON.stringify(meta), 'Access-Control-Expose-Headers': 'Dropbox-API-Result' };
    if (arg.path === '/naehrwerte.json') return r.fulfill({ status: 200, headers: hdr, body: JSON.stringify(current) });
    if (arg.path === '/naehrwerte-health-alpha.txt') return r.fulfill({ status: 200, headers: hdr, body: healthTxt });
    if (arg.path === '/rezepte.json') return r.fulfill({ status: 200, headers: hdr, body: rezepte });
    return r.fulfill({ status: 409, body: '{"error_summary":"path/not_found/"}' });
  });
  await page.route('https://content.dropboxapi.com/2/files/upload', async r => {
    const arg = JSON.parse(r.request().headers()['dropbox-api-arg'] || '{}');
    const body = r.request().postData() || '';
    uploads.push({ path: arg.path, body });
    if (arg.path === '/naehrwerte.json') {
      if(arg.mode.update!=='r'+rev || arg.strict_conflict!==true) return r.fulfill({status:409,body:'{}'});
      try { current = JSON.parse(body); } catch (e) {} rev++; }
    return r.fulfill({ json: { rev: 'r' + rev } });
  });
  await page.route(/openfoodfacts\.org/, r => r.fulfill({ json: { products: [], status: 0 } }));
  await page.route('https://api.anthropic.com/**', r => r.fulfill({ status: 401, json: { error: { message: 'Testattrappe' } } }));
  if (connected) await page.addInitScript(() => { localStorage.setItem('naehrwerte.refresh', '"TEST"'); localStorage.setItem('naehrwerte.who', '"alpha"'); });
}

(async () => {
  await new Promise(r => server.listen(PORT,'127.0.0.1',r));
  
  const browser = await require("./engine.cjs")();
  const ctxOpts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'de-DE', timezoneId: 'Europe/Berlin' };
  const url = `http://127.0.0.1:${PORT}/`;
  const shot = async () => {};
  const settle = page => page.waitForTimeout(1500);

  // 1) Ohne Dropbox: nur Anmeldeseite
  {
    const ctx = await browser.newContext(ctxOpts), page = await ctx.newPage();
    await mockNetwork(page, { connected: false });
    await page.goto(url); await settle(page);
    const t = await page.textContent('body');
    ok('Ohne Dropbox-Verbindung erscheint nur die Anmeldeseite', /Verbindung zur Dropbox/i.test(t));
    await shot(page, '01-anmeldung'); await ctx.close();
  }

  // 2) Mit Attrappe: Rechenregeln und Seiten
  const ctx = await browser.newContext(ctxOpts), page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await mockNetwork(page);
  await page.goto(url); await page.waitForTimeout(3500);
  const body = await page.textContent('body');
  ok('Heute-Seite lädt Beispieldaten aus der (Attrappen-)Dropbox', /Frühstück/.test(body) && /Hafer Flocken/.test(body));
  await shot(page, '02-heute');

  // Rechenfunktionen direkt im Seitenkontext prüfen
  const calc = await page.evaluate(() => {
    const p = person('alpha'), g = goalsOf(p);
    const age = new Date().getFullYear() - 1970, kg = currentKg(p);
    const bmr = 10 * kg + 6.25 * 180 - 5 * age + 5;
    const h = healthFromText('Energie: 120\n85\n210.5\nGewicht: 84.7\n', new Date());
    const apple = { food: 'bls-F110100', name: 'Apfel roh', g: 100, unit: 'g', n: [58, 0.4, 0.5, 11.7, 10.5, 2.3, 0, 83.5] };
    const juice = { food: 'bls-F110600', name: 'Apfelsaft', g: 100, unit: 'ml', n: [44, 0.1, 0, 10.6, 9.6, 0.3, 0, 88] };
    const ing1 = parseIng('1/2 TL Salz'), ing2 = parseIng('1 1/2 TL Zucker');
    const salt = { name: 'Speisesalz', n: [0, 0, 0, 0, 0, 0, 100, 0], unit: 'g' };
    return {
      kg, bmr, g, expectKcal: Math.round(Math.max(bmr * 1.4 * 0.85, Math.max(bmr, 1500)) / 10) * 10,
      h, deNum: deNum('82.301'), deNum2: deNum('1.234,5 kcal'),
      appleSugar: entryVals(apple).sugar, appleAll: entryVals(apple).sugarAll, juiceSugar: entryVals(juice).sugar, juiceFluid: entryVals(juice).fluid,
      ing1g: ingGrams(ing1, salt), ing2g: ingGrams(ing2, salt),
      ampel: [79, 100, 101, 105, 106, 130].map(x => barColor('kcal', x, 100)),
      minColor: [barColor('fiber', 10, 30), barColor('fiber', 20, 30), barColor('fiber', 24, 30), barColor('fiber', 60, 30)],
      day: sumVals(dayEntries(dkey(), 'alpha')),
      forecast: forecast(p)
    };
  });
  ok('Gewicht kommt aus der Health-Datei (84,7 kg statt Profil 85 kg)', near(calc.kg, 84.7, 0.01), 'kg=' + calc.kg);
  ok('Grundumsatz nach Mifflin-St Jeor', near(calc.g.bmr, calc.bmr, 0.01), 'bmr=' + calc.g.bmr.toFixed(1));
  ok('Kalorienziel = Grundumsatz × PAL × (1 − Unterdeckung), auf 10 gerundet', calc.g.kcal === calc.expectKcal, calc.g.kcal + ' kcal');
  ok('Eiweiß-Soll 1,6 g/kg', calc.g.p === Math.round(1.6 * calc.kg), calc.g.p + ' g');
  ok('Fett-Soll 30 % der kcal / 9', calc.g.f === Math.round(calc.g.kcal * 0.3 / 9), calc.g.f + ' g');
  ok('Zucker ≤ 50 g, Ballaststoffe ≥ 30 g, Salz ≤ 6 g', calc.g.sugar === 50 && calc.g.fiber === 30 && calc.g.salt === 6);
  ok('Flüssigkeit 35 ml/kg', near(calc.g.fluid, Math.round(35 * calc.kg / 100) / 10, 0.001), calc.g.fluid + ' l');
  ok('Prognose Zielgewicht vorhanden (Zielgewicht 80 kg)', calc.forecast && calc.forecast.days > 0, calc.forecast ? calc.forecast.days + ' Tage' : '');
  ok('Health-Text: Energie-Einzelwerte werden summiert', calc.h.activeKcal === 416, calc.h.activeKcal + ' kcal');
  ok('Health-Text: Gewicht „84.7“ = 84,7 kg', calc.h.weightKg === 84.7);
  ok('Zahl „82.301“ (Kurzbefehl, Punkt) = 82,301', near(calc.deNum, 82.301, 0.0001));
  ok('Zahl „1.234,5“ (deutsch) = 1234,5', near(calc.deNum2, 1234.5, 0.0001));
  ok('Zucker aus frischem Apfel (BLS F…) zählt halb', near(calc.appleSugar, 5.25, 0.01) && near(calc.appleAll, 10.5, 0.01));
  ok('Zucker aus Apfelsaft zählt voll', near(calc.juiceSugar, 9.6, 0.01));
  ok('Getränk in ml zählt als Flüssigkeit', near(calc.juiceFluid, 0.1, 0.001));
  ok('Rezeptmenge „1/2 TL Salz“ = 2,5 g', near(calc.ing1g, 2.5, 0.01), calc.ing1g + ' g');
  ok('Rezeptmenge „1 1/2 TL“ = 7,5 g', near(calc.ing2g, 7.5, 0.01), calc.ing2g + ' g');
  ok('V70 kcal: bis 100 % grün, bis 105 % orange, darüber rot', JSON.stringify(calc.ampel) === JSON.stringify(['#6FB26A', '#6FB26A', '#F0A35E', '#F0A35E', '#E0675A', '#E0675A']), calc.ampel.join(','));
  ok('V70 Mindestziel: unter 50 % orange, bis unter 80 % gelb, ab 80 % grün', calc.minColor.join() === '#F0A35E,#E4CB51,#6FB26A,#6FB26A', calc.minColor.join());
  // Tagessumme Test A (Beispieldaten) – unabhängig nachgerechnet
  const expected = (() => { let k = 0; for (const e of exampleDoc.log.alpha[dkey(today)]) k += e.g == null ? e.n[0] : e.n[0] * e.g / 100; return k; })();
  ok('Tagessumme kcal stimmt mit unabhängiger Rechnung überein', near(calc.day.kcal, expected, 0.5), Math.round(calc.day.kcal) + ' kcal');

  // Seiten durchklicken
  const pages = [['#/analyse', '03-analyse', /Zucker/], ['#/neu/' + dkey(today) + '/mittag', '04-eintragen', /Zuletzt|Häufig|Favoriten/],
    ['#/menge/' + dkey(today) + '/mittag/bls-F110100', '05-menge', /Stück/], ['#/verlauf', '06-verlauf', /Woche|Schnitt|Bilanz/i],
    ['#/bearbeiten', '07-bearbeiten-profil', /Tagesziel|Grundumsatz/], ['#/einstellungen', '08-einstellungen', /Dropbox/],
    ['#/kurzbefehle', '09-kurzbefehle', /Kurzbefehl/], ['#/rezepte/' + dkey(today) + '/abend', '10-rezepte', /Linseneintopf/],
    ['#/schaetzen/' + dkey(today) + '/abend', '11-schaetzen', /klein|normal|groß/], ['#/mahlzeiten', '12-unsere-mahlzeiten', /Haferflocken mit Apfel/],
    ['#/protokoll/' + dkey(yesterday) + '/' + dkey(today), '13-protokoll', /Hafer Flocken/]];
  for (const [h, name, re] of pages) {
    await page.goto(url + h); await page.waitForTimeout(350);
    const t = await page.textContent('body');
    ok('Seite ' + h.split('/')[1] + ' wird angezeigt', re.test(t));
    await shot(page, name);
  }
  // Rezept öffnen
  await page.goto(url + '#/rezept/' + dkey(today) + '/abend/r1'); await page.waitForTimeout(350);
  ok('Rezept-Detail wird angezeigt (Zutatenzuordnung)', /Linsen/.test(await page.textContent('body')));
  await shot(page, '14-rezept-detail');

  // Bedienablauf: Wasser antippen → Eintrag wird in die Dropbox geschrieben
  await page.goto(url + '#/'); await page.waitForTimeout(1500);
  const before = uploads.filter(u => u.path === '/naehrwerte.json').length;
  const btn = page.locator('[data-act="drink"]').first();
  const hasBtn = await btn.count();
  if (hasBtn) { await btn.click(); await page.waitForTimeout(3000); }
  const ups = uploads.filter(u => u.path === '/naehrwerte.json');
  const lastDoc = ups.length ? JSON.parse(ups[ups.length - 1].body) : null;
  const n = lastDoc ? (lastDoc.log.alpha[dkey(today)] || []).length : 0;
  ok('Trink-Taste trägt ein und speichert in naehrwerte.json (mit rev-Prüfung)', hasBtn && ups.length > before && n === exampleDoc.log.alpha[dkey(today)].length + 1, 'Uploads ' + before + '→' + ups.length);
  ok('Status-Datei für Trink-Erinnerung wird geschrieben', await page.waitForTimeout(5000).then(() => uploads.some(u => /naehrwerte-status-alpha\.json/.test(u.path))));

  // Dunkelmodus
  const dctx = await browser.newContext({ ...ctxOpts, colorScheme: 'dark' }), dpage = await dctx.newPage();
  await mockNetwork(dpage); await dpage.goto(url); await dpage.waitForTimeout(3000); await shot(dpage, '15-heute-dunkel'); await dctx.close();

  ok('Keine JavaScript-Fehler während des Tests', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  const bad = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - bad} von ${results.length} Prüfungen bestanden.`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
