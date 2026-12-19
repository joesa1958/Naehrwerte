# GutEssen V63 · Fehlerbehebung Einstellungen › Lebensmittelbestand

19.12.2026 · Zweig `claude/project-thread-mdfjle` · Ausgang: V62 produktiv auf main `ebd4bc3` · Rückweg V62: main `ebd4bc3`

## Freigabe

Am 19.12.2026 hat die Projektleitung V63 nach dem Gerätetest freigegeben („Passt“). V63 steht ohne `pruefung/` auf main. Der Rückweg-Zweig `referenz-v62-ebd4bc3` ist angelegt. Persönliche Daten und Einträge liegen unverändert in der Dropbox; V63 braucht keine Datenumstellung.

## Ergebnis und Empfehlung

**Freigabe von V63 empfohlen, sobald der kurze Gerätetest (Abschnitt 5) ohne Befund ist.** Reine Fehlerbehebung, keine neue Funktion. Alle 24 automatischen Prüfgruppen sind unter Chromium grün, davon die neue Gruppe „Bestand prüfen und ausschalten“ mit 17 Prüfungen. Datenformat und Tagebuch unverändert.

## 1. Befund und Ursache (V62)

**„Auf neuen Stand prüfen“ arbeitete technisch, zeigte aber nichts an.** Der Tipp las `current.json` in Dropbox neu und hätte eine neue Ausgabe übernommen. Sichtbar war davon nichts:

1. **Kein Beginn:** Während der Prüfung blieb der Zustand absichtlich „bereit“ (damit die Suche weiterläuft). Die Anzeige blieb deshalb gleich, kein „Wird geprüft“.
2. **Kein Ergebnis:** Bei gleichem Stand änderte sich nur die Uhrzeit hinter „zuletzt geprüft“, und die nur auf die Minute. Innerhalb derselben Minute änderte sich gar nichts.
3. **Fehler verschluckt:** Schlug die Prüfung fehl (z. B. keine Verbindung), blieb die alte Ausgabe aktiv. Der Fehler wurde gespeichert, aber nicht angezeigt, solange der Bestand bereit war.

Nachweis: Der neue Test 23 läuft mit dem V62-Stand von `katalog.js` gleich beim ersten Prüfschritt in die Zeitüberschreitung (keine Rückmeldung), mit V63 vollständig durch.

**„Ausschalten“ funktionierte** (Anzeige „Ausgeschaltet…“, Taste „Einschalten“, Suche wie V58). Zwei Schwächen: keine kurze Bestätigung, und eine noch laufende Prüfung konnte nach dem Aus- und wieder Einschalten den Zustand nachträglich setzen.

## 2. Behebung

| Punkt | V63 |
|---|---|
| Beginn | Sofort Meldung mit Ladekreis „Prüfe auf neuen Stand …“, Taste zeigt „Wird geprüft …“ und ist gesperrt. |
| Ergebnis gleich | „22:47:12 · Kein neuer Stand. 2026-12-18.2 ist aktuell.“ plus kurzer Hinweis unten. |
| Ergebnis neu | „Neuer Stand X übernommen (vorher Y).“ Stand und Anzahl oben wechseln, Suchergebnisse werden neu geholt. |
| Fehler | „Prüfung fehlgeschlagen: <Grund>. Weiter gilt Stand Y.“ (rot). Auch die Statuszeile zeigt „letzte Prüfung fehlgeschlagen“, bis eine Prüfung wieder klappt. |
| Doppeltes Tippen | Nur eine Prüfung (getestet: genau ein Abruf von current.json). |
| Ausschalten / Einschalten | Kurzer Hinweis „Lebensmittelbestand ausgeschaltet/eingeschaltet“. Eine laufende Prüfung wird verworfen und kann den Schalter nicht mehr überschreiben (getestet). |

Die Meldung ist als Statusbereich ausgezeichnet (VoiceOver liest sie vor).

## 2a. Geänderte Dateien

`katalog.js` (Prüfung mit Rückmeldung, Schutz beim Ausschalten), `style.css` (Meldungsfeld), `app.js`/`index.html`/`version.json` (nur Versionsnummer 63), `tests/23-bestand-pruefen.test.cjs` (neu), `tests/11-switch.test.cjs` (Serverversion 63), `tests/katalog-geraetetest.cjs` (Banner „V63 · TEST“). `fooddb.js`, `journal.js`, `nutrition.js`, Worker unverändert. Hinweis: Wie jede kurze Meldung ersetzt auch diese einen gerade offenen „Rückgängig“-Hinweis; „Zuletzt gelöscht“ in den Einstellungen bleibt davon unberührt.

## 3. Automatische Tests (19.12.)

`BROWSER=chromium node tests/run.cjs`: **24 Gruppen, alle bestanden**, darunter Lebensmittelbestand in der App 58, Wiederherstellen 43, Duplizieren 56, Wie gestern 25 unverändert, **Bestand prüfen und ausschalten 17 (neu)**. Geprüft werden Beginn, gleicher Stand, neuer Stand, Fehler ohne Verbindung, Rückkehr nach Fehler, Doppeltipp, Ausschalten während laufender Prüfung, Einschalten, Tagebuch unverändert. WebKit ist im Container nicht installierbar; der iPhone-Test ersetzt diesen Nachweis.

## 4. Umstellung und Rückweg

**Umstellung** (erst nach ausdrücklicher Freigabe): V63 ohne `pruefung/` nach main, Rückweg-Zweig `referenz-v62-ebd4bc3` anlegen. Keine Datenumstellung.
**Rückweg zu V62:** main auf `ebd4bc3` zurücksetzen (neuer Commit).

## 5. Gerätetest durch die Projektleitung

Testversion: Link in der Nachricht, oben „V63 · TEST“, Tagebuch nur im Testordner, Bestand nur lesend.

1. Einstellungen › Lebensmittelbestand: „Auf neuen Stand prüfen“ antippen. Kurz „Prüfe auf neuen Stand …“, dann „Kein neuer Stand. 2026-12-18.2 ist aktuell.“ mit Uhrzeit.
2. Flugmodus an, erneut antippen: rote Meldung „Prüfung fehlgeschlagen …“, Stand bleibt. Flugmodus aus, erneut: wieder normal.
3. „Ausschalten“: Hinweis unten, Text „Ausgeschaltet“, Taste „Einschalten“. „Einschalten“: kurz „Wird geprüft …“, dann wieder Stand.
