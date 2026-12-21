# GutEssen V69 · Verbindliches Farbkonzept

21.12.2026 · Zweig `claude/project-thread-rhkro6` · Ausgang: V68 produktiv auf main `39027f6` · Rückweg: Zweig `referenz-v68-39027f6`

## Freigabe

Produktivfreigabe der Projektleitung vorab erteilt (21.12.2026), sofern alle Prüfungen bestanden sind. Erfüllt; kein Gerätetest erforderlich. Keine Datenumstellung.

## Änderung

Umsetzung nach [FARBKONZEPT.md](FARBKONZEPT.md):

- Feste Themenfarben für Symbole und Kürzel aller acht Nährwerte (zentral in `NUT_COLOR` und CSS-Variablen `--n-<k>`), im hellen Modus kontrastangepasst; weißer Zucker im hellen Modus auf kleiner Schieferfläche.
- Balkenfarben getrennt davon nach neuer Bewertung (80 %/100 %, Mindestziele umgekehrt, Flüssigkeit blau), zentral in `rateLevel`/`barColor`.
- Kein Grau mehr, auch bei ganz unbekannten Werten (dort „–“, leerer Balken, Symbol farbig).
- Einstellungen: Die fünfstufigen Ampelgrenzen-Felder sind durch die feste Regel ersetzt (nur Anzeige). Gespeicherte Grenzwerte bleiben in der Datei unverändert.
- Unverändert: Berechnungen, Ziele, Balkenlängen, Sollmarken, Daten und Synchronisation, Lebensmittelbestand, übrige Bedienung, „Kalorien unvollständig“.

Geänderte Dateien: `app.js`, `style.css`, `index.html`/`version.json` (69), neue Doku `FARBKONZEPT.md`. Tests: neue Gruppe 28, angepasst Smoke (Ampel), 24, 26, 27, 11, Gerätetest-Banner.

## Tests

`BROWSER=chromium node tests/run.cjs`: **alle 28 Gruppen bestanden** (Protokoll TESTLAUF-V69-chromium.txt), Smoke 37/37. Neu: Farbkonzept 91 Prüfungen – Grenzen genau bei 80 % und 100 % für alle Nährwerte, Flüssigkeit, vollständige, teilweise fehlende und ganz unbekannte Angaben in Übersicht und Analyse, Monatsbericht, tatsächlich berechnete Farben aller acht Zeilen in Übersicht und Analyse hell und dunkel, Einstellungen speichern ohne Datenänderung.

Sichtprüfung: Bildschirmfotos aller acht Zeilen hell und dunkel (v69-*.png) angesehen, alle Symbole und Kürzel lesbar. WebKit im Container nicht verfügbar.

## Rückweg

main auf `39027f6` (Zweig `referenz-v68-39027f6`) zurücksetzen, als neuer Commit.
