# GutEssen · Farbkonzept (verbindlich seit V69, 21.12.2026)

Festgelegt von der Projektleitung. Zentral hinterlegt in `app.js` (`NUT_COLOR`, `RATE_COLOR`, `RATING`, `rateLevel`, `barColor`) und `style.css` (Variablen `--n-<k>`, Klassen `.nc-<k>`). Keine Ansicht darf eigene Farben dafür festlegen.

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

## 2. Bewertungsfarben der Balken

Getrennt von den Themenfarben. Der ganze gefüllte Balken trägt die Bewertungsfarbe (grün #6FB26A, orange #F0A35E, rot #E0675A).

- Kalorien, Fett, Kohlenhydrate, Zucker, Salz: bis einschließlich 80 % grün, über 80 % bis einschließlich 100 % orange, über 100 % rot.
- Eiweiß, Ballaststoffe: unter 80 % rot, ab 80 % bis unter 100 % orange, ab 100 % grün.
- Flüssigkeit: immer blau (#75BCE8).

Prozent = Wert / persönliches Ziel, auf 6 Nachkommastellen gerundet, damit genau 80 % und 100 % sicher greifen. Die früher einstellbaren Ampelgrenzen gelten nicht mehr; bereits gespeicherte Werte bleiben in der Datei unverändert.

## 3. Unvollständige Angaben

- Kein Grau wegen fehlender Einzelangaben; Bewertung der vorhandenen Mengen.
- Ganz unbekannte Werte: „–“ und leerer Balken; Symbol und Kürzel bleiben in der Themenfarbe.
- Keine Sternchen, keine Vollständigkeitshinweise. „Kalorien unvollständig“ bleibt.

## Geltungsbereich

Tagesübersicht, Analyse (Zeilen, Quellenliste, Überschriften), Vorschau „Danach“, Mini-Leiste, Verlauf, Monatsbericht (Farbpunkt = Bewertungsfarbe). Hell und dunkel. Unberührt: der kleine Zuckerstrich je Eintrag (eigene Stufen 5/10/20 %) und die Aufteilungsbalken (Zucker-, Kalorien-, Flüssigkeitsquellen).

Prüfung: `tests/28-farbkonzept.test.cjs`.
