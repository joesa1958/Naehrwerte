// Echtes Worker-Modul, ausschließlich lokaler Fetch-Ersatz.
const src=require('node:fs').readFileSync(__dirname+'/../gutessen-worker.js','utf8');
const env={GESAMTLIMIT_USD:'15',API_USAGE_DB:require('./d1.cjs')(),GUTESSEN_ACCESS_TOKEN:'x'.repeat(40),OPENAI_API_KEY:'synthetic'};
return (async()=>{
 for(const [response,status] of [[{ok:false,status:429},429],[{ok:true,json:async()=>({status:'incomplete'})},502],[{ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{}'}]}]})},502]]){
  let called=0;
  const worker=Function('fetch',src.replace('export default','return '))(async()=>{called++;return response});
  const request=new Request('https://gutessen.invalid/analyse',{method:'POST',headers:{Authorization:'Bearer '+env.GUTESSEN_ACCESS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({kind:'meal',image:'data:image/jpeg;base64,AAAA'})});
  const r=await worker.fetch(request,env);
  if(r.status!==status||called!==1)throw Error('Worker '+r.status);
 }
 console.log('Worker 3 bestanden');
})().catch(e=>{console.error(e);process.exitCode=1});
