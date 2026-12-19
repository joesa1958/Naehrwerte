# Prüfbericht · GutEssen-App am Lebensmittelbestand (Testpfad)

18.12.2026 · Claude · Zweig `claude/project-thread-mdfjle` · Programmstand `fb85dac95c0d63b71be4283d54bcd01dcdb8b239` · keine Freigabe, keine Veröffentlichung

**Ergebnis.** Die vier Befunde aus Prüfbericht 7B sind behoben. Die App ist im eigenen Zweig an den Lebensmittelbestand angebunden, aber nur auf Geräten mit Testschalter und nur gegen `/gutessen-daten-test/`. Ohne Testschalter verhält sich die App wie V58. Alle 20 Testgruppen laufen in Chromium durch. WebKit, echte Dropbox und iPhone sind noch nicht geprüft. Für den Produktivwechsel fehlen deshalb die Geräteabnahme und eine Neuerzeugung des Vollbestands mit verankerten Prüfsummen.

## 1. Ausgangsstand

| Stand | Commit |
|---|---|
| Produktiv (main) | V57.3 `22312f42c7e4744d3937c5d8016028bdda3ee5fd`, unverändert |
| Basis dieses Zweigs | V58 `936b4eeaef58c0264c917abf8556165ead2b1f5e` (entwicklung-v58, nicht freigegeben) |
| Von ChatGPT geprüfter Schnittstellenstand | `2b44cbb8ca4b795623597a0ae38fc2aa70a504a7` |
| Dieser Prüfstand | `fb85dac95c0d63b71be4283d54bcd01dcdb8b239` |
| Testexport | `2026-12-18.1`, Data Collector 0.7.0a6, Exporter `3adf94a2` |

## 2. Behobene Befunde aus 7B

| Befund | Korrektur | Nachweis |
|---|---|---|
| Veralteter Treffer zeigt nach Ausgabewechsel auf ein anderes Produkt | Treffer tragen `release` und stabile `catalog.id`. `full()` liest aus der Ausgabe des Treffers und prüft die ID. Fehlt die Ausgabe, sucht es per GTIN dieselbe ID, sonst „Bitte neu suchen“. Die App ordnet Tipps über ID und Ausgabe zu, nicht über die Position in der Liste. | Test 17: gleicher Rang, anderes Produkt → Fehler `stale`. Test 18: Treffer aus 2026-12-18.1 nach Wechsel auf 2026-12-25.1 geöffnet → richtiges Produkt, obwohl dort ein anderes am selben Rang steht. |
| Manifest-Hash nicht geprüft | Die Kette `current.json` → Manifest-SHA-256 → `checksumsSha256` → Prüfsummenliste → jede Datei wird geprüft. Format, Version und Ausgabekennung werden vor der Übernahme geprüft. Bei Fehlern bleibt der geprüfte Stand. Ein Rückfall auf die vorherige Ausgabe gibt es bei fehlender oder beschädigter Datei. Beschädigte Cache-Einträge werden neu geladen. Behalten werden nur die aktive und die vorherige Ausgabe. | Test 17: falscher Hash, neuere Formatversion, ungültige Ausgabekennung, 429/offline, manipulierter Teilindex, fehlende Datei, beschädigter Cache. Test 18: falscher Hash im laufenden Betrieb → Hinweis, alter Stand bleibt. |
| Schema und Leser nicht abgeglichen | Reine Nullcodes sind im Leser ungültig. Der Aufbau prüft eindeutige IDs der Form `<src>:<srcId>`, erlaubte Quellen mit passender Lizenz, `gtinAlt`, `nRaw` als Pflicht bei `basis_unclear`/`conflict`, die Form von `q.f` und die Ausgabekennung. | Test 17: 17 Ablehnungsfälle. Der abgelehnte Aufbau legt keinen Ordner an. |
| Suchgrenzen unsichtbar | `total`, `shown`, `limited`, `reason` und ein dezenter Hinweis („30 von 51 Treffern. Für weitere genauer suchen.“ bzw. „mindestens 3 Buchstaben“). | Test 17 und Pilotdaten (`milch`). |

## 3. App-Anbindung (nur Testpfad)

- Schalter: App einmal mit `?katalog=test` öffnen (aus mit `?katalog=aus`). Der Pfad ist fest `/gutessen-daten-test/`.
- Suche: Eigene Lebensmittel, BLS und Getränke bleiben wie bisher. Der Abschnitt „Markenprodukte“ zeigt im Testpfad den Bestand mit dezentem grauen Hinweis: „ungeprüft“, „2 fehlen“, „ohne kcal“, „Werte prüfen“, „Bezugsbasis unbekannt“. Was schon eigenes Lebensmittel oder in `bls.json` ist, erscheint nicht doppelt. Open Food Facts online bleibt per Taste. Dabei werden prüfpflichtige oder schon vorhandene GTIN ausgefiltert.
- Barcode: eigene → Bestand → OFF online. Prüfpflichtige Bestandstreffer führen immer in die Prüfansicht.
- Prüfansicht: Wahl je 100 g oder je 100 ml (bei unbekannter Basis ohne Vorauswahl). Die Felder sind leer bzw. nur mit unstrittigen Werten gefüllt. Quellwerte stehen nur als Anzeige daneben. Häkchen „mit der Packung geprüft“, dann Übernahme über `confirm()`.
- Ins Tagebuch kommt eine saubere Kopie im bisherigen Format (`off-<Code>`), ohne Katalogfelder. Bestehende Lebensmittel und Einträge werden nicht verändert.
- Mengenseite: Status, „kcal aus kJ umgerechnet“ und Quelle mit Link und Lizenz, getrennt dargestellt.

Geänderte Dateien gegenüber 2b44cbb: `fooddb.js`, `tools/fooddb-build.cjs`, `tools/fooddb-bench.cjs`, `tests/17-fooddb.test.cjs`, `tests/data/fooddb-vectors.json`, neu `katalog.js` und `tests/18-katalog-app.test.cjs`. In der App: `index.html` (zwei Skripte), `app.js` (6 kleine Stellen: Abschnitt Markenprodukte, Barcode-Reihenfolge, Route und Ansicht `katalog`, Hinweiszeile auf der Mengenseite, Mahlzeitgruppe beim Weg über die Prüfansicht; alle ohne Wirkung ohne Testschalter).

## 4. Tests

| Lauf | Ergebnis |
|---|---|
| `BROWSER=chromium node tests/run.cjs` (Chromium 131 headless) | 20 von 20 Testgruppen bestanden, davon Schnittstelle 139 Prüfungen, App-Anbindung 29, Smoke 37/37, alle V58-Gruppen unverändert grün |
| WebKit | **nicht ausgeführt**, WebKit ist in dieser Umgebung nicht installiert |
| Pilot 2026-12-18.1 mit dem Leser unter Node | Manifest-Hash passt. Unverankert, weil mit dem alten Aufbau erzeugt. 349 Barcode-Datensätze mit `basis_unclear`: alle `unit = null`, `n` leer, nicht übernehmbar (0 Verstöße). |
| Pilot in der App (Chromium, simuliertes Dropbox) | Prüffälle siehe unten |

| Prüffall (Pilot) | Ergebnis |
|---|---|
| `mandelmus rapunzel` | 1 Treffer „Mandelmus Rapunzel · 649 kcal · ungeprüft“. Erste Suche der Sitzung: 7 Abrufe (Zeiger, Manifest, Prüfsummenliste, Teilindizes). Vollsatz mit derselben ID und Basis g. |
| `tomaten cremesuppe` | 2 Treffer, die Rewe-Suppe mit „Werte prüfen“. 2 Abrufe. |
| `hafer` | 9 Treffer, 1 Abruf |
| `averna` | im Pilot nicht enthalten (laut 7B nur im Vollbestand) |
| EAN 4337256168939 (Konflikt) | Prüfansicht, Basis ml vorgewählt (belegt), alle Werte leer, Quellwerte nur als Anzeige |
| EAN 8710625001307 (Sirup) | direkt Mengenseite, je 100 ml, „geprüft“ |
| EAN 4058172921971 (unklare Basis) | Prüfansicht, keine Basis vorgewählt |
| Ungültige Prüfziffer, Nullcode, Rücknahme | kein Bestandstreffer (synthetisch geprüft) |

Zeiten ohne Netz sind wenig aussagekräftig (Rechenzeit unter 10 ms, Anzeige etwa 0,4 s, davon 0,25 s bewusste Tipp-Pause). Echte Dropbox-Antwortzeiten fehlen.

### 4a. iPhone-Test (18.12.2026, Jörg, Safari, echte Dropbox, Pilot 2026-12-18.1)

Ergebnis: **bestanden.** Testfassung `pruefung/katalog-test/` (gebaut mit `tests/katalog-geraetetest.cjs`, Tagebuch nur im V58-Testordner, Bestand nur lesend), Bestand aus `/GutEssen-Testexport-2026-12-18.1/gutessen-daten-test/`.

| Prüffall | Ergebnis |
|---|---|
| Anmeldung Dropbox per Code, Testbanner sichtbar | in Ordnung |
| Textsuche „mandelmus rapunzel“ → Mandelmus, Hinweis „ungeprüft“, Quelle mit Lizenz, Ausgabe 2026-12-18.1, Mengenseite | in Ordnung |
| Barcode 4337256168939 (Tomaten Cremesuppe, Konflikt) → Prüfansicht, strittige Werte leer, Quellwerte nur als Hinweis | in Ordnung |
| Prüfansicht auf dem iPhone: Nährwertfelder zu eng, Beschriftungen überlappend (Befund 18:09) | behoben in 6a8e2cb: Liste untereinander, Nachtest 18:17 in Ordnung |

Nicht gemessen: Ladezeiten, Vollbestand, Offline-Verhalten.

## 5. Verbleibende Einschränkungen

1. Kein automatischer WebKit-Lauf. Der iPhone-Test mit echter Dropbox (4a) lief nur mit dem Pilotbestand. Kalte und warme Suchzeiten, Datenmenge und Ausreißer sind deshalb nicht gemessen.
2. Der Vollbestand 2026-12-18.2 wurde mit dem alten Aufbau erzeugt und ist darum unverankert. Er sollte mit dem aktuellen `tools/fooddb-build.cjs` neu gebaut werden. Das dauert laut 7B etwa 30 s, die Daten bleiben gleich, aber Manifest und Zeiger ändern sich.
3. Keine Signatur. Die Herkunft hängt am eigenen Dropbox-App-Ordner.
4. In der bestehenden App gilt ein reiner Nullcode beim Scannen weiter als gültige Eingabe (V58-Funktion `gtin()` unverändert). Er führt aber zu keinem Bestandstreffer.
5. Mit 8.588 Suchshards und rund 11.300 Dateien sind Upload und Zwischenspeicher auf dem iPhone noch zu beobachten.

## 6. Entscheidungsvorlage für Jörg

| Schritt | Empfehlung | Wer |
|---|---|---|
| A. Geräteabnahme im Testpfad | Ordner `gutessen-daten-test` aus dem Testexport in den Dropbox-App-Ordner `Apps/Wohnmobil-Checkliste/` legen. Den Zweig auf einer privaten Testadresse bereitstellen (wie bei der V58-Geräteprüfung, nicht GitHub Pages), dort mit `?katalog=test` öffnen und auf dem iPhone Suche, Barcode, Prüfansicht, Offline-Verhalten und Zeiten prüfen. | Jörg (Dropbox, Testadresse), Claude (Auswertung) |
| B. Vollbestand neu bauen | 2026-12-18.2 mit Commit `fb85dac` oder neuer erzeugen und prüfen, damit er verankert ist | ChatGPT |
| C. Zusammenführung | Erst nach A und nach der V58-Freigabe auf V58 aufsetzen. Kein Zusammenführen vor deiner Freigabe. | Jörg entscheidet |
| D. Produktivwechsel | Nach A–C: Release-Ordner hochladen, alle Dateien prüfen, Zeiger zuletzt. Produktiven Pfad in der App erst dann einschalten. | Jörg gibt frei |

Bis dahin bleibt die produktive App unverändert.
