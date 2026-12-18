// Zweiter, ausdrücklich aufzurufender Testpfad. Normale Gerätetestseite bleibt lokal.
const fs=require('node:fs'),path=require('node:path');
module.exports=function buildIntegration(root){
 const dest=path.join(root,'integration');
 require('./device-build.cjs')(dest);
 const read=f=>fs.readFileSync(path.join(dest,f),'utf8');
 const write=(f,v)=>fs.writeFileSync(path.join(dest,f),v);
 const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
 const publicKey=source.match(/^const DROPBOX_APP_KEY = .*;$/m)[0];
 let app=read('app.js').replace("const DROPBOX_APP_KEY = '';",publicKey)
 .replace("const LS = 'test58.'","const LS = 'integration58.'")
 .replace("return '#/' + p","return 'https://www.dropbox.com/oauth2/authorize?' + p")
 .replace(/^const isStandalone = .*;$/m,'const isStandalone = () => true;')
 .replaceAll('apple-touch-icon.png?v=', 'logo.svg?v=')
 .replace('Das Tagebuch liegt in eurer Dropbox. Ohne Verbindung wird nichts angezeigt.', 'Hier wird der vorbereitete Dropbox-Testordner mit den Profilen Test A und Test B geöffnet.')
 .replace('Simulation auf diesem Gerät.','Dropbox-Testordner.').replace(' Kein Zugriff auf Dropbox.','')
 .replace('Test lokal gespeichert','Testordner synchron')
 .replace('data-act="refresh">Jetzt abgleichen</button>','data-act="refresh">Jetzt abgleichen</button><button type="button" class="secondary" data-act="logout">Testkonto trennen</button>');
 write('app.js',app);
 write('test.js',fs.readFileSync(path.join(__dirname,'integration-fetch.js'),'utf8'));
 write('index.html',read('index.html').replace("connect-src 'self';","connect-src 'self' https://api.dropboxapi.com https://content.dropboxapi.com;")
 .replace(/<b>V58 · TEST<\/b>[\s\S]*?<\/aside>/,'<b>V58 · DROPBOX-TEST</b> · Nur künstliche Einträge. Eigener Testordner für alle Geräte.</aside>'));
};
