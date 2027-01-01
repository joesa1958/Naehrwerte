// Nur für die Testseite: führt den echten GutEssen-Worker im Browser aus. OpenAI-Antwort und Kostendatenbank sind nachgestellt.
window.kiTestdienst=(()=>{
 const key='integration58.kiBuch',ls=localStorage,lies=()=>JSON.parse(ls.getItem(key)||'null'),schreib=x=>ls.setItem(key,JSON.stringify(x));
 const code='0'.repeat(64);
 if(!lies()){schreib({limit:'15',zeilen:[{id:'start',zeit:Date.now(),art:'start',stand:'start',reserviert:0,kosten:0}]});ls.setItem('integration58.gutessenToken',JSON.stringify(code));}
 const summe=(z,f)=>z.reduce((a,x)=>a+(f(x)||0),0);
 const seit=z=>z.slice(z.findLastIndex(x=>x.art==='start')); // ab der letzten Startzeile
 // Nachbildung genau der Anweisungen des Workers; gegen echtes SQLite prüft sie tests/31-ki-kosten.test.cjs.
 const db={prepare:sql=>({bind:(...v)=>({
  run:async()=>{const b=lies(),z=b.zeilen;let n=0;
   if(sql.includes('NOT EXISTS')){if(!z.some(x=>x.kosten===null&&x.zeit>=v[2])){z.push({id:v[0],zeit:v[1],art:'start',stand:'start',reserviert:0,kosten:0});n=1;}}
   else if(sql.startsWith('INSERT')){const [id,zeit,art,stand,reserviert,r,limit]=v;if(summe(seit(z),x=>x.kosten??x.reserviert)+r<=limit){z.push({id,zeit,art,stand,reserviert,kosten:null});n=1;}}
   else {const x=z.find(y=>y.id===v[v.length-1]&&y.kosten===null);if(x){x.stand=v[0];x.kosten=sql.includes('kosten=0')?0:v[1];n=1;}}
   schreib(b);return {meta:{changes:n}};},
  first:async()=>{const z=seit(lies().zeilen);
   if(sql.startsWith('SELECT kosten'))return z.filter(x=>x.stand===v[0]).at(-1)||null;
   return {seit:z[0].zeit,verbraucht:summe(z,x=>x.kosten),offen:summe(z,x=>x.kosten===null&&x.reserviert),ungeklaert:summe(z,x=>x.kosten===null&&x.zeit<v[0]&&x.reserviert)};}
 })})};
 const teil={name:'Testreis',suchwort:'Testreis',gramm:125,kcal:150,fett:1,kh:32,zucker:2,ballaststoffe:1,eiweiss:4,salz:.5,wasser:80};
 const openai=async(url,o)=>{const art=JSON.parse(o.body).text.format.name;await new Promise(r=>setTimeout(r,800));
  const daten=art==='gutessen_meal'?{gericht:'Testgericht',komponenten:[teil],sicherheit:'mittel',hinweis:'Testantwort, das Foto wurde nicht übertragen.'}:{name:'Testprodukt',marke:'Test',einheit:'g',kcal:200,fett:5,kh:30,zucker:10,ballaststoffe:2,eiweiss:6,salz:.5,portion_name:'',portion_menge:0,lesbar:true};
  return new Response(JSON.stringify({status:'completed',service_tier:'default',usage:{input_tokens:3200,input_tokens_details:{cached_tokens:0,cache_write_tokens:0},output_tokens:3400},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(daten)}]}]}));};
 const worker=(fetch=>{
/*WORKER*/
 })(openai);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-kitest]');if(!b)return;const x=lies();x.limit=b.dataset.kitest;schreib(x);document.querySelector('[data-act=refresh]')?.click();});
 return async(u,o)=>{if(navigator.onLine===false)throw new TypeError('offline');
  return worker.fetch(new Request(u,{method:o.method||'GET',headers:o.headers,body:o.body}),{OPENAI_API_KEY:'nachgestellt',GUTESSEN_ACCESS_TOKEN:code,GESAMTLIMIT_USD:lies().limit,API_USAGE_DB:db});};
})();
