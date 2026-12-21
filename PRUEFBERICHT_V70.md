# GutEssen V70 · Differenzierte Bewertungslogik

21.12.2026 · Zweig `claude/project-thread-rhkro6` · Ausgang: V69 produktiv auf main `2455eea` · Rückweg: Zweig `referenz-v69-2455eea`

## Freigabe

Produktivfreigabe der Projektleitung vorab erteilt (21.12.2026), sofern alle Prüfungen bestanden sind. Erfüllt; kein Gerätetest erforderlich. Keine Datenumstellung.

## Änderung

Neue Bewertungsgrenzen der Balken nach [FARBKONZEPT.md](FARBKONZEPT.md), zentral in `RATE_RULES` (app.js):

- Kalorien, Fett, KH: bis 100 % grün, bis 105 % orange, darüber rot.
- Zucker: unter 70 % grün, bis 100 % orange, darüber rot.
- Salz: bis 80 % grün, bis 100 % orange, darüber rot.
- Eiweiß, Ballaststoffe: unter 50 % orange, bis unter 80 % gelb (#E4CB51), ab 80 % grün, nie rot.
- Flüssigkeit immer blau.

Themenfarben der Symbole und Kürzel unverändert (V69). Kein Grau; ganz unbekannt „–“ mit leerem Balken. Einstellungen zeigen den Regeltext, erzeugt aus denselben Regeln, mit dem Hinweis „keine medizinischen Grenzwerte“. Unverändert: Ziele, Berechnungen, Balkenlängen, Sollmarken, Daten und Synchronisation, Lebensmittelbestand, übrige Bedienung.

Geänderte Dateien: `app.js`, `index.html`/`version.json` (70), `FARBKONZEPT.md`. Tests: 28 (Grenzen), Smoke (Ampel), 26, 11, Gerätetest-Banner.

## Tests

`BROWSER=chromium node tests/run.cjs`: **alle 28 Gruppen bestanden** (Protokoll TESTLAUF-V70-chromium.txt), Smoke 37/37. Farbkonzept 92 Prüfungen: jede Grenze (50, 70, 80, 100, 105 %) knapp darunter, genau darauf und knapp darüber für alle acht Nährwerte, exakte Grenzen mit krummen Zielwerten, Gelb-Referenz, Regeltext, vollständige, teilweise fehlende und ganz unbekannte Angaben in Übersicht und Analyse, Monatsbericht, berechnete Farben aller acht Zeilen hell und dunkel, Einstellungen.

Sichtprüfung: Bildschirmfotos aller acht Zeilen hell und dunkel mit allen vier Bewertungsfarben angesehen. WebKit im Container nicht verfügbar.

## Rückweg

main auf `2455eea` (Zweig `referenz-v69-2455eea`) zurücksetzen, als neuer Commit.
