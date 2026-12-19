# GutEssen V59 · Entwicklungs- und Prüfbericht (abschließend)

19.12.2026 · Zweig `entwicklung-v59` · Grundlage V58 `936b4ee` (nie veröffentlicht) · produktiv: V57.3 `22312f4` · Referenz V58: Zweig `referenz-v58-936b4ee`

## Ergebnis und Empfehlung

**Freigabe von V59 empfohlen, sobald die Gerätetests der Projektleitung (Abschnitt 8) ohne Befund sind.** Wechsel direkt von V57.3 auf V59. Alle 20 automatischen Prüfgruppen sind grün (Chromium). V59 enthält V58 vollständig (Abschnitt 2). Persönliche Lebensmittel, Korrekturen und Einträge bleiben beim Wechsel erhalten (Abschnitt 6).

Nicht von mir prüfbar: echte Geräte (iPhone, iPad, Mac/Safari), WebKit, Mobilfunk, der echte Vollbestand 2026-12-18.2 in eurer Dropbox.

## 1. Versionsstand

V57.3 ist produktiv (main `22312f4`). V58 war nur Testversion und wird nicht separat veröffentlicht. V59 = V58 + Lebensmittelbestand + Abweichungsbewertung. Nach Freigabe: V59 ohne den Ordner `pruefung/` nach main.

## 2. Nachweis: V59 enthält V58 vollständig

- Git: V58 `936b4ee` ist Vorfahr von V59. Nichts aus V58 wurde zurückgenommen.
- `app.js`: nur Ergänzungen. Entfernt wurden ausschließlich die Versionsnummer 58 und Zeilen, die unverändert an anderer Stelle stehen (Open-Food-Facts-Abschnitt als `offSection`, Quellenhinweis um einen Satz ergänzt, zwei Weichen um `katalog` erweitert).
- `nutrition.js`, `journal.js` (Tagebuch, Speicher, Abgleich) unverändert gegenüber V58.
- Alle V58-Tests unverändert übernommen und bestanden. Einzige Testanpassung: im Wechseltest meldet die Serverversion jetzt 59 statt 58.

## 3. Bestehende Prüfregeln (dokumentiert)

| Status im Bestand (`q.s`) | Bedeutung | Verhalten in der App |
|---|---|---|
| `ok` | geprüft | direkt übernehmbar |
| `unchecked` | Bezugsbasis geklärt, Prüfung offen | direkt übernehmbar, dezent „ungeprüft“ |
| `conflict` | widersprüchliche Angaben, strittige Werte leer | Prüfansicht |
| `basis_unclear` | je 100 g, 100 ml oder Portion unklar | Prüfansicht, Basis muss gewählt werden |
| `withdrawn` | zurückgezogen | nicht auffindbar |

Prüfansicht immer auch bei fehlender Energie oder unbekannter Basis. Fehlende Werte bleiben unbekannt (nie 0). Quellwerte werden nie selbsttätig übernommen. Kennungen aus GutEssen Data werden als Satz erklärt (z. B. „kJ- und kcal-Angabe der Quelle passen nicht zusammen“, „mehrere Nährwerttabellen“, „Summe über 100 g“, „Wert außerhalb des möglichen Bereichs“).

## 4. Energieabweichung: Berechnung und Toleranzen

**Rechnung** nach LMIV (VO (EU) 1169/2011, Anhang XIV): Eiweiß 4, Kohlenhydrate 4, Fett 9, Ballaststoffe 2 kcal je g. Grundlage sind die Quellwerte der Packung.

**Nur wenn verlässlich.** Fehlt Energie, Eiweiß, Fett oder Kohlenhydrate, oder ergeben die Nährstoffe mehr als 100 g je 100 g, wird keine Energieabweichung behauptet. Dann steht der konkrete Grund da.

**Rundung** nach EU-Leitfaden zu Toleranzen (2012): Energie auf ganze kcal, Nährstoffe ab 10 g auf 1 g, darunter auf 0,1 g, unter 0,5 g „< 0,5 g“. Der größtmögliche Rundungsanteil wird abgezogen (typisch 3–10 kcal je 100 g).

**Unsicherheit.** Fehlen die Ballaststoffe, darf die Angabe um deren mögliche Energie höher liegen (höchstens 20 kcal). Liegt die Angabe deutlich höher, gibt die App den Hinweis auf Alkohol oder Zuckeralkohole. Über 900 kcal je 100 g: Hinweis auf vertauschte kJ mit Umrechnung.

**Bewertung** (absolut und relativ gemeinsam, je 100 g/ml, nach Abzug der Rundung):

| Stufe | Regel | Begründung | Anzeige |
|---|---|---|---|
| gering | höchstens 20 kcal **oder** höchstens 10 % | Etikettwerte dürfen laut EU-Leitfaden je nach Nährstoff um ±20 % bzw. ±2 g abweichen. 10 % Energie liegt darin. 20 kcal je 100 g sind etwa 1 % eines Tagesbedarfs und kleiner als der Fehler geschätzter Mengen (oft 10–20 %). | grün, „unerheblich, kann übernommen werden“, Übernehmen ist die Haupttaste |
| merklich | dazwischen | spürbar, für die Tagesbilanz meist vertretbar | orange, Übernehmen bleibt Haupttaste |
| deutlich | mehr als 50 kcal **und** mehr als 25 %, oder mehr als 30 kcal **und** mehr als 40 % | nicht mehr mit Rundung, Toleranz oder fehlenden Stoffen erklärbar | rot, „Mit dem Etikett prüfen“ wird Haupttaste |

**Angezeigt werden:** angegebener Wert, berechneter Wert, Abweichung je 100 g/ml absolut und in Prozent, Abweichung ohne Rundungsanteil, Abweichung bei der eingegebenen Menge (änderbar; Vorgabe: zuletzt gegessene Menge, sonst Portion, sonst 100), dazu eine Bewertung in einem Satz. Bei der Menge gilt bis 20 kcal als „unerheblich“.

Beispiele aus echten Pilotdaten: Cannellini 86 statt 86 kcal → gering. Senf 225 statt 220 → gering. Granatapfelkonzentrat 227 statt 271 → merklich. Tomatencremesuppe 44 statt 91 → deutlich, bei 250 ml rund −110 kcal. Getrocknete Cranberries 1251 → deutlich, „vermutlich kJ, etwa 299 kcal“.

## 5. Entscheidung des Nutzers

In der Prüfansicht drei Wege:

1. **Angaben unverändert übernehmen.** Die Quellwerte werden so übernommen, wie sie sind (fehlende bleiben unbekannt). Gespeichert wird das am Lebensmittel in naehrwerte.json, **je Person** (`katAccept.<person>`), mit einer Kennung der Angaben. Das gilt ausdrücklich **nicht** als Etikettprüfung (eigener Hinweis „Abweichung bewusst übernommen (keine Etikettprüfung)“). Nicht möglich bei unmöglichen Werten, Zucker über Kohlenhydraten, fehlender Energie oder ungewählter Bezugsbasis; dann steht der Grund unter der Taste.
2. **Mit dem Etikett prüfen und korrigieren.** Das bisherige Formular (Liste, Häkchen). Ergebnis ist eine eigene Korrektur, die dem Bestand künftig vorgeht.
3. **Abbrechen.** Nichts wird gespeichert.

**Keine erneute Warnung** für dieselbe Person bei unveränderten Angaben. **Neu bewerten**, sobald sich die Angaben im Bestand ändern: Die App vergleicht beim Öffnen des Lebensmittels (ein kleiner Abruf) und in der Suche und zeigt dann „Angaben geändert – neu bewerten“. **Andere Person:** Sieht „von Jörg mit Abweichung übernommen, für dich noch nicht bewertet · Jetzt bewerten“. Der zentrale Bestand bleibt immer unverändert.

## 6. Wechsel V57.3 → V59

Der Wechseltest lädt den exakten Quelltext von V57.3 (`22312f4`, Prüfsumme geprüft), bucht dort, wechselt auf V59 und zurück. Geprüft: offene V57-Buchungen genau einmal übernommen, Altwerte unverändert, Profile, eigene Lebensmittel, Gewicht, Zuordnungen, Pausen und unbekannte Felder erhalten, Wechsel ohne Netz. Dazu im Bestandstest: bestehende Lebensmittel bleiben beim Arbeiten mit dem Bestand Byte für Byte gleich. Hinweis aus V58 gilt weiter: V57.3 kann das neue Gerätejournal nicht lesen. Darum vor dem Wechsel sichern und ein Gerät zuerst umstellen.

## 7. Automatische Tests (Chromium 19.12.)

`node tests/run.cjs`: **20 Gruppen, alle bestanden.** Smoke 37/37, Speicher 17, Fehlende Werte 19, Programmwechsel 12, Gerätetest 12, A4-Berichte 19, Bestandsschutz 8, Schnittstellentest 7, Dropbox-Testseite 4, Schnittstelle 139, **Lebensmittelbestand in der App 58**, **Abweichungen 25 (neu)**, Abgleich 13, Nährwerte 24, Zeiträume und Health 21, Portionswerte 7, Wechsel und Last 20, Import 7, Sicherung und Bildschirmbreiten 36, Worker 3.

Neu u. a.: deutliche und geringe Abweichung samt Werten und Mengenbezug, Korrekturformular erst auf Wunsch, unverändert übernehmen (Werte, kein „geprüft“, Bestand unverändert), keine erneute Warnung, andere Person bewertet selbst, Abbrechen ohne Änderung, geänderte Angaben in neuer Ausgabe lösen neue Bewertung aus, Toleranzgrenzen, kJ-Verwechslung, fehlende Ballaststoffe, nicht berechenbare Fälle. Dazu aus dem ersten V59-Stand: Tippfehler, ae/ä, zusammengesetzte Wörter, Teiltreffer, Marke, Name = Barcode, Offline-Start, Einstellungen.

Messung synthetisch in Originalgröße (431.027): Barcode 1 Abruf, Suche 1–8 Abrufe, bis 125 KB, Rechenzeit unter 16 ms.

## 8. Gerätetests durch die Projektleitung

Testversion: siehe Link in der Nachricht (Tagebuch nur im V58-Testordner, Bestand nur lesend aus `gutessen-daten/`).

1. iPhone WLAN und Mobilfunk: zehn Alltagsprodukte per Name (zwei mit Tippfehler), zwei per Barcode.
2. Widerspruch: Tomaten Cremesuppe (4337256168939) → „Deutliche Abweichung“, Menge ändern, korrigieren oder abbrechen.
3. Geringe Abweichung: „cannellini“ → „Geringe Abweichung“ → unverändert übernehmen → nochmals öffnen: keine Warnung.
4. Andere Person wählen: Hinweis „für dich noch nicht bewertet“.
5. Flugmodus: App neu öffnen, gesuchtes Produkt erneut suchen.
6. iPad und Mac: Prüfansicht und Einstellungen ansehen.

## 9. Bekannte Einschränkungen

- Die Energieprüfung kennt Alkohol, Zuckeralkohole und organische Säuren nicht (nicht im Bestand). Höhere Angaben werden dann nur erklärt, nicht verrechnet.
- Erkennung geänderter Angaben: beim Öffnen des Lebensmittels zuverlässig; in der Suche nur anhand der Kurzzeile (Basis, kcal, Eiweiß, Zucker, Status).
- Tippfehler im zusammengesetzten Wort zugleich („tomatensupe“) finden eine ähnliche Schreibweise, nicht sicher das Gemeinte.
- Offline nur bereits geladene Teile; vollständig offline erst mit der späteren Paketstruktur.
- WebKit-Lauf und echte Geräte stehen aus.

## 10. Umstellung und Rückweg

**Vorher:** Auf jedem Gerät (Safari und Home-Bildschirm getrennt) in V57.3 „Jetzt abgleichen“, dann Einstellungen › Sicherung › „JSON exportieren“ und die Datei aufheben. Dropbox hebt zusätzlich frühere Versionen von naehrwerte.json auf.

**Umstellung:** main = V59. Geräte laden V59 beim nächsten Öffnen. Offene V57.3-Buchungen werden genau einmal übernommen. Zuerst ein Gerät öffnen und beide Personen kontrollieren, dann die übrigen.

**Kontrolle:** nach der Umstellung erneut „JSON exportieren“ und mit der Sicherung vergleichen (Anzahl Tage und Einträge je Person, eigene Lebensmittel, Profile).

**Rückweg zu V57.3:** Auf allen Geräten in V59 abgleichen (Statuszeile „gespeichert“). Dann main auf den Stand von `referenz-v57.3-22312f4` zurücksetzen (neuer Commit, keine Geschichte löschen). naehrwerte.json bleibt Format v2 und ist für V57.3 lesbar (Wechseltest „V57.3 liest bestätigte V58-Daten“). Das Gerätejournal von V59 liest V57.3 nicht: deshalb vorher abgleichen. Bewusst übernommene Abweichungen (`katAccept`) und der Lebensmittelbestand sind für V57.3 unsichtbar und stören nicht.
