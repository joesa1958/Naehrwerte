# GutEssen V68 · Einheitliche Farben aller Nährwertbalken

21.12.2026 · Zweig `claude/project-thread-rhkro6` · Ausgang: V67 produktiv auf main `5fb1a69` · Rückweg: Zweig `referenz-v67-5fb1a69`

## Freigabe

Produktivfreigabe der Projektleitung vorab erteilt (21.12.2026), sofern alle automatischen Prüfungen bestanden sind und keine bestehende Funktion beeinträchtigt ist. Beides ist erfüllt; kein Gerätetest erforderlich. Keine Datenumstellung.

## Änderung (nur Optik)

- Fehlen bei einem Nährwert nur einzelne Angaben, wird Balken und Symbol nicht mehr grau gefärbt, sondern mit der regulären Farblogik auf die bekannte Summe (Obergrenzen grün/gelb/orange/rot/dunkelrot, Mindestwerte neutral bis erreicht = grün).
- Flüssigkeit bleibt immer blau (V67).
- Gilt einheitlich in Tagesübersicht, Analyse (Balken, Symbol, Kürzel) und Monatsbericht (Farbpunkt). Mini-Leiste, Vorschau „Danach“ und Verlauf nutzten die reguläre Farbe schon vorher.
- Ganz unbekannte Werte bleiben „–“ mit leerem Balken (Breite 0) und neutralem Symbol bzw. leerem Punkt im Bericht, damit kein unbekannter Wert als „im grünen Bereich“ erscheint.
- Unverändert: Balkenhintergründe, Sollwertmarkierungen, Balkenbreiten, Berechnungen, interne Behandlung fehlender Werte, Warnung „Kalorien unvollständig“. Keine Hinweise, keine Sternchen.

Geänderte Dateien: `app.js` (fillColor, unknownAll, Monatsbericht-Punkt, Versionsnummer), `index.html`/`version.json` (68), Test 24 und 26 (Erwartung angepasst), neuer Test 27, Test 11 und Gerätetest-Banner (Versionsnummer).

## Tests

`BROWSER=chromium node tests/run.cjs`: **alle Gruppen bestanden** (Protokoll TESTLAUF-V68-chromium.txt), inkl. Smoke-Tests (37/37). Neu: Farben einheitlich 25 (Teilwerte in Übersicht und Analyse mit regulärer Farbe und unveränderter Breite, Zucker über Ziel rot trotz Lücke, Ballaststoffe erreicht grün, Flüssigkeit blau, keine grauen Balken, Kalorienwarnung bleibt, ganz unbekannt „–“, Monatsbericht, hell und dunkel). WebKit im Container nicht verfügbar.

## Rückweg

main auf `5fb1a69` (Zweig `referenz-v67-5fb1a69`) zurücksetzen, als neuer Commit.
