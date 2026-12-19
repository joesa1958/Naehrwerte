const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gutessen-interface-'));
 try{
 require('./device-integration.cjs')(dir);
 const read=f=>fs.readFileSync(path.join(dir,'integration',f),'utf8');
 const calls=[],window={};
 const reply=async(url,o)=>{calls.push({url,o});return new Response(JSON.stringify({people:[{id:'alpha'},{id:'beta'}]}))};
 Function('window','location','fetch',read('test.js'))(window,new URL('https://test.invalid/integration/'),reply);
 const wrapper=window.testFetch;
 const api=(endpoint,p)=>wrapper('https://files.invalid/2/files/'+endpoint,{method:'POST',headers:{'Dropbox-API-Arg':JSON.stringify({path:p})}});
 await api('download','/naehrwerte.json');
 assert.equal(JSON.parse(calls[0].o.headers['Dropbox-API-Arg']).path,'/GutEssen-V58-Abnahme-20261218/naehrwerte.json');
 await assert.rejects(api('download','/../naehrwerte.json'));
 await assert.rejects(api('upload','/naehrwerte-health-alpha.txt'));
 await assert.rejects(wrapper('https://foto.invalid/analyse',{method:'POST'}));
 assert.equal(calls.length,1);
 assert.ok(read('app.js').includes("return 'https://www.dropbox.com/oauth2/authorize?' + p"));
 assert.ok(read('index.html').includes('DROPBOX-TEST'));
 console.log('Schnittstellentest 7 bestanden');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
