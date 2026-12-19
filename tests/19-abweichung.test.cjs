'use strict';
/* V59: Bewertung widersprüchlicher Nährwertangaben (Energievergleich, Toleranzen, bewusste Übernahme). Nur synthetische Werte. */
const assert = require('node:assert/strict');
const DB = require('../fooddb.js');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); checks++; };
const food = (raw, { unit = 'g', s = 'conflict', f = [], n } = {}) => ({ id: 'off-1', name: 'Test', unit, src: 'off',
  n: n || raw.map((v, i) => (i === 0 ? null : v)), catalog: { id: 'off:1', raw, q: { s, f } } });

// Rechnung nach LMIV: Eiweiß 4, KH 4, Fett 9, Ballaststoffe 2
eq(DB.KCAL_PER_G, { p: 4, f: 9, c: 4, fib: 2 }, 'Faktoren');
let e = DB.energyCheck(food([86, 6.1, 0.6, 11, 0, 6.2, 0.67, null]));
eq([e.reliable, e.calc, e.level], [true, 86, 'minor'], 'passende Angabe: gering');
// Rundung: Werte ab 10 g auf 1 g gerundet → bis ±0,5 g je Nährstoff gelten als Rundung
e = DB.energyCheck(food([100, 10, 2, 10, 1, 1, 0, null]));
ok(e.tol >= 4 && e.level === 'minor', 'Rundung wird abgezogen');
// Gering: absolut höchstens 20 kcal ODER relativ höchstens 10 %
eq(DB.energyCheck(food([560, 10, 30, 50, 10, 5, 0, null])).level, 'minor', '40 kcal bei 560 kcal (7 %) gering');
eq(DB.energyCheck(food([70, 2, 1, 8, 2, 2, 0, null])).level, 'minor', '17 kcal (24 %) bei kleinen Werten gering');
// Merklich: dazwischen
eq(DB.energyCheck(food([227, 0.8, 0, 67, 57, null, 0, null])).level, 'notable', 'Konzentrat 227 statt 271: merklich');
// Deutlich: > 50 kcal und > 25 % oder > 30 kcal und > 40 %
eq(DB.energyCheck(food([180, 5, 30, 8, 6, 2, 2.1, null])).level, 'major', 'Pesto 180 statt 326: deutlich');
eq(DB.energyCheck(food([44, 1.4, 2, 16.8, 14.8, null, 0.75, null], { unit: 'ml' })).level, 'major', 'Suppe 44 statt 91: deutlich');
// kJ statt kcal
e = DB.energyCheck(food([1251, 5.1, 10.5, 70.6, 17.2, 6.2, 0.2, null]));
ok(e.level === 'major' && e.notes.some(t => t.includes('299 kcal')), 'kJ im kcal-Feld erkannt');
// Fehlende Ballaststoffe: höhere Angabe teilweise erklärbar, Hinweis
e = DB.energyCheck(food([300, 5, 10, 45, 10, null, 0.5, null]));
ok(e.notes.some(t => t.includes('Ballaststoffe fehlen')) && e.adj < 300 - 290, 'fehlende Ballaststoffe berücksichtigt');
// Nicht zuverlässig berechenbar → keine Energie-Abweichung unterstellt
eq(DB.energyCheck(food([200, null, 10, 20, 5, 1, 0, null])).reliable, false, 'Eiweiß fehlt: nicht berechenbar');
eq(DB.energyCheck(food([null, 1, 1, 1, 1, 1, 0, null])).reliable, false, 'kcal fehlt: nicht berechenbar');
eq(DB.energyCheck(food([0, 0, 0, 0, 0, 0, 0.002, 100.6])).level, 'minor', 'Wasser über 100 ist kein Energieproblem');
// Verständliche Gründe
eq(DB.reasons(food([86, 6.1, 0.6, 11, 0, 6.2, 0.67, null], { f: ['energy_units_disagree'] })), ['kJ- und kcal-Angabe der Quelle passen nicht zusammen.'], 'Grund kJ/kcal');
ok(DB.reasons(food([0], { f: ['range:water', 'macro_over_100'] })).every(t => t.length > 10), 'Gründe für Bereich und Summe');

// Bewusste Übernahme: Quellwerte unverändert, fehlende bleiben null, keine Etikettprüfung
const bohnen = food([86, 6.1, 0.6, 11, 0, 6.2, 0.67, null], { f: ['energy_units_disagree'] });
const a = DB.accept(bohnen, { by: 'alpha' });
eq([a.n, a.unit, !!a.catalog.accepted, !!a.catalog.confirmed, DB.usable(a)], [[86, 6.1, 0.6, 11, 0, 6.2, 0.67, null], 'g', true, false, true], 'unverändert übernommen');
eq(bohnen.n[0], null, 'Bestand bleibt unverändert');
assert.throws(() => DB.accept(food([200, 1, 1, 1, 1, 1, 0, null], { unit: null, s: 'basis_unclear' })), /Bezugsbasis/); checks++;
eq(DB.accept(food([200, 1, 1, 1, 1, 1, 0, null], { unit: null, s: 'basis_unclear' }), { unit: 'ml' }).unit, 'ml', 'mit gewählter Basis');
assert.throws(() => DB.accept(food([0, 0, 0, 0, 0, 0, 0.002, 100.6])), /unmöglich/); checks++;
assert.throws(() => DB.accept(food([100, 1, 1, 5, 9, 1, 0, null])), /Zucker/); checks++;
assert.throws(() => DB.accept(food([null, 1, 1, 5, 1, 1, 0, null])), /Energiewert/); checks++;
// Kennung ändert sich nur mit den Angaben
eq(DB.fingerprint(bohnen), DB.fingerprint(food([86, 6.1, 0.6, 11, 0, 6.2, 0.67, null])), 'gleiche Angaben, gleiche Kennung');
ok(DB.fingerprint(bohnen) !== DB.fingerprint(food([95, 6.1, 0.6, 11, 0, 6.2, 0.67, null])), 'geänderte Angabe, neue Kennung');
ok(DB.fingerprint(bohnen) !== DB.fingerprint(food([86, 6.1, 0.6, 11, 0, 6.2, 0.67, null], { unit: 'ml' })), 'geänderte Basis, neue Kennung');

console.log(`Abweichungen ${checks} bestanden`);
