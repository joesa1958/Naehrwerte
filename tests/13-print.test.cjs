const {execFileSync}=require('node:child_process');
require('./browser.cjs')('A4-Berichte',async({p,ev,check})=>{
 await p.waitForFunction(()=>Object.hasOwn(healthWarning,'beta'));
 await p.emulateMedia({media:'print'});
 for(const [kind,count] of [['Monat kurz',1],['Monat vollständig',31],['Protokoll kurz',1],['Protokoll lang',180]]){
  const month=kind.startsWith('Monat');
  await ev(({month,count})=>{
   const log={};
   for(let i=0;i<count;i++){
    const day=dadd('2024-01-01',i%31);
    (log[day]||=[]).push({id:'s'+i,name:'Probe'+String(i).padStart(3,'0'),meal:'abend',g:100,n:[101,2,3,4,null,0,0.12,75]});
   }
   view.log[who()]=log;
   document.body.style.zoom='1.25';
   document.querySelector('#app').innerHTML=month?vReport('2024-01'):vProtocol('2024-01-01',count===1?'2024-01-01':'2024-01-31');
   if(!document.querySelector('.testbanner'))document.body.insertAdjacentHTML('afterbegin','<aside class="testbanner noprint">Test zurücksetzen</aside>');
  },{month,count});
  check(kind+' Druckbereich',await ev(()=>getComputedStyle(document.querySelector('.testbanner')).display==='none'&&getComputedStyle(document.querySelector('.tablewrap')).overflowX==='visible'));
  if(process.env.BROWSER!=='chromium')continue;
  const pdf=await p.pdf({format:'A4',preferCSSPageSize:true,displayHeaderFooter:false});
  const pages=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'}).split('\f');
  if(pages.at(-1)==='')pages.pop();
  console.log(kind,pages.length,'PDF-Seiten');
  check(kind+' Umfang',count===180?pages.length>1:pages.length===1);
  check(kind+' Inhalt',pages.every(page=>page.trim().length>0)&&pages.at(-1).includes('Schnitt')&&!pages.join('').includes('Unvollständig')&&!pages.join('').includes('nur bekannte')&&pages[0].includes('–')&&!pages.join('').includes('zurücksetzen'));
  check(kind+' letzte Spalte',pages.every(page=>month?/\bSa\s+l\b/.test(page):page.includes('Salz')));
  if(!month)check(kind+' alle Positionen',Array.from({length:count},(_,i)=>'Probe'+String(i).padStart(3,'0')).every(id=>pages.join('').includes(id)));
 }
}).catch(e=>{console.error(e);process.exitCode=1});
