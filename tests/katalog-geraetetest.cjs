// Getrennte Geräteprüfung für den Lebensmittelbestand. Baut auf der V58-Dropbox-Testseite auf.
// V59/V60: Tagebuch nur im Testordner /GutEssen-V58-Abnahme-20261218, Lebensmittelbestand nur lesend aus /gutessen-daten/ (Vollbestand).
// Aufruf: node tests/katalog-geraetetest.cjs <neues-leeres-ziel>
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
module.exports = function buildKatalogTest(dest) {
  if (!dest || fs.existsSync(dest)) throw Error('Neues, leeres Ziel erforderlich');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'katalog-geraetetest-'));
  try {
    require('./device-integration.cjs')(tmp);
    fs.cpSync(path.join(tmp, 'integration'), dest, { recursive: true });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const read = f => fs.readFileSync(path.join(dest, f), 'utf8'), write = (f, v) => fs.writeFileSync(path.join(dest, f), v);
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  // Leser und Anbindung: Netzzugriffe laufen wie in app.js über window.testFetch und die Testhosts
  write('fooddb.js', src('fooddb.js').replace('fetchFn = (...a) => fetch(...a)', 'fetchFn = (...a) => window.testFetch(...a)').replaceAll('https://content.dropboxapi.com', 'https://files.invalid'));
  write('katalog.js', src('katalog.js').replace("const KAT_KEY = 'naehrwerte.katalog'", "const KAT_KEY = 'integration58.katalog'"));
  write('index.html', read('index.html')
    .replace(/<b>V58 · DROPBOX-TEST<\/b>[^<]*/, '<b>V72 · TEST</b> · Tagebuch im Testordner, Lebensmittelbestand nur lesend. KI nachgestellt: keine Fotos an OpenAI, keine Kosten.<br>Test-Kostengrenze: <button data-kitest="15" style="color:white;text-decoration:underline;min-height:36px">15 $</button> <button data-kitest="0.10" style="color:white;text-decoration:underline;min-height:36px">0,10 $</button>')
    .replace('<script src="test.js"></script>', '<script src="worker-test.js"></script><script src="test.js"></script>'));
  // V72: echter Worker-Code läuft auf der Testseite; OpenAI und Kostendatenbank sind nachgestellt (tests/ki-testdienst.js).
  const links = src('app.js');
  write('app.js', read('app.js').replace(/^const KI_CLOUDFLARE = .*;$/m, links.match(/^const KI_CLOUDFLARE = .*;$/m)[0]).replace(/^const KI_GUTHABEN = .*;$/m, links.match(/^const KI_GUTHABEN = .*;$/m)[0])
    .replace("let gutessenToken = '0'.repeat(64);", "let gutessenToken = lsGet('gutessenToken', '');"));
  write('worker-test.js', src('tests/ki-testdienst.js').replace('/*WORKER*/', () => src('gutessen-worker.js').replace('export default', 'return ')));
  // Testablage: wie V58, zusätzlich nur Lesen aus dem Testbestand; same-origin-Dateien relativ zur Seite
  const kat = `
// Lebensmittelbestand: nur Download, nur unterhalb dieser Testordner, Pfad unverändert.
const katalogRoots=['/gutessen-daten/','/gutessen-daten-test/','/GutEssen-Testexport-2026-12-18.1/gutessen-daten-test/','/gutessen-daten-test/gutessen-daten-test/'];
const integrationFetch=window.testFetch;
window.testFetch=async(input,options={})=>{
 const u=new URL(input,location.href);
 if(u.origin==='https://foto.invalid')return kiTestdienst(u,options);
 if(u.origin===location.origin&&!options.method&&['version.json','bls.json'].some(f=>u.pathname===new URL(f,location.href).pathname))return fetch(u.pathname,{redirect:'error'});
 if(u.origin==='https://files.invalid'&&u.pathname==='/2/files/download'&&options.method==='POST'){
  const arg=JSON.parse(options.headers['Dropbox-API-Arg']);
  if(katalogRoots.some(r=>arg.path.startsWith(r))&&!arg.path.includes('..'))return fetch('https://content.dropboxapi.com/2/files/download',{...options,redirect:'error',credentials:'omit'});
 }
 return integrationFetch(input,options);
};
`;
  write('test.js', read('test.js') + kat);
  if ((read('index.html').match(/katalog\.js/g) || []).length !== 1 || read('index.html').indexOf('test.js') > read('index.html').indexOf('katalog.js')) throw Error('Skriptreihenfolge');
  if (/https:\/\/content\.dropboxapi\.com/.test(read('fooddb.js') + read('katalog.js'))) throw Error('Direkter Dropbox-Zugriff');
};
if (require.main === module) module.exports(process.argv[2]);
