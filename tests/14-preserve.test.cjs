require('./browser.cjs')('Bestandsschutz',async({go,p,ev,check,state})=>{
 const d='2024-01-19', values=[301.25,8.35,7.125,48.333,3.8,4.123,.042,72.24];
 await ev(async({d,values})=>{
  commit({t:'add',p:who(),day:d,e:{id:'eight',meal:'abend',name:'Probe',g:null,n:values,est:true}});clearTimeout(syncTimer);await sync();
 },{d,values});
 await go('eintrag/'+d+'/eight');await p.locator('[data-act=quickUpdate]').click();await ev(()=>sync());
 check('Alle acht Werte nach unverändertem Speichern',state.doc.log.alpha[d][0].n,values);
 const user=state.doc.people[0];user.custom={salt:.042,additional:'historisch'};state.rev++;
 await ev(()=>sync());await go('bearbeiten');
 check('Zielpräzision im Formular',await p.locator('#gsalt').inputValue(),'0,042');
 await p.locator('#pk').fill('83kg');await ev(()=>document.querySelector('#profform').requestSubmit());
 check('Fehlerhaftes Gewicht abgelehnt',await ev(()=>store.pending.length),0);
 await p.locator('#pk').fill('83,125');
 await p.locator('#gsalt').fill('x');await ev(()=>document.querySelector('#profform').requestSubmit());
 check('Fehlerhaftes Ziel abgelehnt',await ev(()=>store.pending.length),0);
 await p.locator('#gsalt').fill('0,042');await ev(async()=>{document.querySelector('#profform').requestSubmit();await sync()});
 check('Ziele und unbekannte Angaben erhalten',state.doc.people[0].custom,{salt:.042,additional:'historisch'});
 check('Gewicht ohne Speicherrundung',state.doc.people[0].profile.kg,83.125);
 check('Profil bei Speicherfehler stabil',await ev(()=>{
  const setter=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};
  try{return chooseProfile('beta')===false&&who()==='alpha'}finally{Storage.prototype.setItem=setter}
 }));
}).catch(e=>{console.error(e);process.exitCode=1});
