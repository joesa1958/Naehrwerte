const {webkit,chromium}=require('playwright');
module.exports=()=>process.env.BROWSER==='chromium'?
 chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']}):webkit.launch();
