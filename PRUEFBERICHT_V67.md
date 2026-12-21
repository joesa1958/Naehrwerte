# GutEssen V67 · Flüssigkeitsbilanz wieder blau

21.12.2026 · Zweig `claude/project-thread-rhkro6` · Ausgang: V66 produktiv auf main `5af5d7a` · Rückweg: Zweig `referenz-v66-5af5d7a`

## Freigabe

Produktivfreigabe der Projektleitung vorab erteilt (21.12.2026), sofern alle automatischen Prüfungen bestanden sind und keine bestehende Funktion beeinträchtigt ist. Beides ist erfüllt; kein Gerätetest erforderlich. Keine Datenumstellung.

## Änderung (nur Optik)

- Flüssigkeitsbalken immer im Blau der bisherigen Flüssigkeitsbilanz (`#8EC5E8`), auch wenn das Ziel erreicht ist (vorher grün) und auch bei unbekanntem Wassergehalt (vorher grau).
- Tropfensymbol immer im Blau der Getränke-Schnellwahltasten (`--blue-ink`: hell `#134E99`, dunkel `#A9C8F2`), ebenso das Kürzel H₂O in der Analyse.
- Gilt einheitlich in Tagesübersicht, Analyse (Zeile, Quellenliste, Überschrift „Flüssigkeit“), Monatsbericht (Farbpunkt).
- Unverändert: Balkenbreiten, Sollwertmarkierung, alle Berechnungen, interne Kennzeichnung fehlender Werte, Farben aller anderen Nährwerte (fehlend weiterhin grau). Keine Hinweise oder Sternchen.

Geänderte Dateien: `app.js` (barColor, fillColor, textColor, nIcon, Versionsnummer), `style.css` (`.fluidic`), `index.html`/`version.json` (67), Test 24 (Erwartung Flüssigkeitsfarbe), neuer Test 26, Test 11 und Gerätetest-Banner (Versionsnummer).

## Tests

`BROWSER=chromium node tests/run.cjs`: **alle Gruppen bestanden** (Protokoll TESTLAUF-V67-chromium.txt), inkl. Smoke-Tests (37/37). Neu: Flüssigkeit blau 13 (Balken blau bei fehlenden Werten und über Ziel, Tropfen = Farbe der Getränketasten im hellen und dunklen Modus, Breite unverändert, andere Farben unverändert). WebKit im Container nicht verfügbar.

## Rückweg

main auf `5af5d7a` (Zweig `referenz-v66-5af5d7a`) zurücksetzen, als neuer Commit.
