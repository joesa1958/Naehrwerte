# GutEssen V65 · Einheitliche Darstellung ohne Unvollständig-Hinweise und Sternchen

19.12.2026 · Zweig `claude/project-thread-mdfjle` · Ausgang: V64 produktiv auf main `108d413` · Rückweg: Zweig `referenz-v64-108d413`

## Freigabe

Produktivfreigabe der Projektleitung vorab erteilt (19.12.2026), sofern alle Anforderungen erfüllt und alle automatischen Prüfungen bestanden sind. Beides ist erfüllt; V65 steht auf main. Keine Datenumstellung.

## Änderung (nur Anzeige, überall einheitlich)

Die Vereinfachung aus V64 gilt jetzt zentral über `nutrientText` und `incomplete` (nutrition.js) für alle Ansichten: Tagesübersicht, Mini-Leiste, Mahlzeitsummen und Eintragszeilen, Analyse inkl. Quellenanzeige, Verlauf/Wochenschnitt, Monatsbericht, Ernährungsprotokoll (auch Druck/PDF), Vorschau „Danach“, Nährwertraster, Rezept, Foto, Mahlzeiten, „Wie gestern“, „Zuletzt gelöscht“.

- Hinweis „Unvollständig · … – unbekannt · * nur bekannte Anteile“ entfällt überall; damit auch der Platz dafür.
- Keine Sternchen mehr. Teilweise bekannte Werte zeigen die bekannte Summe, ganz unbekannte Werte bleiben „–“, nie 0.
- **Kalorienwarnung bleibt**: Fehlen Kalorienwerte, steht kurz „Kalorien unvollständig“ (Analyse, Verlauf, Berichte, Protokoll, Nährwertraster; Tageskarte wie bisher in der Fußzeile). „im Soll (nur prüfbare Tage)“ im Monatsbericht und „–“ bei der Wochenbilanz bleiben.
- Analyse › Flüssigkeit: statt des Satzes „Wassergehalt unvollständig · … ml getrunken“ steht der gewohnte Balken mit den bekannten Anteilen (unbekannte Anteile erscheinen nicht, also nie als 0).
- Unverändert: Balken, Farben (fehlende Werte grau), interaktive Quellenanzeige samt ihrem allgemeinen Hinweis, alle Berechnungen und die interne Behandlung fehlender Werte (missing/known).

Geänderte Dateien: `nutrition.js` (nur Anzeigefunktionen nutrientText, incomplete), `app.js` (Flüssigkeit in der Analyse, Versionsnummer), `index.html`/`version.json` (65), Tests 10, 13, 24 auf die neue Anzeige angepasst und um die Kalorienwarnung ergänzt, 11 und Gerätetest-Banner (Versionsnummer).

## Tests

`BROWSER=chromium node tests/run.cjs`: **25 Gruppen, alle bestanden** (Protokoll TESTLAUF-V65-chromium.txt). Fehlende Werte 20 (neu: Kalorienwarnung in Tageskarte, Analyse, Verlauf, Monatsbericht, Protokoll), A4-Berichte 19 (PDF ohne Hinweis, unbekannter Zucker als „–“), Tagesübersicht 9, alle übrigen Gruppen unverändert grün. WebKit im Container nicht verfügbar.

## Rückweg

main auf `108d413` (Zweig `referenz-v64-108d413`) zurücksetzen, als neuer Commit.
