// Kein Durchreichen externer Anfragen. Ohne Adapter bleibt die Test-App offline.
(()=>{
 const prefix='test58.',key=prefix+'simulation',store=localStorage;
 const set=(k,v)=>store.setItem(prefix+k,JSON.stringify(v));
 const day=i=>{const d=new Date();d.setDate(d.getDate()+i);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 if(!store.getItem(key)){
  const doc=/*SAMPLE*/;
  doc.log.alpha={[day(0)]:doc.log.alpha['2026-12-11'],[day(-1)]:doc.log.alpha['2026-12-10']};
  doc.log.beta={[day(0)]:[{id:'probe',name:'Testportion',meal:'mittag',est:true,g:null,n:[250,10,5,30,null,null,null,null]}]};
  set('simulation',{doc,rev:1});set('who','alpha');
 }
 set('refresh','test');
 document.getElementById('restart').onclick=()=>{
  if(!confirm('Nur die Testdaten in diesem Browser zurücksetzen?'))return;
  for(const k of Object.keys(store))if(k.startsWith(prefix))store.removeItem(k);
  location.replace(location.pathname);
 };
 const response=(x,status=200,headers={})=>new Response(typeof x==='string'?x:JSON.stringify(x),{status,headers});
 window.testFetch=async(input,options={})=>{
  const u=new URL(input,location.href);
  if(u.origin===location.origin&&['/version.json','/bls.json'].includes(u.pathname))return fetch(u.pathname,{redirect:'error'});
  const data=JSON.parse(store.getItem(key)),rev='r'+data.rev;
  if(u.hostname==='account.invalid')return response({account_id:'isolated-test',access_token:'test',expires_in:3600,rev});
  if(u.hostname==='foto.invalid'&&u.pathname==='/kosten')return response({waehrung:'USD',seit:'2027-01-01T09:00:00.000Z',gesamtUsd:1.5,gesamtlimitUsd:15,letzterUsd:.02,ungeklaertUsd:0,voll:false});
  if(u.hostname==='foto.invalid')return response(JSON.parse(options.body).kind==='meal'?{komponenten:[{name:'Testreis',suchwort:'Testreis',gramm:125,kcal:150,fett:1,kh:32,zucker:2,ballaststoffe:1,eiweiss:4,salz:.5,wasser:80}]}:{lesbar:false});
  if(u.hostname==='produkt.invalid'){
   const code=u.pathname.split('/').pop();
   return response({products:[],status:1,product:{code,product_name:'Barcode-Testprodukt',nutriments:{'energy-kcal_100g':150,proteins_100g:3}}});
  }
  if(u.hostname!=='files.invalid')throw Error('Im Test gesperrt');
  const a=JSON.parse(options.headers['Dropbox-API-Arg']),main=a.path==='/naehrwerte.json';
  if(u.pathname.endsWith('/download')){
   const headers={'Dropbox-API-Result':JSON.stringify({rev,server_modified:new Date().toISOString()})};
   if(main)return response(data.doc,200,headers);
   if(a.path==='/rezepte.json')return response(/*RECIPES*/,200,headers);
   if(a.path.endsWith('.txt'))return response('Energie: 125 kcal\nGewicht: 72 kg',200,headers);
   return response({error_summary:'path/not_found/'},409);
  }
  if(u.pathname.endsWith('/upload')){
   if(!main)return response({rev});
   if(!a.strict_conflict||a.mode.update!==rev)return response({},409);
   const doc=JSON.parse(await options.body.text());
   set('simulation',{doc,rev:data.rev+1});return response({rev:'r'+(data.rev+1)});
  }
  throw Error('Im Test gesperrt');
 };
})();
