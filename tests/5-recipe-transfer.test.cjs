const run = require('./browser.cjs');
run('Portionswerte und Tagebuch', async ({state,go,ev,check,p,ready})=>{
  const day='2024-01-03';
  const base={name:'Test', ingredients:['100 g Reis'],steps:[],serves:2};
  state.health['/rezepte.json']=JSON.stringify({recipes:{
    a:{...base,id:'a',nutrition:{port:{kcal:210,e:8,f:4,kh:33,b:5}}},
    b:{...base,id:'b',nutritionMethod:'filtrate'},
    c:{...base,id:'c',kind:'notiz'}
  }});
  await go('rezept/'+day+'/mittag/a');
  await p.locator('#rzPortions').fill('1.5');
  check('Anleitung ausgeschlossen',await ev(()=>rezepte.map(x=>x.id).sort()),['a','b']);
  await p.locator('[data-act=rzPortEnter]').click();
  await ev(()=>sync());
  const e=state.doc.log.alpha[day].at(-1);
  check('Zielmahlzeit',e.meal,'mittag');
  check('Portionswerte mit leeren Zusatzfeldern',e.n,[315,12,6,49.5,null,7.5,null,null]);
  await p.reload();await ready();
  check('Nach Neuladen genau einmal gespeichert',await ev(id=>Object.values(view.log.alpha).flat().filter(x=>x.id===id).length,e.id),1);
  await go('rezept/'+day+'/mittag/b');
  await p.getByText(/Abgesiebtes Gericht/).first().waitFor();
  check('Keine Berechnung aus abgesiebten Zutaten',await p.locator('[data-act=rzEnter],[data-act=rzPortEnter]').count(),0);
  check('Keine Schreibzugriffe auf Rezeptdaten',state.puts.every(x=>x.a.path!=='/rezepte.json'));
}).catch(e=>{console.error(e);process.exitCode=1});
