# Übergabe an ChatGPT · Lebensmittelbestand für GutEssen

18.12.2026 · Claude · Zweig `claude/project-thread-mdfjle` · Entwurf, keine Freigabe, keine Veröffentlichung

**Kurzfassung.** Die App ist für einen großen Lebensmittelbestand in Dropbox vorbereitet, ohne dass sich an der laufenden App etwas ändert. Empfohlen werden unveränderliche, gzip-komprimierte JSON-Teildateien je Ausgabe: eine Suche lädt 1 bis 6 kleine Dateien, ein Barcode genau eine. Lesemodul, Referenz-Aufbau und Tests sind fertig. GutEssen Data liefert dafür eine JSONL-Datei im Austauschformat. Die vollständige Beschreibung steht in [FOODDB_SCHNITTSTELLE.md](FOODDB_SCHNITTSTELLE.md). Jörg hat dem Architekturkonzept am 18.12. grundsätzlich zugestimmt. Das Datenformat bleibt bis zur Abstimmung mit GutEssen Data ein Entwurf.

## Korrektur 18.12.2026: unbekannte Bezugsbasis

Bei der unabhängigen Prüfung durch DOT und ChatGPT fiel auf, dass `fooddb.js` in Commit d3cbc7e (Zeilen 19 und 82) eine unbekannte Bezugsbasis zu Gramm machte. Korrigiert:
- `unit` ist `"g"`, `"ml"` oder `null` (unbekannt). `null` bleibt in Datensatz, Trefferzeile und Barcode-Ergebnis erhalten, ohne Umwandlung.
- Betroffene Lebensmittel bleiben per Text und Barcode auffindbar.
- `needsReview()` ist dann wahr und `usable()` falsch. Damit ist keine automatische Übernahme möglich.
- Eine manuelle Übernahme geht nur über `confirm()`. Dafür braucht es eine ausdrücklich geklärte Bezugsbasis (g oder ml), 8 ausdrücklich eingegebene oder bestätigte Werte mit kcal und `confirmed: true`. Die Quellwerte werden nie selbsttätig kopiert.
- Das Aufbauprogramm verlangt den Schlüssel `unit`. Es lehnt andere Angaben ab und erzwingt `unit = null` genau bei `basis_unclear`.
- Tests, Beispieldaten und Schnittstellenbeschreibung sind angepasst. Die bestehenden Programmdateien und die produktive App bleiben unverändert.

## 0. Entscheidungen Jörg (18.12.2026)

- Der möglichst vollständige lizenzrechtlich bereitstellbare Bestand soll per Text- und Barcodesuche auffindbar sein.
- Geklärte Bezugsbasis, Prüfung offen: verwendbar, mit eindeutigem Status (`unchecked`).
- Ungeklärte Bezugsbasis (`basis_unclear`) oder widersprüchliche Werte (`conflict`): auffindbar, aber die betroffenen Werte werden nicht automatisch übernommen. Sie stehen nur in `nRaw` und landen erst nach Bestätigung im Tagebuch.
- Fehlende Werte sind nie 0 (`null`).
- Qualitätskennzeichnung dezent: kleiner grauer Hinweis in der Trefferzeile („ungeprüft“, „Werte prüfen“), sonst gleiche Bedienung.
- Die produktive App bleibt bis zur ausdrücklichen Freigabe unverändert.

## 1. Verbindlicher Ausgangsstand

| Stand | Commit | Bedeutung |
|---|---|---|
| Produktiv freigegeben (main) | `22312f42c7e4744d3937c5d8016028bdda3ee5fd` | GutEssen V57.3, weiterhin gültig |
| V58 geprüfter Programmcode | `02736a90903c7b5df3138c01902217a01ba1ca1f` | 278/278 WebKit, 292/292 Chromium, Geräteabnahme offen |
| V58 Dokumentationsstand (Basis dieser Arbeit) | `936b4eeaef58c0264c917abf8556165ead2b1f5e` | Abschlussbericht vom 18.12., Zweig `entwicklung-v58` |

V58 ist **nicht** freigegeben. Die Vorbereitung baut trotzdem auf V58 auf, weil V58 die Schnittstelle `productRecord`, die Kennzeichnung fehlender Werte (`null`) und die GTIN-Prüfung enthält, die der neue Bestand nutzt, und weil V58 der nächste produktive Stand werden soll. Es wurde **keine bestehende Programmdatei geändert**. Die neuen Dateien lassen sich unverändert auch auf V57.3 übertragen.

## 2. Empfohlene Datenschnittstelle

- **Format:** JSON, je Datei gzip-komprimiert (`.json.gz`). Entpacken im Browser mit `DecompressionStream` (Safari ab iOS 16.4, Chromium geprüft).
- **Ablage:** `/Apps/Wohnmobil-Checkliste/gutessen-daten/` (App-Ordner der bestehenden Dropbox-App, neben `naehrwerte.json`). Kein neuer Dienst, keine zusätzlichen Kosten.
- **Aufteilung:** Datensatzblöcke zu 256 nach Rang, 1.000 Barcode-Fächer nach GTIN-Stellen 11–13, Suchwort-Teilindizes nach Wortanfang (≥ 3 Zeichen, große Anfänge weiter unterteilt) mit Kurzzeilen für die Trefferliste.
- **Zugriff:** `current.json` → `manifest.json` → nur benötigte Teildateien. Alles außer `current.json` ist unveränderlich und wird dauerhaft im Browser gespeichert.
- **Versionen:** Ausgabe `JJJJ-MM-TT.n` in eigenem Ordner, `formatVersion` für unverträgliche Änderungen, Zeigerwechsel zuletzt.
- **Inkrementell (später iOS):** `full.jsonl.gz` als Erstübertragung, `changes.jsonl.gz` mit `upsert`/`withdraw` je Woche, Prüfsummen in `checksums.json.gz`.
- **Größe und Tempo** (synthetisch, 431.027 Datensätze): ≈ 4.200 Dateien, ≈ 63 MB (real geschätzt 90–130 MB). Barcode 1 Abruf ≈ 17 KB. Suche 1–6 Abrufe, 18–104 KB, unter 10 ms Rechenzeit. Dropbox-Antwortzeit nicht gemessen, erwartet 0,3–1 s je neuer Suche.

## 3. Erforderliche Datenfelder (Austauschformat, eine JSON-Zeile je Datensatz)

```json
{"id":"off:4006040001515","src":"off","srcId":"4006040001515","gtin":"04006040001515","gtinAlt":[],
 "name":"Mandelmus","brand":"Rapunzel","maker":"Rapunzel Naturkost","unit":"g",
 "n":[649,24,55,6,4.3,12,0.02,null],"portions":[["Portion",15]],
 "q":{"s":"ok","f":[]},"asOf":"2026-12-17","lic":"ODbL-1.0","dup":"","pop":50,"kw":[],"nRaw":null}
{"id":"off:4000000000068","src":"off","srcId":"4000000000068","gtin":"04000000000068","name":"Pesto Genovese","brand":"Testhof","unit":null,"refRaw":"je Portion (unklar)",
 "n":[null,null,null,null,null,null,null,null],"nRaw":[120,1.5,12,2,1,null,0.9,null],
 "q":{"s":"basis_unclear","f":["basis_unclear"]},"lic":"ODbL-1.0"}
```

Status `q.s`: `ok`, `unchecked`, `conflict`, `basis_unclear`, `withdrawn`. Vollständige synthetische Beispieldatei mit allen Fällen: `tests/data/fooddb-beispiel.jsonl`. Die daraus gebaute Beispielausgabe (Dateistruktur zum Ansehen) liegt im ZIP unter `beispielausgabe/gutessen-daten/`.

Pflicht: `id, src, srcId, name, unit` (`g`, `ml` oder `null`), `n, q, lic`, bei Produkten `gtin`, bei `conflict`/`basis_unclear` `nRaw`. Einzelheiten und Prüfregeln: FOODDB_SCHNITTSTELLE.md, Abschnitt 3.

## 4. Durchgeführte Vorbereitungen

- Aktuellen Stand ermittelt (Abschnitt 1). Bestehende Suche untersucht: eigene Lebensmittel, BLS lokal aus `bls.json` (575 KB, 7.140 + 1 Einträge), Open Food Facts live über das Internet (Suche höchstens ≈ 10/min, Barcode einzeln).
- Lesemodul `fooddb.js`: Textsuche mit mehreren Wörtern und Wortteilen, Marke und Hersteller, Barcode, Vorrang eigene → BLS → Katalog, Zusammenfassen gleicher Produkte (ID, GTIN, `dup`), dezenter Qualitätshinweis, Sperre der automatischen Übernahme bei unklarer Bezugsbasis oder Widerspruch (`needsReview`), `null` für fehlende Werte, Dropbox-Leser, Browser-Zwischenspeicher, Formatprüfung.
- Referenz-Aufbau `tools/fooddb-build.cjs`: baut aus der JSONL-Datei eine vollständige Ausgabe einschließlich Änderungsliste und Prüfsummen. Bricht bei ungültigen Daten ab und überschreibt keine bestehende Ausgabe.
- Messprogramm `tools/fooddb-bench.cjs` für Größe und Tempo.
- **Nicht** eingebunden: keine Änderung an Oberfläche, Suche, Scanner, `index.html`, `app.js`, Nutzerdaten oder Dropbox.

## 5. Geänderte Programmdateien

Nur neue Dateien, keine bestehende Datei geändert:

| Datei | Zweck |
|---|---|
| `fooddb.js` | Lesemodul für die App (noch nicht geladen) |
| `tools/fooddb-build.cjs` | Referenz-Aufbau der Ausgabe aus JSONL |
| `tools/fooddb-bench.cjs` | Messung mit synthetischem Bestand |
| `tests/17-fooddb.test.cjs` | Schnittstellentest, läuft in `tests/run.cjs` mit |
| `tests/data/fooddb-vectors.json` | Prüfwerte für Normalisierung und GTIN |
| `tests/data/fooddb-beispiel.jsonl` | Synthetische Beispieldaten im Austauschformat, alle Qualitätsstufen |
| `FOODDB_SCHNITTSTELLE.md`, `UEBERGABE_LEBENSMITTELBESTAND.md` | Beschreibung und dieser Bericht |

## 6. Testergebnisse

- `BROWSER=chromium node tests/run.cjs`: **alle Testgruppen bestanden**, einschließlich des neuen Schnittstellentests (Barcode, Mehrwortsuche, Wortteile, Marke/Hersteller, Dubletten, zurückgezogene Datensätze, fehlende Werte, ungeklärte Bezugsbasis und Widerspruch auffindbar ohne Übernahme, unbekannte Bezugsbasis bleibt null (Datensatz, Trefferzeile, Barcode), keine Umwandlung von kg oder fehlender Angabe, Übernahme nur über confirm() mit geklärter Basis und Bestätigung, Ablehnung ungültiger unit-Angaben im Aufbau, Beispieldaten, Zwischenspeicher, Folgeausgabe mit Änderungsliste, Prüfsumme, Dropbox-Leser, App unverändert). Smoke-Test 37/37.
- Lesemodul im echten Chromium mit gzip-Entpacken und simuliertem Dropbox-Download geprüft.
- WebKit-Lauf hier nicht möglich (WebKit in dieser Umgebung nicht installiert). Vor der Integration in WebKit und auf dem iPhone wiederholen.
- Nur synthetische Daten. Keine echten Tagebücher, kein Zugriff auf Dropbox.

## 7. Offene Entscheidungen

1. **Welche OFF-Datensätze?** Entschieden, siehe Abschnitt 0. Offen bleibt nur, was „lizenzrechtlich bereitstellbar“ im Einzelfall heißt (Punkt 7).
2. **Basis der Integration:** V58 nach deren Abnahme (empfohlen) oder V57.3.
3. **Aufbauprogramm:** Node-Referenz `tools/fooddb-build.cjs` auf dem Mac ausführen (empfohlen, Node nötig) oder in Python im Data Collector nachbauen; dann müssen `tests/data/fooddb-vectors.json` und das Ergebnis des Tests übereinstimmen.
4. **Open Food Facts online:** als Rückfall behalten, wenn ein Barcode nicht im Bestand ist (empfohlen).
5. **BLS im Bestand:** mitliefern (für iOS offline), die Web-App nutzt weiter ihre lokale `bls.json` und blendet gleiche IDs aus.
6. **Eigene 82 Lebensmittel aus GutEssen Data:** Lizenz `privat`, nur in Dropbox, nie im öffentlichen Repo. Verhältnis zu den „Unsere Lebensmittel“ in `naehrwerte.json` klären (doppelt anzeigen vermeiden über `gtin`/`dup`).
7. **Lizenz:** OFF unter ODbL verlangt Namensnennung und Weitergabe abgeleiteter Datenbanken unter ODbL. Für den privaten Haushaltsgebrauch unkritisch, bei Weitergabe prüfen.

## 8. Anforderungen an den Datenexport aus GutEssen Data

1. Eine UTF-8-JSONL-Datei im Austauschformat (Abschnitt 3), ein Datensatz je Zeile, ein Datensatz je Produkt. Mehrere GTIN desselben Produkts in `gtinAlt`.
2. `id` bleibt über alle Ausgaben gleich. `srcId` bei OFF = OFF-Code unverändert (bestehende Tagebucheinträge heißen `off-<Code>`).
3. `n` immer 8 Werte je 100 g bzw. 100 ml, nur automatisch übernehmbare Werte. Unbekannt = `null`, **nie 0 als Ersatz**. Zucker ≤ Kohlenhydrate. kcal nur aus kJ umgerechnet, wenn kcal fehlt (`q.f` enthält dann `kcal_from_kj`).
4. Möglichst vollständiger, lizenzrechtlich bereitstellbarer Bestand, also auch Datensätze mit ungeklärter Bezugsbasis oder Widersprüchen. Keine Werte je Portion in `n`.
5. `q.s` je Datensatz: `ok` nur für bestätigte, `unchecked` bei geklärter Bezugsbasis und offener Prüfung, `conflict` mit strittigen Werten als `null` in `n`, `basis_unclear` mit `unit = null` und `n` ganz `null`. Bei `conflict`/`basis_unclear` die Quellwerte in `nRaw`. Zurückgezogene als `withdrawn` (nicht suchbar, nur in der Änderungsliste).
6. `pop` (z. B. OFF-Scans) für die Reihenfolge, `dup` für gleiche Produkte unter mehreren Datensätzen, `kw` für Alltagsnamen.
7. Normalisierung und GTIN genau nach `tests/data/fooddb-vectors.json`.
8. Ausgabe mit `node tools/fooddb-build.cjs bestand.jsonl <Dropbox>/Apps/Wohnmobil-Checkliste/gutessen-daten <R> [vorherige]` bauen. Erst eine Testausgabe in einem getrennten Ordner (z. B. `gutessen-daten-test/`), keine Änderung an `naehrwerte.json` oder anderen Nutzerdateien.
9. Für die erste Abstimmung genügt eine Stichprobe von 1.000–5.000 Datensätzen einschließlich Sonderfällen (fehlende Werte, ml, mehrere GTIN, zurückgezogen, eigene).

## 9. Nächste Schritte nach Abstimmung und Freigabe

Integration in die Oberfläche: in der Suche statt der Online-Suche bei OFF der Abschnitt „Markenprodukte“ aus dem Bestand (Online-OFF als Rückfall), im Scanner zuerst der Bestand, dann OFF. Bedienung bleibt gleich, nur ein Qualitätshinweis je Treffer. Danach WebKit- und iPhone-Test mit der Testausgabe.
