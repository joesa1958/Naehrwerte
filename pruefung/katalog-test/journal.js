/* V58 – das Tagebuch bleibt im v2-Format. Die lokale Hülle ist separat versioniert. */
'use strict';
const Journal = (() => {
  const validDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
  const object = x => x !== null && typeof x==='object' && !Array.isArray(x);
  const identity = x => typeof x==='string' && x.length>0 && !Object.hasOwn(Object.prototype,x) && x!=='prototype';
  function requireValid(ok,part) {
    if(!ok) throw Error('Ungültiger Datenstand ('+part+'). Original bleibt erhalten.');
  }
  function validate(doc) {
    requireValid(object(doc) && [1,2].includes(doc.v),'Version');
    requireValid(Array.isArray(doc.people) && doc.people.length,'Profile');
    const ids=new Set();
    for(const p of doc.people){
      requireValid(object(p) && identity(p.id) && /^[a-zA-Z0-9_-]+$/.test(p.id) && !ids.has(p.id) && typeof p.name==='string','Profil');
      ids.add(p.id);
      for(const field of ['profile','custom']) if(p[field]!=null) requireValid(object(p[field]),field);
    }
    for(const k of ['log','foods','combos','ingMap','weight','pause']){
      if(['log','foods'].includes(k)||k in doc) requireValid(object(doc[k]),k);
      for(const [id,v] of Object.entries(doc[k]||{})){
        requireValid(identity(id),'Schlüssel');
        if(['log','weight','pause'].includes(k)){
          requireValid(ids.has(id)&&object(v),'Profilzuordnung');
          for(const [day,x] of Object.entries(v)){
            requireValid(validDay(day),'Datum');
            if(k==='weight')requireValid(Number.isFinite(x) && x>0,'Gewicht');
            if(k==='pause')requireValid(typeof x==='boolean','Pause');
          }
        }
      }
    }
    function checkValues(e){
      requireValid(object(e) && typeof e.name==='string' && Array.isArray(e.n) && e.n.length>=1 && e.n.length<=8 && e.n.every(x=>x===null||Number.isFinite(x)),'Nährwerte');
      if(e.g!=null)requireValid(Number.isFinite(e.g)&&e.g>=0,'Menge');
    }
    for(const days of Object.values(doc.log)){
      const seen=new Set();
      for(const entries of Object.values(days)){
        requireValid(Array.isArray(entries),'Tag');
        for(const e of entries){
          checkValues(e);
          requireValid(identity(e.id)&&!seen.has(e.id)&&typeof e.meal==='string','Eintragskennung');
          seen.add(e.id);
        }
      }
    }
    for(const [id,f] of Object.entries(doc.foods)){
      checkValues(f);
      requireValid(f.id===id && (!f.portions||Array.isArray(f.portions)),'Lebensmittel');
    }
    // V61: „Zuletzt gelöscht“ je Person (optional, ältere Versionen übergehen das Feld)
    if('trash' in doc){
      requireValid(object(doc.trash),'Papierkorb');
      for(const [id,list] of Object.entries(doc.trash)){
        requireValid(identity(id)&&ids.has(id)&&Array.isArray(list)&&list.length<=50,'Papierkorb');
        for(const x of list){
          requireValid(object(x)&&validDay(x.day),'Papierkorb');
          checkValues(x.e); requireValid(identity(x.e.id)&&typeof x.e.meal==='string','Papierkorb');
        }
      }
    }
    const combos=new Map();
    for(const group of Object.values(doc.combos||{})){
      requireValid(object(group),'Gruppen');
      for(const [id,c] of Object.entries(group)){
        requireValid(identity(id)&&c?.id===id&&Array.isArray(c.items)&&typeof c.name==='string','Mahlzeit');
        if(combos.has(id))requireValid(combos.get(id)===JSON.stringify(c),'Mahlzeit doppelt');
        combos.set(id,JSON.stringify(c)); c.items.forEach(checkValues);
      }
    }
    return doc;
  }
  function read(storage,prefix) {
    const get=(k,d)=>{const s=storage.getItem(prefix+k);return s===null?d:JSON.parse(s)};
    let data=get('journal',null);
    if(data){
      const legacy=get('pending',[]);
      // Bei einem Abbruch nach dem atomaren Schreiben kann die alte Kopie noch existieren.
      // Abweichende Aufträge nach einem Rückwechsel niemals still verwerfen.
      requireValid(Array.isArray(legacy)&&(!legacy.length||(
        JSON.stringify(legacy)===JSON.stringify(data.pending)&&
        (!get('rev',null)||get('rev',null)===data.rev)&&
        (!get('base',null)||JSON.stringify(get('base',null))===JSON.stringify(data.base))
      )),'offene Änderungen aus zwei Versionen – beide Stände sichern');
    }
    if(!data){
      data={format:1,base:get('base',null),pending:get('pending',[]),rev:get('rev',null),lastSync:get('lastSync',0),owner:null};
      requireValid(data.base||(!data.rev&&!data.pending.length),'lokale Basis');
    }
    requireValid(data.format===1&&Array.isArray(data.pending)&&(!data.rev||typeof data.rev==='string'),'Speicher');
    requireValid(data.base||(!data.rev&&!data.pending.length),'Journalbasis');
    if(data.base)validate(data.base);
    for(const op of data.pending){
      requireValid(object(op)&&['add','set','del','food','delFood','fav','profile','weight','pause','combo','delCombo','addCombo','ingMap','restore'].includes(op.t),'Auftrag');
      if(['add','set','del','profile','weight','pause','addCombo'].includes(op.t))requireValid(identity(op.p),'Auftragsprofil');
      if(['add','set','del','weight','pause','addCombo'].includes(op.t))requireValid(validDay(op.day),'Auftragsdatum');
      if(op.moveTo!=null)requireValid(validDay(op.moveTo),'Zieldatum');
      if(op.t==='set')requireValid(object(op.patch)&&!Object.hasOwn(op.patch,'id'),'Bearbeitung');
      if(op.t==='add')requireValid(identity(op.e?.id)&&(op.i==null||Number.isInteger(op.i)),'Buchung');
      if(op.t==='addCombo')requireValid(Array.isArray(op.es)&&op.es.every(e=>identity(e?.id)),'Gruppenbuchung');
      if(op.p!=null)requireValid(data.base?.people.some(p=>p.id===op.p),'Auftragsprofil');
      if(op.t==='restore')validate(op.doc);
    }
    return data;
  }
  function write(storage,prefix,data){
    const {base,rev,pending,lastSync,owner,blocked,missing}=data;
    storage.setItem(prefix+'journal',JSON.stringify({format:1,base,rev,pending,lastSync,owner,blocked,missing}));
  }
  const bytes=s=>new TextEncoder().encode(s);
  function encode(a){
    let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.subarray(i,i+8192));
    return btoa(out);
  }
  const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  async function key(password,salt){
    if(password.length<12)throw Error('Mindestens 12 Zeichen für die Sicherung wählen.');
    const material=await crypto.subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(doc,password,owner){
    const plain=bytes(JSON.stringify({doc:validate(doc),owner}));
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(password,salt),plain);
    return {gutessen:1,salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(cipher))};
  }
  async function open(file,password,owner){
    if(!file?.gutessen)return validate(file);
    requireValid(file.gutessen===1,'Sicherungsformat');
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(file.iv)},await key(password,decode(file.salt)),decode(file.data));
    const payload=JSON.parse(new TextDecoder().decode(plain));
    requireValid(!payload.owner||payload.owner===owner,'anderes Konto');
    return validate(payload.doc);
  }
  return {validate,validDay,read,write,seal,open};
})();
if(typeof module!=='undefined')module.exports=Journal;
