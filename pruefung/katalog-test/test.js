// Sämtliche Dateioperationen werden vor dem Netzwerkzugriff an diese Testablage gebunden.
const integrationDirectory='/GutEssen-V58-Abnahme-20261218';
window.testFetch=async(input,options={})=>{
 const u=new URL(input,location.href);
 const send=(url,init)=>fetch(url,{...init,redirect:'error',credentials:'omit'});
 if(u.origin===location.origin && !options.method && ['version.json','bls.json'].some(file=>u.pathname==='/integration/'+file))return fetch(u.pathname,{redirect:'error'});
 const account='https://api.dropboxapi.com',files='https://content.dropboxapi.com';
 if(options.method!=='POST')throw Error('Im Dropbox-Test gesperrt.');
 if(u.origin==='https://account.invalid'){
  if(['/oauth2/token','/2/users/get_current_account'].includes(u.pathname))return send(account+u.pathname,options);
  if(u.pathname==='/2/files/get_metadata'&&JSON.parse(options.body).path==='/naehrwerte.json')return send(account+u.pathname,{...options,body:JSON.stringify({path:integrationDirectory+'/naehrwerte.json'})});
 }
 if(u.origin==='https://files.invalid'&&['/2/files/download','/2/files/upload'].includes(u.pathname)){
  const arg=JSON.parse(options.headers['Dropbox-API-Arg']);
  const diary=arg.path==='/naehrwerte.json',status=/^\/naehrwerte-status-(alpha|beta)\.json$/.test(arg.path);
  const health=/^\/naehrwerte-health-(alpha|beta)\.(txt|json)$/.test(arg.path);
  if(!diary&&!status&&!health)throw Error('Datei außerhalb der Testauswahl.');
  if(u.pathname.endsWith('/upload')){
   if(health||!arg.strict_conflict||arg.autorename)throw Error('Schreibziel gesperrt.');
   if(diary){
    const doc=JSON.parse(await options.body.text());
    if(!arg.mode?.update||doc.people.map(p=>p.id).sort().join()!=='alpha,beta')throw Error('Vorbereitete Testdatei erforderlich.');
   }
  }
  const headers={...options.headers,'Dropbox-API-Arg':JSON.stringify({...arg,path:integrationDirectory+arg.path})};
  const r=await send(files+u.pathname,{...options,headers});
  if(diary&&u.pathname.endsWith('/download')&&r.ok){
   const doc=await r.clone().json();
   if(doc.people?.map(p=>p.id).sort().join()!=='alpha,beta')throw Error('Falscher Testbestand.');
  }
  return r;
 }
 throw Error('Dienst im Dropbox-Test gesperrt.');
};

// Lebensmittelbestand: nur Download, nur unterhalb dieser Testordner, Pfad unverändert.
const katalogRoots=['/gutessen-daten/','/gutessen-daten-test/','/GutEssen-Testexport-2026-12-18.1/gutessen-daten-test/','/gutessen-daten-test/gutessen-daten-test/'];
const integrationFetch=window.testFetch;
window.testFetch=async(input,options={})=>{
 const u=new URL(input,location.href);
 if(u.origin===location.origin&&!options.method&&['version.json','bls.json'].some(f=>u.pathname===new URL(f,location.href).pathname))return fetch(u.pathname,{redirect:'error'});
 if(u.origin==='https://files.invalid'&&u.pathname==='/2/files/download'&&options.method==='POST'){
  const arg=JSON.parse(options.headers['Dropbox-API-Arg']);
  if(katalogRoots.some(r=>arg.path.startsWith(r))&&!arg.path.includes('..'))return fetch('https://content.dropboxapi.com/2/files/download',{...options,redirect:'error',credentials:'omit'});
 }
 return integrationFetch(input,options);
};
try{if(!localStorage.getItem('integration58.katalog'))localStorage.setItem('integration58.katalog','/gutessen-daten-test/');}catch(e){}
