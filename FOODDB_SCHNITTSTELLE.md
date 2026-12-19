# GutEssen · Schnittstelle Lebensmittelbestand `gutessen-fooddb` v1 (Entwurf)

Stand 18.12.2026 (nach Prüfbericht 7B) · Entwurf zur Abstimmung zwischen GutEssen (Claude) und GutEssen Data (ChatGPT). **Noch nicht endgültig festgelegt.** Bis zur Abstimmung kann sich jedes Feld ändern. `formatVersion` wird bei jeder unverträglichen Änderung erhöht.

## 1. Grundidee

Die Web-App lädt nie den ganzen Bestand. GutEssen Data legt je Ausgabe einen Ordner mit vielen kleinen, gzip-komprimierten JSON-Dateien in Dropbox ab. Eine Suche liest nur die 1 bis 6 Teildateien, die sie braucht. Alle Dateien einer Ausgabe ändern sich nie und werden im Browser dauerhaft zwischengespeichert. Nur `current.json` zeigt auf die gültige Ausgabe.

Warum so: Dropbox hat keinen Suchdienst für Dateiinhalte. Die App spricht Dropbox nur über `files/download` an (wie heute bei `naehrwerte.json`). Teil-Downloads per HTTP-Range über CORS sind nicht nachgewiesen, deshalb verlässt sich der Entwurf nicht darauf. Ein Server oder kostenpflichtiger Dienst ist nicht nötig.

## 2. Ablage in Dropbox

Im App-Ordner der bestehenden Dropbox-App (dort, wo `naehrwerte.json` liegt):

```
/gutessen-daten/current.json                          Zeiger, wird als LETZTES geschrieben
/gutessen-daten/releases/<R>/manifest.json            Beschreibung der Ausgabe
/gutessen-daten/releases/<R>/rec/<b>.json.gz          Datensätze, Block b = Rang b*256 … b*256+255
/gutessen-daten/releases/<R>/gtin/<kkk>.json.gz       Barcode-Fach, kkk = Stellen 11–13 der GTIN-14
/gutessen-daten/releases/<R>/terms/<präfix>.json.gz   Suchwort-Teilindex (Wortanfang, mind. 3 Zeichen)
/gutessen-daten/releases/<R>/full.jsonl.gz            Vollbestand im Austauschformat (für spätere iOS-Offline-Datenbank)
/gutessen-daten/releases/<R>/changes.jsonl.gz         Änderungen gegenüber der Vorgängerausgabe (upsert/withdraw)
/gutessen-daten/releases/<R>/checksums.json.gz        Größe und SHA-256 jeder Datei
```

`<R>` = Ausgabekennung `JJJJ-MM-TT.n`, z. B. `2026-12-18.1`. Eine vorhandene Ausgabe wird nie überschrieben. Die letzten zwei Ausgaben bleiben liegen, ältere frühestens nach 14 Tagen löschen.

`current.json`:
```json
{"format":"gutessen-fooddb","formatVersion":1,"release":"2026-12-18.1","manifestSha256":"…"}
```

## 3. Austauschformat (Eingang des Aufbaus)

GutEssen Data liefert eine UTF-8-Datei mit einem JSON-Objekt je Zeile (`.jsonl`). Daraus baut `tools/fooddb-build.cjs` die Ausgabe. Dasselbe Format steht in `full.jsonl.gz` und in `changes.jsonl.gz`.

| Feld | Pflicht | Inhalt |
|---|---|---|
| `id` | ja | Stabile Kennung über alle Ausgaben: `bls:<Code>`, `off:<OFF-Code>`, `own:<Kennung>` |
| `src` | ja | `bls`, `off` oder `own` |
| `srcId` | ja | BLS-Code bzw. **OFF-Code genau wie bei OFF** (ohne Auffüllen). Die App bildet daraus `bls-…`/`off-…`, verträglich mit bestehenden Tagebucheinträgen |
| `gtin` | bei Produkten | Geprüfte GTIN-14 (mit führenden Nullen, gültige Prüfziffer), sonst `null` |
| `gtinAlt` | nein | Weitere GTIN-14 desselben Produkts |
| `name` | ja | Deutscher Produktname, sonst Originalname |
| `brand`, `maker` | nein | Marke, Hersteller |
| `unit` | ja (Schlüssel muss vorhanden sein) | Bezugsbasis `"g"` (je 100 g), `"ml"` (je 100 ml) oder **`null` = unbekannt**. `null` nur mit Status `basis_unclear` (oder `withdrawn`), und `basis_unclear` verlangt `null`. Andere Angaben (`kg`, `Portion` …) sind ungültig. Die App deutet `null` nie in g oder ml um |
| `refRaw` | nein | Bezugsangabe der Quelle als Text, nur zur Ansicht (z. B. `"je Portion (unklar)"`) |
| `n` | ja | Genau 8 Werte je 100 g/ml in fester Reihenfolge: kcal, Eiweiß, Fett, Kohlenhydrate, Zucker, Ballaststoffe, Salz, Wasser. **Nur Werte, die die App automatisch übernehmen darf.** Unbekannt oder nicht übernehmbar = `null`, nie 0 als Ersatz. kcal 0–1000, sonst 0–100 g |
| `nRaw` | bei `basis_unclear`/`conflict` | Die 8 Quellwerte unverändert, nur zur Ansicht und als Vorschlag beim Prüfen, nie automatisch übernommen. Sonst `null` |
| `portions` | nein | `[["Portion",30],["ganze Packung",250]]` in Gramm bzw. ml |
| `q` | ja | Qualität: `{"s":<Status>,"f":[<Gründe>]}`, Status siehe unten. Gründe z. B. `kcal_from_kj`, `kcal_mismatch`, `sugar_gt_carbs`, `basis_unclear` |
| `asOf` | nein | Datenstand der Quelle (ISO-Datum) |
| `lic` | ja | `CC-BY-4.0`, `ODbL-1.0` oder `privat` |
| `dup` | nein | Gruppenkennung für dasselbe Produkt unter mehreren Datensätzen. Die App zeigt je Gruppe nur einen Treffer |
| `pop` | nein | Beliebtheit (z. B. OFF-Scans) für die Reihenfolge |
| `kw` | nein | Zusätzliche Suchwörter, z. B. Wortteile oder Alltagsnamen (`nudeln` bei Teigwaren) |

**Qualitätsstatus `q.s`** (Entscheidung Jörg, 18.12.):

| Status | Bedeutung | In der Suche | Werte in `n` | Hinweis in der App |
|---|---|---|---|---|
| `ok` | vom Data Collector bestätigt | ja | alle bekannten | keiner (nur „2 fehlen“, wenn Werte fehlen) |
| `unchecked` | Bezugsbasis geklärt, Prüfung offen | ja | alle bekannten, verwendbar | dezent „ungeprüft“ |
| `conflict` | Werte widersprechen sich | ja | nur die unstrittigen; strittige `null` | dezent „Werte prüfen“, keine automatische Übernahme |
| `basis_unclear` | Bezugsbasis ungeklärt, `unit = null` | ja | **alle `null`** | dezent „Werte prüfen“, keine automatische Übernahme |
| `withdrawn` | zurückgezogen | nein | – | – (nur in der Änderungsliste) |

Ziel: der möglichst vollständige lizenzrechtlich bereitstellbare Bestand ist per Text und Barcode auffindbar. Fehlende Werte sind nie 0.

Prüfregeln im Aufbau (Stand 18.12., abgeglichen mit dem Exportprüfer von GutEssen Data): Ausgabekennung `JJJJ-MM-TT.n`, eindeutige `id` der Form `<src>:<srcId>`, `src` nur `bls`/`off`/`own` mit passender Lizenz (`CC-BY-4.0`/`ODbL-1.0`/`privat`), `q.f` als Liste kurzer Kennungen, `gtinAlt` nur gültige andere GTIN-14 und nur mit `gtin`, `nRaw` Pflicht bei `basis_unclear` und `conflict`, Pflichtfelder, 8 Werte, Wertebereiche, Zucker ≤ Kohlenhydrate (wie per100 in nutrition.js), gültige GTIN-14, `unit` vorhanden und `g`, `ml` oder `null`, `unit = null` genau bei `basis_unclear`, gültiger Status, bei `basis_unclear` `n` ganz `null`, `nRaw` mit 8 Werten. Fehler brechen den Aufbau ab.

Beispieldaten (synthetisch, alle Fälle): `tests/data/fooddb-beispiel.jsonl`.

## 4. Normalisierung der Suchwörter

Muss im Export exakt gleich sein. Prüfwerte: `tests/data/fooddb-vectors.json`.

1. Kleinschreibung, Unicode-NFD, Zeichen U+0300–U+036F entfernen, `ß` → `ss` (wie `norm()` in nutrition.js)
2. `ø→o`, `æ→ae`, `œ→oe`, `ł→l`, `đ→d`, `ı→i`
3. An jedem Zeichen außer `a–z` und `0–9` trennen, leere Teile verwerfen

GTIN: 8, 12, 13 oder 14 Ziffern mit gültiger Prüfziffer, links auf 14 Stellen mit Nullen auffüllen. Reine Nullcodes (`00000000`, `00000000000000` usw.) sind ungültig, wie im Export von GutEssen Data.

## 5. Suchindizes

**Rang.** Der Aufbau sortiert alle nicht zurückgezogenen Datensätze: eigene vor BLS vor OFF, dann `ok` vor `unchecked` vor `conflict` vor `basis_unclear`, dann Beliebtheit, dann Vollständigkeit, dann Name. Die Position ist der Rang (0 = wichtigster). Der Rang gilt nur innerhalb einer Ausgabe.

**Datensatzblöcke** `rec/<b>.json.gz`: `{"rows":[[…], …]}`, Spalten laut `manifest.cols`. Weil wichtige Datensätze vorne stehen, liegen die besten Treffer meist in wenigen Blöcken.

**Barcode-Fächer** `gtin/<kkk>.json.gz`: `{"map":{"04006040001515":[[…vollständiger Datensatz…]]}}`. Ein Scan = ein Abruf.

**Suchwort-Teilindex** `terms/<präfix>.json.gz`:
```json
{"p":"haf","terms":["hafer","haferdrink"],"post":[[0,3,1,…],[…]],"sum":{"0":[…Kurzzeile…]},"top":[…]}
```
- Indiziert werden Wörter ab 3 Zeichen aus Name, Marke, Hersteller und `kw`. Dazu Wortteile: endet ein Wort auf ein Wort aus dem Bestand (mind. 4 Zeichen, mind. dreimal allein vorkommend), wird auch dieses indiziert. So findet „joghurt“ auch „Fruchtjoghurt“.
- `post` = Ränge je Wort, aufsteigend, als Abstände gespeichert.
- Wird ein Präfix zu groß, teilt der Aufbau es um ein Zeichen weiter auf (bis 7 Zeichen). Das aufgeteilte Präfix behält `top` = die 3000 besten Ränge aller Wörter mit diesem Anfang. Alle Präfixe stehen in `manifest.termShards`.
- `sum` = Kurzzeilen (Spalten `manifest.sumCols`: id, src, srcId, name, brand, unit, kcal, Eiweiß, Zucker aus `n`, Qualitätsstatus, Anzahl fehlender Werte, dup, gtin) für alle Treffer seltener Wörter (≤ 200) und die 40 besten häufiger Wörter. Damit braucht die Trefferliste meist keinen Datensatzabruf. Erst die Auswahl lädt den vollständigen Datensatz (ein Abruf).

**Suche mit mehreren Wörtern.** Jedes Wort ab 3 Zeichen wird als Wortanfang gesucht, die Trefferlisten werden geschnitten (alle Wörter müssen passen). Kürzere Wörter filtern nur die geladenen Treffer. Fehlende Kurzzeilen werden aus höchstens 4 Datensatzblöcken nachgeladen. Danach Feinsortierung: ganzes Wort vor Wortanfang, Name vor Marke.

## 6. Zugriff aus der App

`fooddb.js` (noch nicht in index.html eingebunden):

```js
const db = FoodDB.create({ read: FoodDB.dropboxReader(accessToken), store: FoodDB.cacheStore() });
await db.open();                     // current.json + manifest.json
const list = await db.search('hafer drink');  // Kurzzeilen-Treffer (light), list.total = Gesamtzahl
const food = await db.full(list[0]); // vollständiger Datensatz im App-Format
const hits = await db.barcode('4006040001515');
FoodDB.dedupe(eigene, blsTreffer, list);  // eigene vor BLS vor Katalog, gleiche ID/GTIN/dup nur einmal
FoodDB.qualityNote(food);            // dezent: null, „ungeprüft“, „ungeprüft · 2 fehlen“, „ohne kcal“, „Werte prüfen“
FoodDB.needsReview(food);            // true → keine automatische Übernahme (unit null, basis_unclear, conflict, ohne kcal, Trefferzeile)
FoodDB.usable(food);                 // nur true → darf ins Tagebuch
FoodDB.confirm(food, { unit: 'g', n: [8 Werte], confirmed: true });  // einziger Weg der manuellen Übernahme
```

**Unbekannte Bezugsbasis (Korrektur 18.12. nach Prüfung durch DOT und ChatGPT).** Bis Commit d3cbc7e wurde eine fehlende oder unbekannte Bezugsbasis in `fooddb.js` stillschweigend zu `g`. Jetzt bleibt sie in Datensatz, Trefferzeile und Barcode-Ergebnis `null`. Solche Lebensmittel sind per Text und Barcode auffindbar, `usable()` ist `false`. `confirm()` verlangt eine ausdrücklich gewählte Bezugsbasis `g` oder `ml`, alle 8 Werte als ausdrückliche Eingabe (die Quellwerte `nRaw` werden nie selbsttätig kopiert, die Oberfläche darf sie nur als Vorschlag anzeigen), kcal und `confirmed: true`. Das Ergebnis ist eine bestätigte Kopie, der Katalogdatensatz bleibt unverändert. Hinweis für die Integration: `productRecord()` in nutrition.js setzt bei fehlender Einheit `g`; es darf nur mit `usable()`-Lebensmitteln aufgerufen werden.

Bedienung (für die spätere Integration): Der Hinweis steht klein und grau hinter der Nährwertzeile des Treffers, ohne Symbole oder Farben. Bei `ok` und `unchecked` bleibt der Ablauf wie heute. Nur bei `needsReview` öffnet der Treffer statt der Mengenseite eine Prüfansicht: zuerst die Bezugsbasis wählen (je 100 g oder je 100 ml, keine Vorauswahl bei unbekannter Basis), dann die Werte bestätigen oder eingeben (Quellwerte nur als Anzeige daneben). Erst danach `confirm()` und Eintrag.

Das Ergebnis von `full()` und `barcode()` hat dieselbe Form wie die bisherigen OFF-Lebensmittel (`id, name, brand, ean, n[8], unit, portions, src, asOf`) plus `catalog` mit Qualität und Lizenz. Fehlende Werte bleiben `null` und laufen damit durch die bestehende V58-Kennzeichnung „Unvollständig“.

## 6a. Integrität, Ausgabebindung und Zwischenspeicher (Korrekturen aus Prüfbericht 7B)

**Sicherheitskette.** `current.json` → `manifestSha256` (SHA-256 über die empfangenen Bytes von `manifest.json`) → `manifest.checksumsSha256` → `checksums.json.gz` → Größe und SHA-256 jeder gelesenen Datei. Der Leser prüft Format, `formatVersion`, Ausgabekennung, Manifest-Hash und Übereinstimmung von Manifest und Zeiger, bevor er eine Ausgabe übernimmt. Jede Teildatei wird vor der Nutzung gegen die Prüfsummenliste geprüft. `checksumsSha256` ist ein neues, rückwärtsverträgliches Manifestfeld. Ausgaben ohne dieses Feld (z. B. Pilot 2026-12-18.1) sind lesbar, gelten aber als „unverankert“ (`anchored = false`): Beschädigung wird erkannt, ein gezielter Austausch von Prüfsummenliste und Datei nicht. **Empfehlung: Vollbestand 2026-12-18.2 mit dem aktuellen Aufbauprogramm neu erzeugen.** Eine Signatur gibt es nicht. Die Herkunft sichert allein der Dropbox-App-Ordner mit OAuth-Anmeldung, auf den nur die eigene Dropbox-App und das eigene Konto schreiben.

**Rückfall.** Ungültiger Zeiger, falscher Hash, fehlende oder beschädigte Datei, 409, 429 oder offline: Eine zuvor geprüfte Ausgabe bleibt aktiv (`lastError` nennt den Grund, die App zeigt einen dezenten Hinweis). Tritt beim Suchen eine fehlende oder beschädigte Datei der neuen Ausgabe auf, wechselt der Leser einmal auf die vorherige geprüfte Ausgabe. Ohne geprüften Stand gibt es eine klare Meldung, und die Online-Suche bei Open Food Facts bleibt als Rückfall.

**Treffer an Ausgabe gebunden.** Jeder Treffer trägt `release` und die stabile `catalog.id`. `full()` liest immer aus der Ausgabe des Treffers und prüft die ID. Ist diese Ausgabe nicht mehr da, sucht `full()` per GTIN in der aktiven Ausgabe nach derselben ID, sonst Fehler `stale` („Bitte neu suchen“). Nie ein anderes Produkt am selben Rang. Die App ordnet einen Tipp über Katalog-ID und Ausgabe zu, nicht über die Listenposition. Gleichzeitige `open()`-Aufrufe teilen sich eine Prüfung.

**Zwischenspeicher.** Cache Storage `gutessen-fooddb-test` (im Testpfad). Behalten werden nur die aktive und die vorherige Ausgabe, ältere werden beim Wechsel entfernt. Ein beschädigter Eintrag wird verworfen und einmal neu geladen.

**Suchgrenzen.** `search()` liefert `total` (Treffer im Index), `shown`, `limited` und `reason`. Ohne Suchwort ab 3 Zeichen: `reason = 'short'`. Mehr Treffer als angezeigt: dezenter Hinweis „30 von 51 Treffern. Für weitere genauer suchen.“ (`searchHint()`). Angezeigt werden höchstens die 60 besten Kandidaten nach Rang, fehlende Kurzzeilen aus höchstens 4 Blöcken. Seltene Treffer in großen Präfixen können daher erst bei genauerer Eingabe erscheinen. Die Zahl der Dropbox-Abrufe hängt von Eingabe und Zwischenspeicher ab und ist auf dem iPhone zu messen.

## 6b. Anbindung in der App (nur Testpfad)

- Eingeschaltet nur auf einem Gerät, das die App einmal mit `?katalog=test` geöffnet hat (aus mit `?katalog=aus`). Pfad fest `/gutessen-daten-test/` im Dropbox-App-Ordner. Ohne Schalter ist die App unverändert (Test „Ohne Testschalter unverändert“). Kein produktiver Pfad in diesem Stand.
- Suche: eigene Lebensmittel, BLS aus `bls.json` und Getränke wie bisher. Der Abschnitt „Markenprodukte“ zeigt im Testpfad den Lebensmittelbestand. Treffer, die als eigenes Lebensmittel oder in `bls.json` vorhanden sind, werden ausgeblendet. Open Food Facts online bleibt per Taste als Rückfall. Online-Treffer mit einer GTIN, die im Bestand prüfpflichtig ist oder dort schon steht, werden nicht gezeigt.
- Barcode: eigene Lebensmittel → Bestand → Open Food Facts online. Ein prüfpflichtiger Bestandstreffer führt immer in die Prüfansicht, auch wenn Open Food Facts online Werte hätte.
- Übernahme: nur `usable()` direkt auf die bisherige Mengenseite. Sonst Prüfansicht mit Wahl der Bezugsbasis (keine Vorauswahl bei unbekannter Basis), Eingabefeldern ohne Übernahme der Quellwerte, Häkchen „mit der Packung geprüft“ und `confirm()`.
- Ins Tagebuch und zu „Unsere Lebensmittel“ kommt eine saubere Kopie im bisherigen Format (`off-<Code>` bzw. `bls-<Code>`, `src`, `n`, `unit`, `portions`, `ean`, `asOf`). Keine Katalogfelder, keine Migration bestehender Lebensmittel oder Einträge.
- Mengenseite: dezente Zeile mit Status (geprüft, ungeprüft, von euch bestätigt), „kcal aus kJ umgerechnet“ und Quelle mit Link und Lizenz getrennt (Open Food Facts/ODbL bzw. BLS 4.0/CC BY 4.0).

## 7. Versionen und Aktualisierung

- Neue Ausgabe = neuer Ordner. Erst nach vollständigem Hochladen und Prüfen aller Dateien `current.json` ersetzen. Die App prüft `current.json` beim Start und wechselt erst nach erfolgreicher Prüfung (Abschnitt 6a). Zwischenspeicher: aktive und vorherige Ausgabe.
- `formatVersion` höher als von der App unterstützt → App zeigt einen Hinweis und nutzt weiter die Online-Suche bei Open Food Facts.
- Wöchentlich eine neue Ausgabe. Für die Web-App genügt der Wechsel, weil sie nur Teildateien liest.
- Für die spätere iOS-Offline-Datenbank: einmal `full.jsonl.gz` übertragen, danach je Woche nur `changes.jsonl.gz` (`{"op":"upsert","rec":{…}}` bzw. `{"op":"withdraw","id":"off:…"}`), geprüft über `checksums.json.gz`. Die stabile `id` verbindet die Ausgaben.

## 8. Größen und Geschwindigkeit

Gemessen mit synthetischem Bestand in Originalgröße (431.027 Datensätze, `node tools/fooddb-bench.cjs`). Echte Namen und Portionsangaben sind länger, deshalb rechnen wir mit dem 1,5- bis 2-fachen.

| | Dateien | gesamt | typische Datei |
|---|---:|---:|---:|
| Datensatzblöcke | 1.684 | 15 MB | 9 KB |
| Barcode-Fächer | 1.000 | 16 MB | 17 KB |
| Suchwort-Teilindizes | 1.504 | 16 MB | 4 KB (max. 95 KB) |
| Vollbestand full.jsonl.gz | 1 | 16 MB | |
| **Ausgabe gesamt** | **≈ 4.200** | **≈ 63 MB (real geschätzt 90–130 MB)** | |

| Vorgang | Abrufe | Daten | Rechenzeit |
|---|---:|---:|---:|
| Barcode | 1 | ≈ 17 KB | 2 ms |
| „hafer“ | 1 | 18 KB | 6 ms |
| „joghurt erdbeer“ | 6 | 94 KB | 10 ms |
| „milch zero“ | 6 | 104 KB | 10 ms |
| Weitertippen, erneute Suche | 0 | 0 | < 10 ms |

Die Dropbox-Antwortzeit je Abruf ist hier nicht gemessen (kein Zugang aus der Testumgebung). Bei üblichen 0,2–0,4 s und parallelen Abrufen erwarten wir 0,3–1 s für eine neue Suche und 0,2–0,5 s für einen Barcode. Das ist auf dem iPhone zu bestätigen.

## 9. Bewusst offen

Siehe Übergabebericht `UEBERGABE_LEBENSMITTELBESTAND.md`, Abschnitt „Offene Entscheidungen“.
