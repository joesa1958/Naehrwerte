const {webkit,chromium}=require('playwright');
const useChromium=process.env.BROWSER==='chromium',options=useChromium?{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']}:{};
module.exports=()=>(useChromium?chromium:webkit).launch(options);
module.exports.persistent=(dir,context)=>(useChromium?chromium:webkit).launchPersistentContext(dir,{...options,...context});
