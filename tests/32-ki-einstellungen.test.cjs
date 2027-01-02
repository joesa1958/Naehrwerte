// V72: KI-Einstellungen wie in der Rezepte-App. App und echter Worker-Code zusammen, OpenAI nachgestellt, nur synthetische Daten.
const fs=require('node:fs'),path=require('node:path'),D1=require('./d1.cjs');
const ALT='a'.repeat(64),NEU='b'.repeat(64),SHOT=process.env.SHOTS;
require('./browser.cjs')('KI-Einstellungen',async({p,ctx,go,ev,check,state,sample})=>{
 const db=D1(),env={OPENAI_API_KEY:'geheim',GUTESSEN_ACCESS_TOKEN:ALT,GESAMTLIMIT_USD:'15',API_USAGE_DB:db},net={aus:false,wege:[],openai:0};
 const meal={gericht:'Testgericht',komponenten:[{name:'Testreis',suchwort:'Testreis',gramm:125,kcal:150,fett:1,kh:32,zucker:2,ballaststoffe:1,eiweiss:4,salz:.5,wasser:80}],sicherheit:'mittel',hinweis:''};
 const worker=Function('fetch',fs.readFileSync(path.join(__dirname,'../gutessen-worker.js'),'utf8').replace('export default','return '))(async()=>{net.openai++;return {ok:true,json:async()=>({status:'completed',usage:{input_tokens:5000,output_tokens:5000},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(meal)}]}]})};});
 const cors={'Access-Control-Allow-Origin':'https://gutessen.invalid','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET, POST'};
 await ctx.route('https://gutessen-api.*/**',async r=>{const q=r.request();if(net.aus)return r.abort();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  net.wege.push(new URL(q.url()).pathname);const a=await worker.fetch(new Request(q.url(),{method:q.method(),headers:{authorization:q.headers().authorization,'content-type':'application/json'},body:q.postData()||undefined}),env);
  if(net.warten)await new Promise(f=>setTimeout(f,net.warten));
  return r.fulfill({status:a.status,headers:cors,contentType:'application/json',body:await a.text()});});
 const box=p.locator('.kiein'),text=async()=>(await box.innerText()).replace(/ /g,' '),tap=a=>box.locator(`[data-act=${a}]`).click(),wert=t=>box.locator('.wert',{hasText:t}).locator('b').innerText();
 const shot=async n=>{if(!SHOT)return;for(const c of ['light','dark']){await p.emulateMedia({colorScheme:c});await p.waitForTimeout(250);const b=await box.boundingBox();await p.screenshot({path:`${SHOT}/${n}-${c==='light'?'hell':'dunkel'}.png`,fullPage:true,clip:{x:0,y:b.y-10+await ev(()=>scrollY),width:390,height:b.height+20}});}await p.emulateMedia({colorScheme:'light'});};
 // Vorhandener Zugang bleibt, Funktion ist ohne Zutun eingeschaltet
 const vorher=JSON.stringify(state.doc),puts=state.puts.length;
 await go('einstellungen');await box.getByText('Bisher verbraucht').waitFor();
 check('Vorhandener Zugang erhalten, KI weiter an',[await ev(()=>gutessenToken),await box.locator('[role=switch]').getAttribute('aria-checked')],[ALT,'true']);
 check('Code nur maskiert',[(await text()).includes('•••• •••• •••• auf diesem Gerät gespeichert'),(await p.content()).includes(ALT)],[true,false]);
 check('Reihenfolge der Knöpfe',await box.locator('.kiknoepfe button').allInnerTexts(),['Kopieren','Ändern','Entfernen','Speichern und prüfen']);
 check('Start 0,00 $ von 15,00 $, kein letzter Auftrag',[await wert('Bisher'),await box.getByText('Letzter Auftrag').count()],['0,00 $ von 15,00 $',0]);
 check('Hinweis „Erfasst seit“',/Erfasst seit \d+\.\d+\.\d{4}/.test(await text()));
 check('Datenschutz nennt OpenAI, nicht Anthropic',[(await text()).includes('nur an OpenAI'),(await text()).includes('Anthropic')],[true,false]);
 check('Direktlinks',await box.locator('a.row').evaluateAll(a=>a.map(x=>[x.innerText.trim(),x.href])),[['Kostengrenze bei Cloudflare ändern','https://dash.cloudflare.com/?to=/:account/workers/services/view/gutessen-api/production/settings'],['Guthaben bei OpenAI ansehen','https://platform.openai.com/account/billing/overview']]);
 // Foto → Kosten
 const foto=async()=>ev(()=>askMeal('data:image/jpeg;base64,AAAA','').then(()=>'ok',e=>e.message));
 check('Fotoauswertung',await foto(),'ok');await go('einstellungen');await ev(()=>{kiVergiss();render()});await box.getByText('Letzter Auftrag').waitFor();
 check('Echte Kosten: 5.000 ein + 5.000 aus = 0,03 $',[await wert('Bisher'),await wert('Letzter')],['0,03 $ von 15,00 $','0,03 $']);
 check('Balkenbreite',await box.locator('.kibalken i').evaluate(x=>x.style.width),'0.2%');
 db.sql.exec("INSERT INTO gutessen_kosten VALUES ('p',1,'meal','abgerechnet',0,1530000,0,0,0,0)");
 await p.locator('.top [data-act=refresh]').click();await box.getByText('1,56 $ von 15,00 $').waitFor();
 check('Aktualisieren holt neuen Stand',await wert('Bisher'),'1,56 $ von 15,00 $');await shot('v72-einstellungen');
 const mass=await ev(()=>{const r=s=>document.querySelector('.kiein '+s).getBoundingClientRect(),c=(s,k)=>getComputedStyle(document.querySelector('.kiein '+s))[k];return [r('.schalter').height,r('.kiknoepfe .secondary').height,c('.kiknoepfe .secondary','fontSize'),c('.card','borderRadius'),r('a.row').height>=56,r('.kibalken').height,document.documentElement.scrollWidth<=innerWidth];});
 check('Maße wie Rezepte-App',mass,[68,50,'17px','14px',true,8,true]);
 check('„Entfernen“ in Rot',await ev(()=>getComputedStyle(document.querySelector('.kiein [data-act=kiWeg]')).color),'rgb(194, 65, 45)');
 // Grenze
 env.GESAMTLIMIT_USD='1.60';const davor=net.openai;
 check('Grenze erreicht: Auftrag abgelehnt',(await foto()).startsWith('Kostengrenze erreicht. Es wurde nichts an OpenAI gesendet.')&&net.openai===davor);
 await go('einstellungen');await ev(()=>{kiVergiss();render()});await box.getByText('Kostengrenze erreicht').waitFor();check('Hinweis und neue Grenze sichtbar',await wert('Bisher'),'1,56 $ von 1,60 $');await shot('v72-grenze');
 env.GESAMTLIMIT_USD='x';await ev(()=>{kiVergiss();render()});await box.getByText('Kostengrenze ungültig').waitFor();check('Ungültige Grenze: Verbrauch bleibt sichtbar',await wert('Bisher'),'1,56 $');
 env.GESAMTLIMIT_USD='15';await tap('kiStand');await box.getByText('1,56 $ von 15,00 $').waitFor();
 // Zugangscode
 await ev(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.kopiert=t}}})});
 await tap('kiKopieren');check('Kopieren',await ev(()=>window.kopiert),ALT);
 await tap('kiAendern');check('Ändern: Feld leer, Code nicht angezeigt',[await p.inputValue('#ki-code'),await box.getByText('Bisher verbraucht').count()],['',0]);
 await p.fill('#ki-code','sk-falsch');await tap('kiSpeichern');check('OpenAI-Schlüssel wird nicht angenommen',[await ev(()=>gutessenToken),await ev(()=>localStorage['naehrwerte.gutessenToken'])],[ALT,JSON.stringify(ALT)]);
 await tap('kiAbbruch');check('Abbrechen behält den Code',await ev(()=>gutessenToken),ALT);
 await tap('kiAendern');await p.fill('#ki-code',NEU);await tap('kiSpeichern');await box.getByText('Zugangscode stimmt nicht').waitFor();check('Falscher Code wird erklärt',await foto(),'Zugangscode stimmt nicht. Bitte in den Einstellungen prüfen.');
 env.GUTESSEN_ACCESS_TOKEN=NEU;await tap('kiStand');await box.getByText('1,56 $').waitFor();check('Neuer Code gilt, Verbrauch unverändert',await wert('Bisher'),'1,56 $ von 15,00 $');
 await tap('kiWeg');check('Entfernen fragt nach',[await ev(()=>gutessenToken),await box.locator('[data-act=kiWeg]').innerText()],[NEU,'Wirklich entfernen?']);
 await go('');await go('einstellungen');check('Rückfrage verfällt beim Verlassen',await box.locator('[data-act=kiWeg]').innerText(),'Entfernen');
 await tap('kiWeg');await tap('kiWeg');check('Entfernt, keine Kosten mehr',[await ev(()=>gutessenToken),await ev(()=>localStorage['naehrwerte.gutessenToken']??null),await box.getByText('Kosten',{exact:true}).count()],['',null,0]);await shot('v72-ohne-code');
 await tap('kiNeu');const erzeugt=await p.inputValue('#ki-code');check('Neuer Code: 64 Zeichen, noch nicht gespeichert',[/^[a-f0-9]{64}$/.test(erzeugt),await ev(()=>gutessenToken)],[true,'']);await tap('kiSpeichern');
 check('Gespeichert',await ev(()=>gutessenToken),erzeugt);env.GUTESSEN_ACCESS_TOKEN=erzeugt;
 // Ohne Internet
 await ev(()=>{kiVergiss();render()});await box.getByText('1,56 $').waitFor();
 net.aus=true;check('Verbindung weg: verständliche Meldung',(await foto()).startsWith('Keine Verbindung zum KI-Dienst'));
 await ev(()=>{kiVergiss();render()});await box.getByText('Dienst nicht erreichbar').waitFor();
 await ctx.setOffline(true);await ev(()=>{kiVergiss();render()});await box.getByText('Kein Internet').waitFor();check('Offline: nichts gesendet',await foto(),'Kein Internet. Es wurde nichts gesendet.');await shot('v72-offline');
 net.aus=false;await ctx.setOffline(false);await box.getByText('1,56 $').waitFor();check('Wieder online: Stand kommt von selbst',await wert('Bisher'),'1,56 $ von 15,00 $');
 // Überholte Abfrage: Stand während einer laufenden Abfrage verworfen
 const weg=net.wege.length;net.warten=300;await ev(()=>{kiVergiss();kiStandHolen();setTimeout(()=>{kiVergiss();render()},100)});await p.waitForTimeout(150);env.GESAMTLIMIT_USD='20';await box.getByText('1,56 $ von 20,00 $').waitFor();net.warten=0;env.GESAMTLIMIT_USD='15';
 check('Überholter Kostenstand wird neu geholt',net.wege.length-weg,2);await ev(()=>{kiVergiss();render()});
 // Ausschalten
 await tap('kiSchalter');const anzahl=net.wege.length;check('Aus: Code bleibt, Bereich eingeklappt',[await ev(()=>gutessenToken),await box.locator('.field').count(),await box.getByText('Kosten',{exact:true}).count(),(await text()).includes('Ausgeschaltet')],[erzeugt,0,0,true]);await shot('v72-aus');
 const tag=await ev(()=>dkey());
 await go('schaetzen/'+tag+'/mittag');check('Aus: „Foto mit KI schätzen“ bleibt seit V77 sichtbar, Rest bleibt',[await p.locator('a[href^="#/foto/"]').count(),await p.getByText('kcal selbst schätzen').count()],[1,1]);
 await go('foto/'+tag+'/mittag');check('Aus: Fotoseite gesperrt',[await p.locator('input[type=file]').count(),await p.getByText('ist ausgeschaltet').count()],[0,1]);
 await go('lebensmittel/neu');check('Aus: kein Etikettenfoto, Textimport bleibt',[await p.locator('#labelin').count(),await p.getByText('Text einfügen').count()>0],[0,true]);
 check('Aus: keine Anfrage an den Dienst',[await foto(),net.wege.length],['Die KI-Fotoauswertung ist in den Einstellungen ausgeschaltet.',anzahl]);
 await p.reload();await p.waitForFunction(()=>typeof writer!=='undefined'&&writer);await go('einstellungen');check('Schalter bleibt nach Neustart aus',await box.locator('[role=switch]').getAttribute('aria-checked'),'false');
 await tap('kiSchalter');await box.getByText('1,56 $').waitFor();
 await go('lebensmittel/neu');check('An: Etikettenfoto wieder da',await p.locator('#labelin').count(),1);
 for(const z of [1.15,1.3]){await go('');await ev(z=>lsSet('font.'+who(),z),z);await go('einstellungen');await box.getByText('Bisher verbraucht').waitFor();check('Schriftgröße '+z+' ohne Überlauf',await ev(()=>[...document.querySelectorAll('.kiein *')].every(x=>x.scrollWidth<=x.clientWidth+1||getComputedStyle(x).display==='inline')));}
 // Zurücksetzen
 check('Taste „Zurücksetzen“ in Rot, vor den Links',await ev(()=>{const k=document.querySelector('[data-act=kiNull]');return [k.innerText,getComputedStyle(k).color,!!(k.compareDocumentPosition(document.querySelector('.kiein a.row'))&4)];}),['Zurücksetzen','rgb(194, 65, 45)',true]);
 await ev(()=>lsSet('font.'+who(),1));await go('');await go('einstellungen');await shot('v73-kosten');
 await tap('kiNull');check('Rückfrage, noch nichts geändert',[(await text()).includes('Verbrauch auf 0,00 $ zurücksetzen?'),await wert('Bisher'),net.wege.includes('/kosten/zuruecksetzen')],[true,'1,56 $ von 15,00 $',false]);await shot('v73-rueckfrage');
 await tap('kiNullNein');check('Abbrechen',[await wert('Bisher'),await box.locator('[data-act=kiNull]').count()],['1,56 $ von 15,00 $',1]);
 await tap('kiNull');await go('');await go('einstellungen');check('Rückfrage verfällt beim Verlassen',await box.locator('[data-act=kiNullJa]').count(),0);
 await ctx.setOffline(true);await tap('kiNull');await tap('kiNullJa');await p.locator('#toast',{hasText:'Kein Internet. Es wurde nichts zurückgesetzt.'}).waitFor();await ctx.setOffline(false);net.aus=true;await tap('kiNullJa');await p.locator('#toast',{hasText:'Keine Antwort vom KI-Dienst.'}).waitFor();await box.getByText('Dienst nicht erreichbar').waitFor();net.aus=false;await tap('kiStand');await box.getByText('1,56 $').waitFor();
 check('Ohne Verbindung nichts zurückgesetzt',db.sql.prepare("SELECT COUNT(*) n FROM gutessen_kosten WHERE art='start'").get().n,1);
 await tap('kiNull');await box.locator('[data-act=kiNullJa]').dblclick();await box.getByText('0,00 $ von 15,00 $').waitFor();
 check('Zurückgesetzt, Taste weg, Grenze bleibt',[await wert('Bisher'),await box.locator('[data-act^=kiNull]').count(),await box.getByText('Letzter Auftrag').count(),net.wege.filter(x=>x==='/kosten/zuruecksetzen').length],['0,00 $ von 15,00 $',0,0,1]);
 check('Nächstes Foto zählt wieder',await foto(),'ok');await ev(()=>{kiVergiss();render()});await box.getByText('0,03 $ von 15,00 $').waitFor();
 check('Tagebuch unberührt, nichts nach Dropbox geschrieben',[JSON.stringify(state.doc)===vorher,state.puts.slice(puts).filter(x=>x.a.path==='/naehrwerte.json').length],[true,0]);
 check('Kein Zugang in der Dropbox-Datei',JSON.stringify(state.puts).includes(erzeugt),false);
},{seed:{gutessenToken:ALT}});
