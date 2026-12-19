# GutEssen V59 · Entwicklungs- und Prüfbericht

19.12.2026 · Zweig `entwicklung-v59` (gleich `claude/project-thread-mdfjle`) · Grundlage V58 `936b4ee` · Referenz V58 gesichert als Zweig `referenz-v58-936b4ee`

## Ergebnis und Empfehlung

**V59 ist technisch fertig und automatisch geprüft. Freigabe empfohlen, sobald der Gerätetest mit dem Vollbestand (Abschnitt 6) ohne Befund ist.** Alle 18 bisherigen Prüfgruppen aus V58 laufen unverändert durch. Der Lebensmittelbestand ist standardmäßig eingeschaltet und lässt sich in den Einstellungen abschalten. Ist kein Bestand erreichbar, verhält sich die App wie V58.

Was ich nicht selbst prüfen konnte: echte iPhone-, iPad- und Mac-Geräte, Safari/WebKit, Mobilfunk und den echten Vollbestand 2026-12-18.2 (liegt nur in eurer Dropbox). Dafür ist die Testversion da.

**Wichtiger Hinweis zum Ausgangsstand.** Auf GitHub steht `main` am 19.12. weiterhin auf V57.3 (`22312f4`). V58 ist dort nicht zusammengeführt. Falls V58 auf anderem Weg veröffentlicht wurde, bitte kurz bestätigen, welcher Stand live ist. Für V59 gilt in jedem Fall der Umstiegsablauf aus V58 (Sicherung, ein Gerät zuerst), weil V59 V58 enthält.

## 1. Datenbasis

Release 2026-12-18.2 (438.095 Lebensmittel, 425.202 Barcodes) unverändert in Dropbox unter `Apps/Wohnmobil-Checkliste/gutessen-daten/`, aktiviert über `current.json`. Die App liest nur. Sie lädt nie den ganzen Bestand, sondern nur die gerade nötigen kleinen Teile.

## 2. Umsetzung je Anforderung

| Anforderung | Umsetzung in V59 |
|---|---|
| Integration des vollständigen Bestands | `katalog.js` liest `/gutessen-daten/` standardmäßig. Abschnitt „Weitere Lebensmittel und Markenprodukte“ in der Suche, Barcode zuerst eigene, dann Bestand, dann Open Food Facts online. |
| Gemeinsame Suche Name, Marke, Hersteller, Barcode | Ein Index über Name, Marke, Hersteller und Stichwörter. Marke allein findet Produkte. Name und Barcode führen zum selben Datensatz (geprüft). |
| Fehlertolerante Suche | Neu: Tippfehler (1 Fehler ab 4, 2 ab 8 Buchstaben, auch vertauschte Buchstaben), ae/oe/ue wie ä/ö/ü, zusammengesetzte Wörter („tomatensuppe“ findet „Tomaten Cremesuppe“), Teiltreffer, wenn ein Wort nicht passt („Ohne „kakao“ gefunden“). Hinweis zur gefundenen Schreibweise unter der Liste. |
| Sinnvolle Reihenfolge | Ganzes Wort vor Wortanfang vor Marke, erstes Wort zählt mehr. Bei gleichem Gewicht: eigene, BLS, geprüft, ungeprüft, Beliebtheit. Lebensmittel ohne kcal ganz hinten. |
| Vorrang eigener Lebensmittel und Korrekturen | Eigene Lebensmittel stehen oben. Ein Bestandstreffer mit gleicher ID oder gleichem Barcode wird ausgeblendet. Korrekturen (`corrected`) bleiben in naehrwerte.json und werden nie überschrieben. |
| Keine unnötigen Mehrfachtreffer | Zusammenfassung nach ID, Barcode und Dublettengruppe. BLS-Einträge, die oben im BLS-Abschnitt schon stehen, entfallen unten. Open-Food-Facts-Ergebnisse ohne Doppel zum Bestand. |
| Quellen- und Qualitätskennzeichnung | In der Zeile: „ungeprüft“, „Werte prüfen“, „N fehlen“, „ohne kcal“, „BLS“. Auf der Mengenseite: Status, Quelle mit Link und Lizenz, Bestandsstand. |
| Widersprüche prüfen und korrigieren | Prüfansicht als Liste (am iPhone abgenommen am 18.12.): Basis wählen, Werte eintragen, Quellwerte nur als Hinweis, Häkchen. Ohne Häkchen und Basis keine Übernahme. |
| Fehlende Werte nie 0 | Unbekannt bleibt `null` und erscheint als „–“ bzw. „unbekannt“. Unverändert aus V58. |
| Erhalt persönlicher Daten | Keine Änderung am Format von naehrwerte.json, Tagebuch, Kurzbefehlen. Einträge behalten ihre Nährwertkopie. Test „Bestehende Lebensmittel unverändert“. |
| Personenbezogene Trennung | Tagebuch, Zuletzt und Häufig bleiben je Person. Lebensmittel bleiben gemeinsam (Entscheidung 8.12.). Der Bestand enthält keine persönlichen Daten. |
| Offline | Neu: Die zuletzt geprüfte Ausgabe startet auch ohne Netz aus dem Gerätespeicher. Bereits gesuchte Teile und alle eingetragenen Lebensmittel sind offline nutzbar. Nicht geladene Teile: klarer Hinweis. |
| Neue Releases automatisch erkennen | `current.json` wird beim ersten Bedarf und nach Rückkehr in die App höchstens stündlich gelesen, zusätzlich per Taste „Auf neuen Stand prüfen“. Neuer Stand wird erst nach vollständiger Prüfkette aktiv. |
| Sichere Behandlung fehlerhafter Releases | Falscher Hash, fehlende oder beschädigte Datei: geprüfter Stand bleibt aktiv, Hinweis in der Suche. Rückfall auf die vorige Ausgabe bei fehlender Datei. Kein Bestand und nichts gespeichert: App wie V58. |

## 3. Geänderte Dateien

`fooddb.js` (Fehlertoleranz, Teiltreffer, Offline-Start), `katalog.js` (Betrieb statt Testpfad, Einstellungen, Release-Prüfung), `app.js` (Version 59, Einstellungen-Abschnitt, Quellenhinweis), `index.html`, `version.json`, Tests `tests/18-katalog-app.test.cjs`, Werkzeuge `tools/fooddb-bench.cjs`, `tests/katalog-geraetetest.cjs`. Testseite in `pruefung/katalog-test/` (gehört nicht nach main, beim Zusammenführen weglassen).

## 4. Automatische Tests (Chromium 19.12.)

`node tests/run.cjs`: **alle 18 Gruppen bestanden**, darunter Smoke 37/37, Speicher 17, Fehlende Werte 19, Programmwechsel 12, Abgleich 13, Nährwerte 24, Sicherung und Bildschirmbreiten 36, Schnittstelle 139, **Lebensmittelbestand in der App 44** (neu u. a.: Betrieb ohne Testschalter, Tippfehler „mandlmus“, „madnelmus“, „hafedrink“, „pseto rosso“, Teiltreffer, Marke, Name = Barcode, Einstellungen an/aus, Offline-Start aus dem Gerätespeicher). WebKit ist hier nicht installiert; der Lauf mit WebKit fehlt.

## 5. Messungen

**Synthetischer Bestand in Originalgröße (431.027 Einträge, ohne Netz):** Barcode 1 Abruf. Suchen 1 bis 8 Abrufe, 7 bis 125 KB, Rechenzeit unter 16 ms. Tippfehler kosten höchstens 8 Abrufe (z. B. „schokolde“ 8 Abrufe, 125 KB; „margarnie“ 3 Abrufe, 57 KB).

**Echte Pilotdaten (1.707 Einträge):** „jogurt“ → Joghurt-Einträge oben; „kaese“ → Käse; „tomatensuppe“ → Tomaten Cremesuppe (2 Marken); „bananne“ → Banane roh; „rewe“ → Rewe-Produkte; „mandelmus rapunzel“ → 1 Treffer.

**Echte Dropbox-Zeiten:** bei Jörgs Suchtest am 19.12. laut Projektleitung schnell genug. Für V59 im Gerätetest unter WLAN und Mobilfunk erneut ansehen.

## 6. Gerätetest vor der Freigabe (Testversion)

Testadresse siehe Nachricht im Projekt. Tagebuch nur im V58-Testordner, Bestand nur lesend.

1. **iPhone, WLAN:** zehn Alltagsprodukte per Name suchen, darunter zwei mit Tippfehler und eins als zusammengesetztes Wort. Ergebnis und gefühlte Zeit notieren.
2. **iPhone, Mobilfunk (WLAN aus):** dieselben fünf Suchen, ein Barcode.
3. **Flugmodus:** App neu öffnen, ein vorher gesuchtes Produkt suchen und eintragen. Ein neues Wort suchen: verständlicher Hinweis.
4. **Widerspruch:** Barcode 4337256168939 → Prüfansicht, korrigieren, übernehmen.
5. **Eigenes Lebensmittel:** ein Bestandsprodukt eintragen, Werte korrigieren, erneut suchen: nur die eigene Fassung erscheint.
6. **iPad und Mac (Safari):** Suche, Einstellungen „Lebensmittelbestand“, Prüfansicht ansehen.

## 7. Bekannte Einschränkungen

- Tippfehler im zusammengesetzten Wort zugleich („tomatensupe“) finden eine ähnliche Schreibweise („Tomatensauce“), nicht unbedingt die gemeinte Suppe.
- Wörter unter 3 Buchstaben filtern nur. Komplett offline gibt es nur, was schon einmal geladen war (ganzer Bestand offline erst mit der späteren Paketstruktur).
- Release 2026-12-18.2 ist „unverankert“ (lesbar und gegen Beschädigung geprüft; Anker kommt mit dem nächsten Export).
- Gerätespeicher: je Ausgabe nur die genutzten Teile, alte Ausgaben werden nach dem Wechsel aufgeräumt.

## 8. Freigabe und Zusammenführen

Keine Veröffentlichung ohne ausdrückliche Freigabe. Nach Freigabe: V59 ohne `pruefung/` nach main, Umstieg wie bei V58 beschrieben. Rückweg: V58 (`referenz-v58-936b4ee`) oder Einstellungen › Lebensmittelbestand › Ausschalten.
