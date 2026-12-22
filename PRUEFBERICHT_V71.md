# GutEssen V71 – Sammelimport (Entwicklungsstand)
22.12.2026 · Basis: produktive V70, Commit 16376facd3132c5ceb1323279333e1f839fddf53.
**Keine Produktivfreigabe.**

## Umfang
- „Unsere Lebensmittel“ → „Mehrere Lebensmittel importieren“: Datei auswählen oder Text einfügen; strukturierte GutEssen-Import-1-Blöcke, max. 250.
- Vorschau mit Name, Marke, je-100-Einheit, acht Nährwerten und Portionen, Status neu/übersprungen/Fehler; gemeinsamer Bestätigungsknopf. Kein Speichern bei Fehler, geänderter Vorschau, fehlender Revision oder blockiertem Abgleich.
- Namens-/Markenabgleich (normalisiert), auch bei ausgeblendeter Anlage. Abweichende Dubletten im selben Import blockieren. Deterministische ID und rein anlegende normale food-Aufträge; gleichzeitig vorhandene Lebensmittel werden nicht überschrieben; keine neuen Tagebucheinträge.
- Ein atomarer lokaler Journal-Schreibvorgang für alle neuen Lebensmittel; keine Teilübernahme bei Schreibfehler. Bestehende CAS-Synchronisation und Journalformat erhalten. Alte Anwendungsstände kennen die neue insertOnly-Semantik nicht; insbesondere während offener Sammelaufträge kein Downgrade.
- Schätzwertzusatz im Namen, unbekannte Nährwerte null, Portionen exakt. Keine neuen Quellen-/Allergenfelder im Datenmodell; separate Quellen-/Allergendokumentation weiterhin verwenden.
- V70-Farb- und Bewertungslogik nicht geändert. Keine Produktivdatei, produktive Dropbox, Nutzerdaten oder main verändert.

## Verifiziert
- Alle 64 eingelesenen Basisdateien per Git-Blob-SHA geprüft.
- JavaScript-Syntax app.js, textimport.js und Testdatei bestanden.
- Privater Originalimport lokal gegen erwartete Werte: 27/27 Lebensmittel, 216/216 Nährwertfelder (5 unbekannte Werte), 27/27 Portionen; 27 Schätzwertnamen. Keine privaten Importdaten oder Auswahl im Repo.
- Synthetischer automatisierter Test `BATCH_UNIT_ONLY=1 node tests/29-sammelimport.test.cjs` bestanden: strukturierte Blöcke, 27er-Menge, Fehlerfälle, Größenlimit, BOM/CRLF, Dubletten, versteckte Lebensmittel, Konflikt-Replay/Parallel-Anlage, atomare Speicherung und simulierter Speicherfehler, geänderter Entwurf, blockierter Abgleich, Datenbestandsschutz.
- Bestehende browserfreie Gruppen 6, 7, 9, 15, 19 bestanden (62 Einzelprüfungen).
- Exakte V57.3-Referenz für Wechseltest heruntergeladen, Git-Blob-SHA geprüft.

## Offen / Freigabestopp
Browserprüfung ist hier technisch nicht ausführbar: Chromium-Startdatei vorhanden, ausführbare Browserdatei fehlt; Playwright-WebKit ebenfalls nicht installiert. Der neue Browserteil von Gruppe 29 sowie vollständige Regression (einschließlich Gruppe 17) sind daher nicht abgenommen. Keine Aussage über erfolgreiche Browser-/iPhone-Tests. Unabhängige Prüfung empfohlen:
1. Auf dem Entwicklungszweig `node tests/run.cjs` mit Playwright-WebKit und Chromium; vollständigen Prüfbericht und ggf. Korrekturen.
2. Insbesondere Gruppe 29 auf beiden Engines: Datei/Paste, Vorschau, Abbruch, Speicherfehler, CAS-Parallel-Anlage, Neustart, Wiederholimport.
3. Isolierter Geräteaufbau mit Testdaten für iPhone (kein Zugriff auf das produktive Tagebuch), iPhone-Bedienung sowie kontrollierter Wechsel-/Synchronisationstest auf zwei Profilen.
4. Erst nach bestandener gemeinsamer Abnahme durch Projektleitung und expliziter Freigabe auf main veröffentlichen. Danach tatsächlichen privaten Sammelimport ausführen.
