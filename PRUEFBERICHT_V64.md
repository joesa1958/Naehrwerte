# GutEssen V64 · Kompaktere Tagesübersicht

19.12.2026 · Zweig `claude/project-thread-mdfjle` · Ausgang: V63 produktiv auf main `5dbb973` · Rückweg: Zweig `referenz-v63-5dbb973`

## Freigabe

Die Projektleitung hat am 19.12.2026 die Veröffentlichung nach grünen Tests vorab freigegeben („Kannst du auch gleich veröffentlichen“). V64 steht auf main. Keine Datenumstellung.

## Änderung (nur Anzeige, nur Tagesübersicht)

- Der Hinweis „Unvollständig · … – unbekannt · * nur bekannte Anteile“ ist aus der Tageskarte entfernt. Die Karte wird dadurch um diese Zeilen kürzer.
- Keine Sternchen mehr in der Tageskarte, auch nicht in der Flüssigkeitsbilanz und in der Vorlesehilfe. Teilweise bekannte Werte zeigen die bekannte Summe. Ganz unbekannte Werte bleiben „–“, nie 0.
- Balkenfarben unverändert (fehlende Werte weiter grau). Die Fußzeile „Kalorien unvollständig“ statt „noch … kcal“ bleibt, damit kein falscher Rest genannt wird.
- Unverändert: Rechnung, interne Behandlung fehlender Werte, Kennzeichnung mit Hinweis und Sternchen in Analyse, Verlauf, Berichten, Protokoll, Vorschau und Detailansichten, ebenso die Mini-Leiste auf den Unterseiten.

Geänderte Dateien: `app.js` (homeCard, Versionsnummer), `index.html`/`version.json` (64), `tests/10-missing.test.cjs` (Tagesübersicht ohne Hinweis erwartet), `tests/24-tagesuebersicht.test.cjs` (neu, 9 Prüfungen), `tests/11-switch.test.cjs`, `tests/katalog-geraetetest.cjs` (Versionsnummer).

## Tests

`BROWSER=chromium node tests/run.cjs`: **25 Gruppen, alle bestanden**, neu „Tagesübersicht kompakt“ 9: kein Hinweis, keine Sternchen, Flüssigkeitsbilanz mit bekannten Anteilen, fehlende Werte intern weiter fehlend, Balkenfarben identisch, Analyse behält Kennzeichnung, ganz Unbekanntes bleibt „–“, Karte messbar niedriger. WebKit im Container nicht verfügbar.

## Rückweg

main auf `5dbb973` (Zweig `referenz-v63-5dbb973`) zurücksetzen, als neuer Commit.
