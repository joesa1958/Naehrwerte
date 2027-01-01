// Setzt den Worker für Cloudflare zusammen: GutEssen-Teil aus dem Repo + unveränderter Teil der Wohnmobil-App aus dem laufenden Worker.
// Aufruf: node tools/worker-bauen.cjs <laufender-worker.js> <ziel.js>
const fs=require('node:fs'),path=require('node:path');
const MARKE='// WoMo-Reisen V2.2:';
module.exports=function bauen(live){
  const i=live.indexOf(MARKE);
  if(i<0||live.indexOf(MARKE,i+1)>=0||!live.includes('async function womoFetch('))throw Error('Teil der Wohnmobil-App im laufenden Worker nicht eindeutig gefunden');
  const womo=live.slice(i),eigen=fs.readFileSync(path.join(__dirname,'../gutessen-worker.js'),'utf8');
  if(eigen.includes(MARKE))throw Error('Repo-Datei enthält den Teil der Wohnmobil-App bereits');
  return eigen.trimEnd()+'\n\n'+womo;
};
if(require.main===module){const [,,von,nach]=process.argv;fs.writeFileSync(nach,module.exports(fs.readFileSync(von,'utf8')),{flag:'wx'});}
