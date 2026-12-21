# GutEssen · Farbkonzept (verbindlich seit V69, Bewertung seit V70, 21.12.2026)

Festgelegt von der Projektleitung. Zentral hinterlegt in `app.js` (`NUT_COLOR`, `RATE_COLOR`, `RATE_RULES`, `rateLevel`, `barColor`, `rateRulesText` für die Einstellungen) und `style.css` (Variablen `--n-<k>`, Klassen `.nc-<k>`). Keine Ansicht darf eigene Farben dafür festlegen.

## 1. Themenfarben für Symbol und Kürzel

Immer gleich, unabhängig von Zielerreichung und Vollständigkeit. Symbol und Kürzel tragen dieselbe Farbe. Symbolformen unverändert.

| Nährwert | Farbe | Referenz (dunkler Modus) | heller Modus (Kontrast) |
|---|---|---|---|
| Kalorien | Orange | #EF914B | #E5803A |
| Fett | Helles Buttergelb | #F5D98C | #D9B44E |
| Kohlenhydrate | Gelb | #EAD64D | #C4AE22 |
| Zucker | Weiß | #F5F5F5 | #F5F5F5 auf Schieferfläche #6B7380 |
| Ballaststoffe | Braun | #AD7950 | #AD7950 |
| Eiweiß | Lachsrot | #DB8984 | #D27B76 |
| Salz | Grau | #9CA3AF | #8C94A1 |
| Flüssigkeit | Blau | #75BCE8 | #4FA8DE |

## 2. Bewertungsfarben der Balken (V70)

Getrennt von den Themenfarben. Der ganze gefüllte Balken trägt eine einheitliche Bewertungsfarbe: grün #6FB26A, gelb #E4CB51, orange #F0A35E, rot #E0675A. Die Grenzen dienen der alltagstauglichen Orientierung und sind keine medizinischen Grenzwerte.

| Nährwert | Grün | Gelb | Orange | Rot |
|---|---|---|---|---|
| Kalorien, Fett, Kohlenhydrate | bis einschließlich 100 % | – | über 100 % bis einschließlich 105 % | über 105 % |
| Zucker | unter 70 % | – | ab 70 % bis einschließlich 100 % | über 100 % |
| Salz | bis einschließlich 80 % | – | über 80 % bis einschließlich 100 % | über 100 % |
| Eiweiß, Ballaststoffe | ab 80 % (auch über dem Ziel) | ab 50 % bis unter 80 % | unter 50 % | nie |
| Flüssigkeit | immer blau #75BCE8 | | | |

Prozent = Wert / persönliches Ziel, auf 6 Nachkommastellen gerundet, damit genaue Grenzwerte sicher greifen. Die Einstellungen zeigen den Regeltext, erzeugt aus denselben Regeln. Die früher einstellbaren Ampelgrenzen gelten nicht mehr; bereits gespeicherte Werte bleiben in der Datei unverändert.

## 3. Unvollständige Angaben

- Kein Grau wegen fehlender Einzelangaben; Bewertung der vorhandenen Mengen.
- Ganz unbekannte Werte: „–“ und leerer Balken; Symbol und Kürzel bleiben in der Themenfarbe.
- Keine Sternchen, keine Vollständigkeitshinweise. „Kalorien unvollständig“ bleibt.

## Geltungsbereich

Tagesübersicht, Analyse (Zeilen, Quellenliste, Überschriften), Vorschau „Danach“, Mini-Leiste, Verlauf, Monatsbericht (Farbpunkt = Bewertungsfarbe). Hell und dunkel. Unberührt: der kleine Zuckerstrich je Eintrag (eigene Stufen 5/10/20 %) und die Aufteilungsbalken (Zucker-, Kalorien-, Flüssigkeitsquellen).

Prüfung: `tests/28-farbkonzept.test.cjs`.
