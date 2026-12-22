'use strict';
/* GutEssen V66 · Nährwerttext lokal auswerten (ohne KI, ohne Netz).
   Ergebnis ist nur ein Vorschlag für die Eingabemaske „Neues Lebensmittel“. Gespeichert wird erst nach Bestätigung.
   Grundsätze: fehlende Angaben bleiben unbekannt (null), keine Schätzung, Portionswerte werden nie als Werte je 100 g/ml
   übernommen, Widersprüche und unklare Zuordnungen werden gemeldet statt geraten.
   Empfohlenes Format: siehe TEXTIMPORT_FORMAT.md (Kopfzeile „GutEssen-Import 1“). */
(function (root) {
  const KEYS = ['kcal', 'p', 'f', 'c', 'sugar', 'fiber', 'salt', 'water']; // Reihenfolge wie n[] in der App
  const LABEL = { kcal: 'kcal', p: 'Eiweiß', f: 'Fett', c: 'Kohlenhydrate', sugar: 'Zucker', fiber: 'Ballaststoffe', salt: 'Salz', water: 'Wasser' };
  /* Kleinschreibung ohne Umlaute, gleiche Länge wie das Original (Positionen bleiben gültig) */
  const low = s => String(s).toLowerCase().replace(/[äáàâ]/g, 'a').replace(/[öóòô]/g, 'o').replace(/[üúùû]/g, 'u').replace(/ß/g, 's').replace(/[éèê]/g, 'e');
  const E = '(?![a-z])';
  /* Bezeichnungen (deutsch und englisch). Zuerst die zu ignorierenden Unterpunkte, damit „gesättigte Fettsäuren“ nie als Fett zählt. */
  const IGNORE = new RegExp('^(?:gesattigte?|ges\\.|saturate[sd]?|saturated fat|einfach|mehrfach|ungesattigte?|monounsat|polyunsat|trans|fettsauren|fatty acids|starke|starch|zuckeralkohole?|mehrwertige|polyole?|polyols?|sugar alcohols?|cholesterin|cholesterol|kalium|potassium|calcium|kalzium|eisen|iron|vitamin|magnesium|zink|zinc|laktose|lactose|alkohol|alcohol|zugesetzte?r?|added|incl|includes|omega|broteinheit|glyk|koffein|caffeine|fruktose|fructose|glukose|glucose|saccharose|sucrose|davon\\s*$)');
  const KEYPAT = [
    ['kcal', 'energie(?:wert|gehalt)?|brennwert|energy|kalorien|calories|kcal|kj'],
    ['f', 'fett(?:gehalt)?(?: gesamt| insgesamt)?|gesamtfett|total fat|fat|fette'],
    ['c', 'kohlenhydrate?|kohlehydrate?|kh|carbohydrates?|carbs?|total carbohydrates?'],
    ['sugar', 'zucker(?:gehalt)?|sugars?|total sugars?'],
    ['fiber', 'ballaststoffe?|dietary fib(?:re|er)|fibres?|fibers?|nahrungsfasern?'],
    ['p', 'eiweiss?(?:gehalt)?|proteine?|proteins?|eiweis'],
    ['salt', 'salz(?:gehalt)?|speisesalz|salt'],
    ['sodium', 'natrium|sodium'],
    ['water', 'wasser(?:gehalt|anteil)?|water(?: content)?|feuchtigkeit|moisture']
  ].map(([k, p]) => [k, new RegExp('^(?:' + p + ')' + E)]);
  /* Wörter, an denen eine Zeile wie „Fett 6,8 g, davon gesättigte Fettsäuren 1,2 g, Kohlenhydrate 63 g“ aufgeteilt wird */
  const SPLIT = new RegExp('(?<![a-z])(?:davon|of which|' + KEYPAT.map(([, r]) => r.source.slice(4, -E.length - 1).replace('|kcal|kj', '')).join('|') +
    '|gesattigte?|saturates|saturated|einfach|mehrfach|starke|starch|zuckeralkohole?|mehrwertige|polyole|cholesterin|cholesterol|kalium|potassium|calcium|vitamin|laktose|lactose|alkohol|alcohol|added sugars?|zugesetzte?r? zucker)' + E, 'g');

  const PORTION_WORD = 'portion|serving|stuck|riegel|scheibe|glas|becher|flasche|dose|tasse|keks|kugel|loffel|essloffel|teeloffel|el|tl|bar|piece|slice|cup|glass|can|bottle|cookie|biscuit|tablespoon|teaspoon|tbsp|tsp|stange|ei|frucht|beutel|tafel|riegels';
  const PORT_DE = { serving: 'Portion', bar: 'Riegel', piece: 'Stück', slice: 'Scheibe', cup: 'Tasse', glass: 'Glas', can: 'Dose', bottle: 'Flasche', cookie: 'Keks', biscuit: 'Keks', tablespoon: 'EL', tbsp: 'EL', teaspoon: 'TL', tsp: 'TL', el: 'EL', tl: 'TL' };
  const NUM = '(\\d+(?:[.,]\\d+)*)';
  const RE_H100 = new RegExp('(?<![a-z0-9.,])(?:(?:pro|je|per|auf|in|bezogen auf)\\s*)?100\\s*(g|gr|gramm|grams?|ml|milliliter|millilitre|milliliters?)' + E, 'g');
  const RE_POR = new RegExp('(?<![a-z])(?:(?:pro|je|per|a|1)\\s+)?(?:1\\s+)?(' + PORTION_WORD + ')' + E + '(?:\\s*(?:\\(|=|:|a|von|of|zu)?\\s*(?:ca\\.?\\s*)?' + NUM + '\\s*(g|gramm|ml)' + E + '\\)?)?', 'g');
  const BASIS_PHRASE = new RegExp('\\(?\\s*(?:pro|je|per|bezogen auf)\\s+(?:100\\s*(?:g|gr|gramm|ml)' + E + '|(?:1\\s+)?(?:' + PORTION_WORD + ')' + E + '(?:\\s*\\(?\\s*=?\\s*' + NUM + '\\s*(?:g|ml)' + E + '\\s*\\)?)?)\\s*\\)?', 'g');
  const RE_PCT = /(?:^|[^a-z])(?:ri|gda|nrv|dv|rm)(?![a-z])|referenzmenge|tagesbedarf|tageszufuhr|zufuhr|daily value|richtwert|^\s*%\s*$|%\s*(?:ri|gda|nrv|dv)/;
  const RE_UNKNOWN = /^(?:unbekannt|keine angabe|k\.?\s*a\.?|n\/?a|nicht angegeben|nicht bekannt|unknown|not (?:stated|available|given)|—|–|-|\?|leer|null)$/;

  /* Zahlen: Komma oder Punkt als Dezimalzeichen; bei Energie „1.580“ = 1580 (Tausenderpunkt) */
  function toNum(s, energy) {
    s = String(s).trim();
    if (energy && /^[1-9]\d{0,2}[.,]\d{3}$/.test(s)) return Number(s.replace(/[.,]/, ''));
    if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
    if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(s)) return Number(s.replace(/,/g, ''));
    if (/^\d+(?:[.,]\d+)?$/.test(s)) return Number(s.replace(',', '.'));
    return NaN;
  }
  const fmt = x => String(Math.round(x * 1000) / 1000).replace('.', ',');

  /* Bezugsangaben in einem Text finden (Kopfzeile, Abschnitt, Bezeichnung): [{t:'h100',u}|{t:'por',n,g,u}|{t:'pct'}] in Textreihenfolge */
  function markers(s) {
    const out = [], used = [];
    for (const m of s.matchAll(RE_POR)) {
      const w = m[1];
      // „ei“, „el“, „tl“ nur mit Mengenangabe; „stuck“ allein in „Stückgewicht“ wird anderswo behandelt
      if (['ei', 'el', 'tl', 'frucht', 'kugel', 'stange', 'beutel', 'tafel'].includes(w) && !m[2]) continue;
      out.push({ t: 'por', i: m.index, n: PORT_DE[w] || w.charAt(0).toUpperCase() + w.slice(1).replace('stuck', 'Stück').replace(/^Stuck$/, 'Stück'), g: m[2] ? toNum(m[2]) : null, u: m[3] === 'ml' ? 'ml' : 'g' });
      used.push([m.index, m.index + m[0].length]);
    }
    for (const m of s.matchAll(RE_H100)) {
      if (used.some(([a, b]) => m.index >= a && m.index < b)) continue;
      out.push({ t: 'h100', i: m.index, u: /^m/.test(m[1]) ? 'ml' : 'g' });
    }
    if (RE_PCT.test(s)) { const i = s.search(/%|ri\b|gda|nrv|referenz|zufuhr|daily|richtwert|tagesbedarf/); out.push({ t: 'pct', i: i < 0 ? s.length : i }); }
    return out.sort((a, b) => a.i - b.i);
  }
  /* Werte in einem Textstück: [{v, u, approx, lt, range}] (Einheit klein, ohne „%“-Werte bei Nährstoffen außer Wasser) */
  function values(s, energy) {
    const out = [];
    const re = new RegExp('(<\\s*=?|≤|unter|weniger als|max\\.?|ca\\.?|circa|etwa|~|≈|rund)?\\s*' + NUM + '(?:\\s*(?:-|–|bis)\\s*' + NUM + ')?\\s*(kj|kcal|cal|mg|µg|mcg|g|gramm|gr|ml|%)?' + E, 'g');
    for (const m of s.matchAll(re)) {
      const v = toNum(m[2], energy); if (!Number.isFinite(v)) continue;
      const pre = (m[1] || '').trim();
      out.push({ v, u: (m[4] || '').replace(/^(gramm|gr)$/, 'g').replace(/^cal$/, 'kcal'), approx: /ca|circa|etwa|~|≈|rund/.test(pre), lt: /<|≤|unter|weniger|max/.test(pre), range: m[3] != null });
    }
    return out;
  }

  /* JSON (z. B. aus einer KI-Antwort) in einfache Zeilen „Schlüssel: Wert“ umwandeln */
  function jsonLines(text) {
    const t = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    if (!/^[{[]/.test(t)) return null;
    let o; try { o = JSON.parse(t); } catch (e) { return null; }
    const lines = [];
    const walk = (x, k) => {
      if (x && typeof x === 'object' && !Array.isArray(x)) { for (const [kk, v] of Object.entries(x)) walk(v, /^(naehrwerte|nahrwerte|nährwerte|nutrients|nutrition|werte|values|per_?100|je_?100)/i.test(kk) ? (k || '') : kk.replace(/_/g, ' ')); }
      else if (Array.isArray(x)) x.forEach(v => walk(v, k));
      else if (k) lines.push(k + ': ' + (x == null ? 'unbekannt' : String(x)));
    };
    walk(o, '');
    return lines.join('\n');
  }

  /* Kennzeilen „Name: …“, „Marke: …“, „Bezug: …“, „Portion: …“ */
  const META = [
    ['name', /^(?:name|produkt(?:name)?|lebensmittel|bezeichnung|artikel|product(?: name)?|food|titel)\s*[:=]\s*/],
    ['brand', /^(?:marke|hersteller|brand|manufacturer|anbieter|marke\/hersteller)\s*[:=]\s*/],
    ['basis', /^(?:bezug(?:sbasis|sgrosse|smenge)?|basis|referenz(?:menge)?|werte je|angaben je|nahrwerte je|per|je|bezogen auf|reference)\s*[:=]\s*/],
    ['portion', /^(?:portion(?:sgrosse|sangabe|en)?|serving(?: size)?|stuckgewicht|gewicht pro stuck|stuck|einheit(?:en)?|mengeneinheit(?:en)?|units?|piece weight|portion size)\s*[:=]\s*/],
    ['pack', /^(?:packung(?:sgrosse|sinhalt)?|inhalt|fullmenge|nettogewicht|net weight|abtropfgewicht|nettofullmenge)\s*[:=]\s*/]
  ];
  const clean = s => s.replace(/\*\*|__|`/g, '').replace(/^[\s>#*•·\-–—|]+/, '').replace(/[\s|]+$/, '').trim();

  function portionItem(txt, defName) {
    const l = low(txt).trim().replace(/[.;]+$/, '');
    if (!l) return null;
    let m = l.match(new RegExp('^(?:(\\d+)\\s+)?([a-z][a-z \\-]*?)?\\s*(?:=|\\(|:|a|zu|von|of|entspricht|ca\\.?)?\\s*(?:ca\\.?\\s*)?' + NUM + '\\s*(g|gramm|ml)' + E + '\\)?$'));
    if (!m) return null;
    const g = toNum(m[3]); if (!(g > 0)) return null;
    const cnt = m[1] ? Number(m[1]) : 1, w = (m[2] || '').trim();
    const start = w ? l.indexOf(w) : -1;
    let n = w ? (PORT_DE[w] || txt.trim().slice(start, start + w.length)) : defName;
    if (!w && cnt === 1 && defName) n = defName;
    if (cnt > 1) n = cnt + ' ' + n;
    n = n.charAt(0).toUpperCase() + n.slice(1);
    if (/^(?:portion|serving)$/i.test(n)) n = 'Portion';
    return { n, g, u: m[4] === 'ml' ? 'ml' : 'g' };
  }

  function parse(input) {
    let text = String(input || '').replace(/\r/g, '').replace(/\u00a0|\u2009|\u202f/g, ' ');
    const js = jsonLines(text); if (js != null) text = js;
    const res = { recognized: false, name: '', nameSure: false, brand: '', unit: null, n: Array(8).fill(null), got: {}, flags: {}, notes: [], portions: [], basisOk: false };
    const buckets = { h100: {}, por: {}, open: {} }; // je Schlüssel Liste gefundener Werte
    const hasPor = { any: false }, units = new Set();
    let sect = null, cols = null, tableCols = null, firstNutrient = -1, nameGuess = '';
    const lines = text.split('\n');
    const add = (bucket, key, val) => { (buckets[bucket][key] = buckets[bucket][key] || []).push(val); };
    const note = s => { if (!res.notes.includes(s)) res.notes.push(s); };
    const flag = (k, s) => { res.flags[k] = res.flags[k] ? res.flags[k] + ' ' + s : s; };

    /* Einen Nährstoff aus Bezeichnung + Wertetext auswerten und dem passenden Bezug zuordnen */
    function nutrient(key, label, rest, basis, colIdx, nCols) {
      const energy = key === 'kcal';
      const lu = /\bkj\b/.test(label) ? 'kj' : /kcal|kalorien|calories/.test(label) ? 'kcal' : /\(mg\)|in mg|\bmg\b/.test(label) ? 'mg' : '';
      const rt = rest.replace(/[:=|]/g, ' ').trim();
      if (RE_UNKNOWN.test(rt.replace(/\s+/g, ' ').replace(/[.*]+$/, '').trim()) || /^(?:unbekannt|keine angabe|n\/a)/.test(rt)) { add(basis || 'open', key, { unknown: true }); return; }
      if (/^(?:spuren|trace|in spuren)/.test(rt)) { add(basis || 'open', key, { unknown: true, why: 'nur „Spuren“ angegeben' }); return; }
      let vs = values(rest, energy).filter(x => x.u !== 'µg' && x.u !== 'mcg');
      if (key !== 'water') vs = vs.filter(x => x.u !== '%'); else if (vs.some(x => x.u !== '%')) vs = vs.filter(x => x.u !== '%');
      if (!vs.length) return;
      const pick = list => {
        if (colIdx != null) return list.length === nCols ? list[colIdx] : list.length === 1 && nCols > 1 ? { ambiguous: true } : list.length === 1 ? list[0] : { ambiguous: true };
        return list.length === 1 ? list[0] : list.length > 1 && list.every(x => x.v === list[0].v) ? list[0] : { ambiguous: true, all: list };
      };
      if (energy) {
        const kc = vs.filter(x => x.u === 'kcal' || (!x.u && lu === 'kcal')), kj = vs.filter(x => x.u === 'kj' || (!x.u && lu === 'kj'));
        const a = kc.length ? pick(kc) : null, b = kj.length ? pick(kj) : null;
        if (!a && !b) { if (vs.some(x => !x.u)) add(basis || 'open', key, { flag: 'Energie ohne Einheit (kcal oder kJ?) – nicht übernommen.' }); return; }
        if ((a && a.ambiguous) || (!a && b.ambiguous)) { add(basis || 'open', key, { flag: 'Energie: mehrere Werte, Zuordnung nicht eindeutig – nicht übernommen.' }); return; }
        add(basis || 'open', key, { v: a ? a.v : null, kj: b && !b.ambiguous ? b.v : null, approx: (a || b).approx, lt: (a || b).lt, range: (a || b).range });
        return;
      }
      const w = pick(vs);
      if (w.ambiguous) { add(basis || 'open', key, { flag: LABEL[key === 'sodium' ? 'salt' : key] + ': mehrere Werte (' + (w.all || vs).map(x => fmt(x.v) + (x.u ? ' ' + x.u : '')).join(', ') + '), Zuordnung nicht eindeutig – nicht übernommen.' }); return; }
      let v = w.v; const u = w.u || lu;
      if (u === 'mg') v = v / 1000;
      if (u === 'kcal' || u === 'kj' || u === 'ml') { add(basis || 'open', key, { flag: LABEL[key === 'sodium' ? 'salt' : key] + ': unpassende Einheit „' + u + '“ – nicht übernommen.' }); return; }
      add(basis || 'open', key, { v, approx: w.approx, lt: w.lt, range: w.range, pct: u === '%' });
    }

    /* Bezugsart eines Abschnitts oder einer Spalte */
    const kindOf = ms => { const t = ms.filter(m => m.t !== 'pct'); if (!t.length) return ms.length ? { t: 'pct' } : null; return t[0]; };
    const basisOf = mk => !mk ? null : mk.t === 'h100' ? (units.add(mk.u), 'h100') : mk.t === 'por' ? (hasPor.any = true, mk.g && mk.g > 0 && mk.n && res.portions.push({ n: mk.n, g: mk.g, u: mk.u }), 'por') : null;

    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li];
      if (!raw.trim() || /^\s*\|?\s*:?-{2,}/.test(raw) || /^\s*(?:```|-{3,}|={3,})\s*$/.test(raw)) continue;
      if (/^\s*gutessen-import/i.test(raw)) { res.recognized = true; continue; }
      /* Tabellenzeile (Markdown mit |, oder Tabulatoren) */
      const isTable = /\|/.test(raw) || /\t/.test(raw);
      if (isTable) {
        let cells = raw.includes('|') ? raw.split('|') : raw.split('\t');
        if (raw.includes('|')) { if (!cells[0].trim()) cells.shift(); if (cells.length && !cells[cells.length - 1].trim()) cells.pop(); }
        cells = cells.map(c => low(clean(c)));
        const lab = (cells[0] || '').replace(/^(?:davon|of which|- )\s*/, '').trim();
        const key = (KEYPAT.find(([, r]) => r.test(lab)) || [])[0];
        if (!key || IGNORE.test(lab)) {
          if (IGNORE.test(lab)) continue;
          const types = cells.map(c => kindOf(markers(c)));
          if (types.some(t => t && t.t !== 'pct')) { tableCols = types; types.forEach(t => basisOf(t)); }
          else { const m0 = metaLine(raw); if (!m0 && firstNutrient < 0 && !nameGuess && cells[0] && cells.length <= 2) {} }
          continue;
        }
        if (firstNutrient < 0) firstNutrient = li;
        const lm = kindOf(markers(lab));
        if (lm && lm.t !== 'pct') { nutrient(key, lab, cells.slice(1).join(' '), basisOf(lm)); continue; }
        if (tableCols) {
          let done = false;
          for (let j = 1; j < cells.length; j++) {
            const t = tableCols[j]; if (!t || t.t === 'pct') continue;
            nutrient(key, lab, cells[j], t.t === 'h100' ? 'h100' : 'por'); done = true;
          }
          if (!done) nutrient(key, lab, cells.slice(1).join(' '), sect);
        } else nutrient(key, lab, cells.slice(1).join(' '), sect);
        continue;
      }
      /* Kennzeilen */
      if (metaLine(raw)) continue;
      /* Fließtext: an Nährstoffwörtern aufteilen */
      const L = low(raw.replace(/\*\*|__|`/g, ' ')).replace(/[•·]/g, ',');
      const pos = [...L.matchAll(SPLIT)].map(m => m.index);
      const prefix = pos.length ? L.slice(0, pos[0]) : L;
      const pms = markers(prefix);
      if (!pos.length) {
        // Kopf- oder Abschnittszeile („Nährwerte je 100 g“, „pro 100 g | pro Portion (30 g)“)
        const sig = pms.filter(m => m.t !== 'pct');
        if (sig.length >= 2) { cols = pms; sect = null; pms.forEach(m => basisOf(m)); }
        else if (sig.length === 1) { sect = basisOf(sig[0]); cols = pms.length > 1 ? pms : null; }
        // „1 Riegel = 35 g“ als freie Zeile
        const pl = L.match(/^\s*[-*]?\s*1\s+([a-z]+)\s*(?:=|entspricht|a|ca\.)\s*(?:ca\.?\s*)?(\d+(?:[.,]\d+)?)\s*(g|ml)\b/);
        if (pl && !sig.length) { const it = portionItem(raw.replace(/^\s*[-*]\s*/, '').replace(/entspricht|ca\./g, '='), ''); if (it) { res.portions.push(it); res.recognized = true; } }
        else if (!sig.length && firstNutrient < 0 && !nameGuess) {
          const c = clean(raw).replace(/[:]$/, '');
          if (c.length >= 2 && c.length <= 60 && !/[.?!:]$/.test(c) && !/\d\s*(g|kcal|kj|ml)\b/i.test(c) && !/^(nahrwert|nutrition|hier|gerne|klar|die nahrwert|durchschnittlich|typical|average|zutaten|ingredients|quelle|source|hinweis|angaben|tabelle|werte|naturlich|okay|ok\b|sure|here)/.test(low(c))) nameGuess = c;
        }
        else if (sig.length && firstNutrient < 0 && !nameGuess) {
          // „Haferdrink Barista – Nährwerte pro 100 ml“
          const c = clean(raw).split(/\s+[–—-]\s+|:/)[0].trim();
          if (c && !markers(low(c)).length && !/^(nahrwert|nutrition|durchschnittlich|typical|average|angaben|werte|pro|je|per)/.test(low(c)) && c.length <= 80) nameGuess = c;
        }
        continue;
      }
      if (firstNutrient < 0) firstNutrient = li;
      let lineBasis = sect;
      const psig = pms.filter(m => m.t !== 'pct');
      if (psig.length === 1) { lineBasis = basisOf(psig[0]); sect = lineBasis; cols = null; }
      else if (psig.length >= 2) { cols = pms; sect = null; pms.forEach(m => basisOf(m)); lineBasis = null; }
      for (let k = 0; k < pos.length; k++) {
        const seg = L.slice(pos[k], k + 1 < pos.length ? pos[k + 1] : L.length).replace(/^[\s,;]+|[\s,;.]+$/g, '');
        let lab = seg.replace(/^(?:davon|of which)\s*/, '');
        if (!lab || IGNORE.test(lab)) continue;
        const hit = KEYPAT.find(([, r]) => r.test(lab)); if (!hit) continue;
        const key = hit[0], lm0 = lab.match(hit[1])[0];
        const rest = lab.slice(lm0.length);
        // Bezugszusatz in der Bezeichnung: „Energie (pro 100 g): …“, „Zucker pro Portion: …“
        const phrases = rest.match(BASIS_PHRASE) || [];
        const segMs = markers(phrases.join(' '));
        const vtxt = rest.replace(BASIS_PHRASE, ' ');
        const fv = vtxt.search(/\d/), labx = lm0 + ' ' + (fv > 0 ? vtxt.slice(0, fv) : '');
        const sm = segMs.filter(m => m.t !== 'pct');
        if (sm.length === 1) { nutrient(key, labx, vtxt, basisOf(sm[0])); continue; }
        if (cols && !lineBasis) {
          const nc = cols.filter(m => m.t !== 'pct'), idx = nc.findIndex(m => m.t === 'h100');
          if (idx >= 0) nutrient(key, labx, vtxt, 'h100', idx, nc.length);
          const pidx = nc.findIndex(m => m.t === 'por'); if (pidx >= 0) nutrient(key, labx, vtxt, 'por', pidx, nc.length);
          continue;
        }
        nutrient(key, labx, vtxt, lineBasis);
      }
    }

    function metaLine(raw) {
      const c = clean(raw), l = low(c);
      for (const [k, re] of META) {
        const m = l.match(re); if (!m) continue;
        const v = c.slice(m[0].length).trim().replace(/\*\*/g, '');
        if (k === 'name') { if (v && !RE_UNKNOWN.test(low(v))) { res.name = v; res.nameSure = true; } res.recognized = true; return true; }
        if (k === 'brand') { if (v && !RE_UNKNOWN.test(low(v)) && !/^(keine|ohne|unbekannt|-|–)/i.test(v)) res.brand = v; res.recognized = true; return true; }
        if (k === 'basis') { const ms = markers(low(v)).filter(x => x.t !== 'pct'); if (ms.length) { sect = basisOf(ms[0]); cols = null; } else if (/^\s*(g|gramm)\s*$/.test(low(v))) { sect = 'h100'; units.add('g'); } else if (/^\s*ml\s*$/.test(low(v))) { sect = 'h100'; units.add('ml'); } res.recognized = true; return true; }
        if (k === 'pack') { if (v) note('Packungsangabe „' + v + '“ nicht als Portion übernommen.'); res.recognized = true; return true; }
        if (k === 'portion') {
          const def = /stuck|piece/.test(m[0]) ? 'Stück' : /einheit|unit/.test(m[0]) ? '' : 'Portion';
          for (const part of v.split(/\s*[;,]\s*(?=\D)|\s+und\s+/)) {
            if (!part.trim() || RE_UNKNOWN.test(low(part.trim()))) continue;
            if (/packung|inhalt|fullmenge|netto/.test(low(part))) { note('Packungsangabe „' + part.trim() + '“ nicht als Portion übernommen.'); continue; }
            const it = portionItem(part.replace(/\(([^)]*)\)/, ' = $1'), def || 'Portion');
            if (it) res.portions.push(it); else note('Portionsangabe „' + part.trim() + '“ nicht verstanden.');
          }
          res.recognized = true; return true;
        }
      }
      return false;
    }

    /* Werte der Spalte „je 100“ zusammenführen */
    const allKeys = new Set([...Object.keys(buckets.h100), ...Object.keys(buckets.open), ...Object.keys(buckets.por)]);
    if (allKeys.size) res.recognized = true;
    let useOpen = false;
    if (Object.keys(buckets.open).length) {
      if (!hasPor.any && units.size === 1) useOpen = true; // nur ein Bezug im ganzen Text, z. B. „(Angaben je 100 g)“ am Ende
      else if (!Object.keys(buckets.h100).length) note(units.size ? 'Bei einigen Werten ist unklar, ob sie je 100 oder je Portion gelten – nicht übernommen.' : 'Kein Bezug „je 100 g“ oder „je 100 ml“ gefunden. Damit keine Portionswerte als 100-g-Werte gelten, wurden keine Nährwerte übernommen. Bitte im Text z. B. „je 100 g“ ergänzen und erneut übernehmen.');
      else note('Einige Werte ohne erkennbaren Bezug wurden nicht übernommen.');
    }
    if (units.size > 1) {
      res.unit = null; note('Im Text stehen Angaben je 100 g und je 100 ml. Bitte Bezug selbst wählen und Werte prüfen.');
    } else res.unit = units.size ? [...units][0] : null;
    // Portion mit genau 100 g/ml ist dieselbe Bezugsgröße wie „je 100“
    const por100 = res.portions.find(p => p.g === 100);
    let src = buckets.h100;
    if (!Object.keys(src).length && !useOpen && Object.keys(buckets.por).length) {
      if (por100 && res.portions.length === 1) { src = buckets.por; res.unit = por100.u; }
      else note('Nur Werte je Portion gefunden. Werte je 100 g/ml bitte selbst eintragen – Portionswerte werden nicht umgerechnet.');
    }
    if (useOpen) { src = { ...buckets.open }; for (const [k, v] of Object.entries(buckets.h100)) src[k] = (src[k] || []).concat(v); }
    res.basisOk = !!res.unit && Object.keys(src).length > 0;
    if (res.unit && Object.keys(src).length) {
      const val = {};
      for (const [k, list] of Object.entries(src)) {
        const fl = list.filter(x => x.flag), real = list.filter(x => !x.flag && !x.unknown), unk = list.filter(x => x.unknown);
        const tk = k === 'sodium' ? 'salt' : k;
        fl.forEach(x => flag(tk, x.flag));
        if (k === 'kcal') {
          const kc = [...new Set(real.filter(x => x.v != null).map(x => x.v))], kj = [...new Set(real.filter(x => x.kj != null).map(x => x.kj))];
          if (kc.length > 1) { flag('kcal', 'Verschiedene kcal-Angaben (' + kc.map(fmt).join(', ') + ') – nicht übernommen.'); continue; }
          if (!kc.length && kj.length > 1) { flag('kcal', 'Verschiedene kJ-Angaben – nicht übernommen.'); continue; }
          if (kc.length) {
            val.kcal = kc[0];
            if (kj.length === 1 && Math.abs(kj[0] / 4.184 - kc[0]) > Math.max(4, kc[0] * 0.05)) flag('kcal', 'kJ- und kcal-Angabe passen nicht zusammen (' + fmt(kj[0]) + ' kJ ≈ ' + Math.round(kj[0] / 4.184) + ' kcal, angegeben ' + fmt(kc[0]) + ' kcal).');
          } else if (kj.length === 1) { val.kcal = Math.round(kj[0] / 4.184); note('kcal aus ' + fmt(kj[0]) + ' kJ umgerechnet (÷ 4,184).'); }
          else if (unk.length) val.kcal = null;
          real.forEach(x => { if (x.approx) note('kcal: als ungefährer Wert („ca.“) angegeben.'); if (x.range) flag('kcal', 'Spanne statt Einzelwert – bitte prüfen.'); });
          res.got.kcal = true; continue;
        }
        const vs = [...new Set(real.map(x => x.v))];
        if (vs.length > 1) { flag(tk, 'Verschiedene Angaben (' + vs.map(fmt).join(' / ') + ') – nicht übernommen.'); res.got[tk] = true; continue; }
        if (real.some(x => x.range)) { flag(tk, 'Spanne statt Einzelwert – nicht übernommen.'); res.got[tk] = true; continue; }
        if (vs.length) {
          if (k === 'sodium') { if (val.salt == null && !(src.salt || []).some(x => !x.flag && !x.unknown)) { val.salt = Math.round(vs[0] * 2.5 * 1000) / 1000; note('Salz aus Natrium berechnet (× 2,5).'); res.got.salt = true; } continue; }
          val[tk] = vs[0]; res.got[tk] = true;
          real.forEach(x => { if (x.lt) note(LABEL[tk] + ': „< ' + fmt(x.v) + '“ – als Höchstwert ' + fmt(x.v) + ' übernommen.'); if (x.approx) note(LABEL[tk] + ': als ungefährer Wert („ca.“) angegeben.'); });
        } else if (unk.length) { res.got[tk] = true; unk.forEach(x => x.why && note(LABEL[tk] + ': ' + x.why + ' – bleibt unbekannt.')); }
      }
      if (src !== buckets.por) for (const k of Object.keys(buckets.por)) { const tk = k === 'sodium' ? 'salt' : k; if (!res.got[tk] && !(k === 'sodium' && res.got.salt)) note(LABEL[tk] + ': nur je Portion angegeben – nicht übernommen.'); }
      KEYS.forEach((k, i) => { if (val[k] != null && !res.flags[k]) res.n[i] = val[k]; else if (val[k] != null && res.flags[k] && k === 'kcal' && /passen nicht zusammen/.test(res.flags.kcal) && !/nicht übernommen/.test(res.flags.kcal)) res.n[i] = val[k]; });
      // Plausibilität (wie beim Speichern und im Lebensmittelbestand)
      KEYS.forEach((k, i) => { const x = res.n[i]; if (x == null) return; if (k === 'kcal' ? x > 900 : x > 100) flag(k, k === 'kcal' ? 'Mehr als 900 kcal je 100 sind nicht möglich (vielleicht kJ?).' : 'Mehr als 100 g je 100 sind nicht möglich.'); });
      if (res.n[3] != null && res.n[4] != null && res.n[4] > res.n[3] + 1e-8) { flag('sugar', 'Zucker größer als Kohlenhydrate.'); flag('c', 'Kleiner als Zucker.'); }
      const sum = [1, 2, 3].reduce((a, i) => a + (res.n[i] || 0), 0) + (res.n[5] || 0);
      if (sum > 105) note('Eiweiß, Fett, Kohlenhydrate und Ballaststoffe ergeben zusammen mehr als 100 g je 100 g. Bitte prüfen.');
      const FD = root.FoodDB || (typeof require === 'function' ? (() => { try { return require('./fooddb.js'); } catch (e) { return null; } })() : null);
      if (FD && FD.energyCheck && res.n[0] != null) {
        const ec = FD.energyCheck({ n: res.n.slice() });
        if (ec.reliable && ec.level !== 'minor') { flag('kcal', (ec.level === 'major' ? 'Deutliche' : 'Merkliche') + ' Abweichung: aus den Nährstoffen ergeben sich etwa ' + ec.calc + ' kcal, angegeben sind ' + fmt(ec.declared) + ' kcal.'); }
      }
    } else if (Object.keys(src).length && !res.unit) {
      if (!res.notes.some(n => /Bezug/.test(n))) note('Bezug (je 100 g oder je 100 ml) nicht eindeutig – keine Nährwerte übernommen.');
    }
    if (!res.name && nameGuess && allKeys.size) res.name = nameGuess;
    // Portionen: doppelte entfernen
    const seen = new Set(); res.portions = res.portions.filter(p => { const k = low(p.n); if (seen.has(k)) return false; seen.add(k); return true; });
    if (res.unit) res.portions = res.portions.filter(p => { if (p.u === res.unit) return true; note('Einheit „' + p.n + ' ' + fmt(p.g) + ' ' + p.u + '“ passt nicht zum Bezug je 100 ' + res.unit + ' – nicht übernommen.'); return false; });
    res.values = KEYS.filter((k, i) => res.n[i] != null).length;
    return res;
  }

  // V71: bewusst nur das eindeutig strukturierte Format für den Sammelimport.
  // „Suppe“ und „Suppe (Schätzwert)“ sind dasselbe Lebensmittel: Der Zusatz zählt beim Vergleich nicht mit.
  const ESTIMATE = /(?:\s*[([]\s*(?:ca\.?|geschätzt(?:e werte|er wert)?|schätzwerte?|schätzung)\s*[)\]]|\s*[,–-]\s*(?:geschätzt|schätzwerte?))$/;
  const plain = x => String(x).normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('de-DE');
  const batchKey = f => { const n = plain(f.name); return JSON.stringify([n.replace(ESTIMATE,'') || n, plain(f.brand || '')]); };
  // Vorhandenes Lebensmittel zu einem Import: gleiche Kennung (auch nach Umbenennung), sonst gleicher Name; sichtbare zuerst.
  function batchFind(foods, f) {
    if (Object.hasOwn(foods,f.id)) return foods[f.id];
    const key=batchKey(f), all=Object.values(foods).filter(x=>x && typeof x.name==='string' && batchKey(x)===key);
    return all.find(x=>!x.hidden) || all[0] || null;
  }
  const batchId = key => 'f-batch-' + Array.from(new TextEncoder().encode(key), b=>b.toString(16).padStart(2,'0')).join('');
  function parseBatch(text, foods = {}) {
    const out = { rows: [], errors: [], additions: [], skipped: 0 };
    if (typeof text !== 'string' || text.length > 1000000) { out.errors.push('Textdatei zu groß (maximal 1 Million Zeichen).'); return out; }
    // Beim Kopieren und Übertragen entstehen geschützte Leerzeichen, unsichtbare Zeichen und zerlegte Umlaute.
    text = text.replace(/[\u200B\uFEFF]/g,'').replace(/[\u00A0\u202F]/g,' ').normalize('NFC');
    if (text.includes('\uFFFD')) { out.errors.push('Umlaute oder Sonderzeichen sind nicht lesbar. Bitte die Datei als Text im Format UTF-8 speichern.'); return out; }
    const blocks = text.split(/^\s*GutEssen-Import 1[ \t]*$/mi);
    if (blocks.length < 2) { out.errors.push('Jeder Block benötigt die Kopfzeile „GutEssen-Import 1“.'); return out; }
    if (/^\s*(?:Name|Marke|Bezug|Energie|Fett|Kohlenhydrate|Eiweiß|Salz|Wasser|Portion|Ballaststoffe|davon Zucker):/mi.test(blocks[0])) { out.errors.push('Ein Lebensmittel vor der ersten Kopfzeile – fehlende Kopfzeile ergänzen.'); return out; }
    if (blocks.length > 251) { out.errors.push('Maximal 250 Lebensmittel auf einmal.'); return out; }
    const existing = new Map();
    for (const f of Object.values(foods)) if (f && typeof f.name==='string') { const k=batchKey(f); if (!existing.has(k) || existing.get(k).hidden) existing.set(k,f); }
    const seen = new Map(), labels = { energie:'kcal', eiweiß:'p', fett:'f', kohlenhydrate:'c', 'davon zucker':'sugar', ballaststoffe:'fiber', salz:'salt', wasser:'water' };
    const number = '(?:\\d+(?:[.,]\\d+)?|[.,]\\d+)';
    const valueRE = new RegExp('^(?:ca\\.\\s*)?'+number+'\\s*(kcal|g|mg)$','i');
    const thousands = /(?:^|\s)[1-9]\d{0,2}\.\d{3}\s*(?:kcal|g|ml)$/i; // „1.200 g“: 1200 oder 1,2?
    const portionRE = new RegExp('^(.+?)\\s*=\\s*('+number+')\\s*(g|ml)$','i');
    for (let i=1;i<blocks.length;i++) {
      const row = { index:i, name:'Block '+i, errors:[], notes:[], status:'error' };
      out.rows.push(row);
      const fields = new Map(), portions = new Set(), body = [];
      let approx=false;
      for (const raw of blocks[i].split(/\r?\n/)) {
        const line=raw.trim();
        if (!line || /^-{3,}$/.test(line) || /^\d{1,3}\s+·\s+.+$/.test(line)) continue;
        const m=line.match(/^([^:]+):\s*(.*)$/);
        if (!m) { row.errors.push('Unbekannte Zeile: '+line.slice(0,100)); continue; }
        const label=m[1].trim().toLocaleLowerCase('de-DE'), value=m[2].trim();
        if (label==='portion') {
          const p=value.match(portionRE);
          if (thousands.test(value)) row.errors.push('Zahl nicht eindeutig (Tausenderpunkt?), bitte ohne Punkt schreiben: '+value);
          if (!p || !(Number(p[2].replace(',','.'))>0) || !Number.isFinite(Number(p[2].replace(',','.')))) row.errors.push('Ungültige Portionsangabe: '+value);
          else {
            const key=p[1].normalize('NFKC').trim().toLocaleLowerCase('de-DE');
            if (portions.has(key)) row.errors.push('Portionsname mehrfach angegeben: '+p[1]);
            portions.add(key);
          }
        } else {
          if (!['name','marke','bezug'].includes(label) && !Object.hasOwn(labels,label)) { row.errors.push('Unbekanntes Feld: '+label); continue; }
          if (fields.has(label)) row.errors.push('Feld mehrfach angegeben: '+label);
          fields.set(label,value);
          if (Object.hasOwn(labels,label)) {
            const v=value.match(valueRE);
            if (!/^unbekannt$/i.test(value) && (!v || (label==='energie' ? v[1].toLowerCase()!=='kcal' : !['g', ...(label==='salz'?['mg']:[])].includes(v[1].toLowerCase())))) row.errors.push('Ungültige Angabe: '+line);
            if (label==='energie' && thousands.test(value)) row.errors.push('Zahl nicht eindeutig (Tausenderpunkt?), bitte ohne Punkt schreiben: '+value);
            if (/^ca\./i.test(value)) approx=true;
          }
        }
        body.push(line);
      }
      const r=parse(body.join('\n'));
      row.name=r.name || row.name;
      if (!r.nameSure || !r.name || r.name.length>250 || (r.brand||'').length>250) row.errors.push('Eindeutiger Name erforderlich (Name/Marke höchstens 250 Zeichen).');
      if (!/^100\s*(g|ml)$/i.test(fields.get('bezug')||'') || !r.basisOk) row.errors.push('Bezug 100 g oder 100 ml erforderlich.');
      if (!fields.has('energie') || !Number.isFinite(r.n[0])) row.errors.push('Explizite Energieangabe in kcal erforderlich.');
      for (const label of Object.keys(labels)) if (fields.has(label) && !r.got[labels[label]]) row.errors.push('Wert nicht eindeutig erkannt: '+label);
      for (const msg of Object.values(r.flags)) row.errors.push(msg);
      for (const msg of r.notes) {
        if (/als ungefährer Wert|bleibt unbekannt/.test(msg)) row.notes.push(msg);
        else row.errors.push(msg);
      }
      if (r.portions.length!==portions.size) row.errors.push('Nicht alle Portionen erkannt.');
      if (r.n.some((v,i)=>v!==null&&(!Number.isFinite(v)||v<0||v>(i===0?900:100)))) row.errors.push('Nährwerte außerhalb des zulässigen Bereichs.');
      if (row.errors.length) continue;
      let name=r.name;
      if (approx && !/schätz|geschätzt|ungefähr|ca\./i.test(name)) name+=' (Schätzwert)';
      const f={name,brand:r.brand||'',ean:'',unit:r.unit,n:r.n.slice(),portions:r.portions.map(p=>({n:p.n,g:p.g})),src:'eigen',corrected:true};
      const key=batchKey(f); f.id=batchId(key); row.name=name; row.food=f;
      const prior=seen.get(key);
      const facts=x=>JSON.stringify([x.unit,x.n,x.portions]), same=(a,b)=>plain(a.name)===plain(b.name);
      if (prior && facts(prior)!==facts(f)) { row.errors.push('Doppelter Name mit abweichenden Angaben – bitte korrigieren.'); continue; }
      // Gleiche Kennung = früher importiert und seitdem umbenannt: ebenfalls vorhanden, nie erneut anlegen.
      const old=existing.get(key) || (Object.hasOwn(foods,f.id) ? foods[f.id] : null);
      row.status=prior || old ? 'skip' : 'new';
      if (old) row.info=[!same(old,f)?'als „'+old.name+'“':'',old.hidden?'ausgeblendet':''].filter(Boolean).join(', ');
      else if (prior && !same(prior,f)) {
        row.info='gleiches Lebensmittel mit und ohne Schätzkennzeichnung, Kennzeichnung bleibt';
        if (approx || ESTIMATE.test(plain(f.name))) { prior.name=f.name; out.rows.find(r=>r.food===prior).name=f.name; }
      }
      if (!prior) seen.set(key,f);
      if (row.status==='new') out.additions.push(f); else out.skipped++;
    }
    out.errors.push(...out.rows.filter(r=>r.errors.length).map(r=>'Block '+r.index+' („'+r.name+'“): '+r.errors.join(' ')));
    return out;
  }

  const api = { parse, parseBatch, batchKey, batchFind, KEYS, LABEL };
  if (typeof module !== 'undefined') module.exports = api; else root.TextImport = api;
})(typeof self !== 'undefined' ? self : this);
