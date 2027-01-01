// Nur für die getrennte Geräteprüfung. Niemals das Live-Verzeichnis als Ziel verwenden.
const fs=require('node:fs'),path=require('node:path');
module.exports=function build(dest){
 if(!dest||fs.existsSync(dest))throw Error('Neues, leeres Ziel erforderlich');
 fs.mkdirSync(path.join(dest,'lib'),{recursive:true});
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const write=(p,s)=>fs.writeFileSync(path.join(dest,p),s);
 for(const p of ['bls.json','style.css','version.json','journal.js','nutrition.js','textimport.js','logo.svg','lib/zxing.min.js','lib/zxing.LICENSE'])write(p,read(p));
 let app=read('app.js').replace("const LS = 'naehrwerte.'","const LS = 'test58.'")
 .replace(/const DROPBOX_APP_KEY = .*;/,"const DROPBOX_APP_KEY = '';")
 .replaceAll('https://content.dropboxapi.com','https://files.invalid')
 .replaceAll('https://api.dropboxapi.com','https://account.invalid')
 .replaceAll('https://www.dropbox.com/oauth2/authorize?','#/')
 .replace(/https:\/\/[^/]+\.workers\.dev/g,'https://foto.invalid')
 .replace(/https:\/\/\w+\.openfoodfacts\.org/g,'https://produkt.invalid')
 .replace(/^.*Restguthaben bei OpenAI.*$/m,'<p class="hint">Nur Testantworten. Keine Bildübertragung.</p>')
 .replace("const APP_NAME = 'GutEssen'","const APP_NAME = 'GutEssen Test'")
 .replace(/let gutessenToken = .*;/,"let gutessenToken = '0'.repeat(64);")
 .replace(/^const KI_CLOUDFLARE = .*;$/m,"const KI_CLOUDFLARE = '#/einstellungen';").replace(/^const KI_GUTHABEN = .*;$/m,"const KI_GUTHABEN = '#/einstellungen';")
 .replace(/<button class="secondary danger" data-act="logout">.*?<\/button>/,'')
 .replace(/<b>Verbunden\.<\/b> Das Tagebuch liegt.*?<\/b>\./,'<b>Simulation auf diesem Gerät.</b> Kein Zugriff auf Dropbox.')
 .replace('Dropbox synchron','Test lokal gespeichert')
 .replace('Dropbox hebt frühere Versionen von <b>naehrwerte.json</b> auf. Zusätzlich als Datei sichern:', 'Nur Testdateien verwenden.')
 .replace('const raw=JSON.parse(await file.text());',"const raw=JSON.parse(await file.text());if(raw.gutessen!==1)throw Error('Nur verschlüsselte Testsicherungen.');")
 .replaceAll('GutEssen-'+String.fromCharCode(39)+'+Date.now()', "GutEssen-Test-'+Date.now()")
 .replaceAll('fetch(', 'window.testFetch(');
 if(/dropboxapi|workers\.dev|https:.*openfoodfacts\.org|https:\/\/www.dropbox|platform.openai|\bfetch\(/.test(app))throw Error('Externe Verbindung');
 write('app.js',app);
 const mock=read('tests/device-mock.js').replace('/*SAMPLE*/',read('tests/data/naehrwerte.beispiel.json')).replace('/*RECIPES*/',read('tests/data/rezepte.beispiel.json'));
 write('test.js',mock);
 const html=read('index.html').replace(/<link rel="(manifest|apple-touch-icon|icon)".*?>/g,'')
 .replace('<title>GutEssen</title>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src blob:; connect-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'">
 <title>GutEssen Test</title><link rel="icon" href="logo.svg">`)
 .replace('<body>',`<body><aside class="noprint" style="background:#163e38;color:white;padding:calc(7px + env(safe-area-inset-top)) 12px 8px;font:13px system-ui;text-align:center"><b>V58 · TEST</b> · Nur Beispieldaten verwenden<br>Alles bleibt hier auf diesem Gerät. <button id="restart" style="color:white;text-decoration:underline">Test zurücksetzen</button></aside><script src="test.js"></script>`);
 write('index.html',html);
};
if(require.main===module)module.exports(process.argv[2]);
