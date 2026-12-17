const {spawnSync}=require('node:child_process');
for(const f of ['openai-integration.cjs','smoke.cjs','recipe-portions.cjs', ...require('node:fs').readdirSync(__dirname).filter(f=>f.endsWith('.test.cjs')).sort()]){
 const r=spawnSync(process.execPath,[f],{cwd:__dirname,stdio:'inherit',env:{...process.env,TZ:'Europe/Berlin'}});
 if(r.status!==0)process.exit(r.status||1);
}
