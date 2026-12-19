# GutEssen V60 · Entwicklungs- und Prüfbericht „Einträge duplizieren“

19.12.2026 · Zweig `claude/project-thread-r6dgcq` · Ausgang: V59 produktiv auf main `440429d` · Rückweg V59: main `440429d`

## Freigabe

Am 19.12.2026 um 21:11 Uhr hat die Projektleitung freigegeben („Gut - Freigabe“). V60 steht ohne `pruefung/` auf main. Der Rückweg-Zweig `referenz-v59-440429d` ist angelegt.

## Ergebnis und Empfehlung

**Freigabe von V60 empfohlen, sobald der kurze Gerätetest der Projektleitung (Abschnitt 6) ohne Befund ist.** Alle 21 automatischen Prüfgruppen sind grün (Chromium), davon die neue Gruppe „Duplizieren“ mit 56 Prüfungen. Die übrigen 20 Gruppen aus V59 laufen unverändert durch. Das Datenformat bleibt gleich (naehrwerte.json v2, Gerätejournal, Kurzbefehlsdateien). Ein Duplikat ist ein gewöhnlicher neuer Eintrag. Auch V59 und V57.3 können es lesen.

Nicht von mir prüfbar: echte Geräte (iPhone-Wischgeste, Safari/WebKit), echte Dropbox.

## 1. Umfang (nur dieser Auftrag)

| Auftrag | Umsetzung |
|---|---|
| Wischen nach links: vierte Funktion „Duplizieren“ mit Symbol | Neue Taste mit Kopiersymbol zwischen „Tag“ und „Löschen“. „Mahlzeit“, „Tag“ und „Löschen“ sind unverändert, auch Reihenfolge, Farben und Wirkung. Die Wischbreite wächst von 232 auf 312 Punkte. |
| Bekannte Eingabemaske wiederverwenden | Es ist dieselbe Maske wie beim Bearbeiten (`vAmount`). Bei geschätzten Einträgen ist es die bekannte Schätzmaske (`vQuick`). Es gibt keine zweite oder vereinfachte Maske. |
| Überschrift „Eintrag duplizieren“ | Ja. Der Name des Lebensmittels steht darunter. |
| Prominente Zielmahlzeit, Datum standardmäßig heute | Oben steht der Kasten „Ziel des Duplikats“ mit Mahlzeitwalze und Datum. Vorbelegt sind die Mahlzeit des Originals und das heutige Datum. Beides ist änderbar, das Datum wie bisher höchstens bis heute. Der Hinweis „Kopie von Mittag · Freitag, 11. Dezember. Der ursprüngliche Eintrag bleibt unverändert.“ |
| Vollständige Übernahme | Alle Felder des Originals werden übernommen: Name, Lebensmittel, alle acht Nährwerte, Einheit (g/ml), Menge, gewählte Mengeneinheit, Anzahl, Schätzkennzeichen, Fotokennzeichen. Alle Mengeneinheiten, Teilmengen (½-Schritte) und Portionsgrößen des Lebensmittels stehen wie gewohnt zur Wahl. |
| „Werte ändern“ | Wie beim Bearbeiten unten in der Maske. Nach dem Speichern führt die App zurück in die Duplikatmaske. Mahlzeit, Datum und Menge bleiben dabei erhalten. |
| Schaltfläche „Duplikat speichern“ | „Duplikat speichern · 196 kcal“. Danach zeigt die App den Zieltag mit der Meldung „Duplikat gespeichert: Abend · Heute“. |

Bilder: [Wischmenü](/mnt/project-files/v60/v60-wischen.png) · [Duplikatmaske](/mnt/project-files/v60/v60-duplizieren.png)

## 2. Datensicherheit

- **Original unverändert.** Gespeichert wird nur ein neuer Eintrag (Auftrag `add`) mit eigener Kennung. Am Original wird nichts geschrieben. Der Test vergleicht das Original nach jedem Fall Feld für Feld.
- **Eigenständig.** Ist das Original Teil eines Gerichts (z. B. „Joghurt mit Apfel“), wird das Duplikat ein einzelner Eintrag ohne Gerichtszuordnung. Das Gericht des Originals bleibt genau so, wie es ist.
- **Kein doppeltes Speichern.** Die Kennung des Duplikats steht schon beim Öffnen der Maske fest. Zweimaliges Tippen ergibt trotzdem nur einen Eintrag (getestet).
- **Abbrechen** (Zurück-Pfeil) speichert nichts.
- **Lebensmittelkorrekturen, Abgleich, Sicherung**: Es gelten die bestehenden Wege. Speichern läuft über `commit` → Gerätejournal → Dropbox. Statistik des Lebensmittels („zuletzt“, „häufig“, letzte Menge) zählt wie bei jedem Eintragen. Ist das Lebensmittel noch nicht in „Unsere Lebensmittel“, wird es wie beim normalen Eintragen dort abgelegt.
- **Nährwerte des Duplikats** sind die des Originals. Wer während des Duplizierens „Werte ändern“ speichert, bekommt im Duplikat die korrigierten Werte. Das Original behält seine Werte. Bestehende Einträge werden wie bisher nie nachträglich umgerechnet.
- **Tagesbilanz** einschließlich Zuckerregel: Das Duplikat zählt am Zieltag wie jeder andere Eintrag. Die Vorschau „Danach“ rechnet das Original beim Duplizieren mit ein. Beim Bearbeiten rechnet sie es weiterhin nicht doppelt.

## 3. Bewusste Grenzen

- **Ganze Gerichte** (eine Zeile mit mehreren Bestandteilen) behalten ihre drei Wischfunktionen. Für sie gibt es keine passende Einzel-Eingabemaske. Ein Gesamt-Duplikat wäre eine weitere Funktion. Die einzelnen Bestandteile lassen sich in der Gerichtsansicht per Wischen duplizieren. Ganze Gerichte kann man wie bisher über die Suche („erneut eintragen“) nochmals eintragen.
- Die Taste heißt in der App wie bisher „Werte ändern“ (im Auftrag „Daten ändern“). Ich habe sie nicht umbenannt, damit die bestehende Maske gleich bleibt.
- Foto-Einträge zeigen wie beim Bearbeiten Name und acht Werte zum Ändern, aber kein „Werte ändern“, weil hinter ihnen kein gespeichertes Lebensmittel steht.

## 4. Geänderte Dateien

`app.js` (Wischtaste, Route `#/duplikat/<Tag>/<Eintrag>`, Duplikatmodus in den zwei bestehenden Masken, Speichern), `style.css` (Taste, Zielkasten), `index.html`/`version.json` (Version 60), `tests/20-duplizieren.test.cjs` (neu), `tests/11-switch.test.cjs` (Serverversion 60 statt 59), `tests/katalog-geraetetest.cjs` (Testbanner „V60 · TEST“). `nutrition.js`, `journal.js`, `fooddb.js`, `katalog.js` und der Worker sind unverändert.

## 5. Automatische Tests (Chromium, 19.12.)

`BROWSER=chromium node tests/run.cjs`: **21 Gruppen, alle bestanden.** Smoke 37/37, Speicher 17, Fehlende Werte 19, Programmwechsel 12, Gerätetest 12, A4-Berichte 19, Bestandsschutz 8, Schnittstellentest 7, Dropbox-Testseite 4, Schnittstelle 139, Lebensmittelbestand in der App 58, Abweichungen 25, Abgleich 13, **Duplizieren 56 (neu)**, Nährwerte 24, Zeiträume und Health 21, Portionswerte 7, Wechsel und Last 20, Import 7, Sicherung und Bildschirmbreiten 36, Worker 3.

Die neue Gruppe prüft:
- Wischmenü mit vier Tasten und Symbol, Wischgeste per Touch öffnet vollständig, ganze Gerichte unverändert drei.
- Maske: Überschrift, Name, Datum heute, Zielmahlzeit vorbelegt, ursprüngliche Einheit und Anzahl, Schaltfläche mit kcal, kein Löschen, vor dem Speichern keine Änderung.
- Speichern mit anderer Mahlzeit und anderer Menge (½-Schritt): genau ein Duplikat, alle übrigen Felder gleich, Original gleich, andere Person gleich, Tagesbilanz richtig.
- Vorschau „Danach“ beim Duplizieren mit Original, beim Bearbeiten wie bisher ohne Doppelzählung.
- Datum gestern, doppeltes Tippen ergibt nur ein Duplikat.
- „Werte ändern“ aus der Duplikatmaske: Rückkehr, Mahlzeit und Menge erhalten, Duplikat mit korrigierten Werten, Original mit alten Werten, Korrektur am Lebensmittel gespeichert.
- Bestandteil eines Gerichts: Duplikat eigenständig, Gericht unverändert.
- Geschätzter Eintrag (Schätzmaske) und Foto-Eintrag (Name und acht Werte änderbar).
- Abbrechen ohne Speichern.
- Bestehende Funktionen: Mahlzeit, Tag und Löschen per Wischen, Bearbeiten mit „Speichern“ ändert nur das Original.

## 6. Gerätetest durch die Projektleitung

Testversion: Link in der Nachricht. Oben steht „V60 · TEST“, das Tagebuch liegt nur im Testordner und der Bestand wird nur gelesen.

1. iPhone: einen Eintrag nach links wischen. Erwartet werden vier Tasten, „Duplizieren“ mit Symbol, alle lesbar.
2. „Duplizieren“ antippen, Mahlzeit an der Walze ändern, Datum lassen, eine Portion mehr, „Duplikat speichern“. Erwartet: Eintrag heute in der gewählten Mahlzeit, Original unverändert.
3. Einen Eintrag mit Portionen (z. B. Scheibe) duplizieren, auf „Gramm“ wechseln, Menge tippen. Die Tastatur darf nichts verdecken.
4. Beim Duplizieren „Werte ändern“ öffnen, speichern, zurück. Mahlzeit und Menge müssen noch gewählt sein.
5. Bisherige Wischfunktionen kurz prüfen: Mahlzeit, Tag, Löschen.

## 7. Umstellung und Rückweg

**Umstellung** (erst nach ausdrücklicher Freigabe): V60 ohne den Ordner `pruefung/` nach main. Geräte laden V60 beim nächsten Öffnen. Keine Datenumstellung nötig.

**Rückweg zu V59:** main auf den Stand `440429d` zurücksetzen (neuer Commit, keine Geschichte löschen). Duplikate sind normale Einträge und bleiben in V59 sichtbar und bearbeitbar. Der feste Rückweg ist der Zweig `referenz-v59-440429d`.
