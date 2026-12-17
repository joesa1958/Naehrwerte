# GutEssen V58 · Testbericht vom 17.12.2026

**Kein vollständiger grüner Lauf für dbbcda7.** Die lokale Ausführungsumgebung fiel beim Neustart aus. Ein begonnener Abschlusslauf ist ohne Endprotokoll nicht gewertet. Inzwischen enthält der Zweig auch die Rezeptübernahme. Frühere Ergebnisse gelten für die jeweils genannten Stände.

## Stufenweise Wiederholungen

| Code | Umfang einschließlich vorheriger Stufen | Ergebnis |
|---|---|---|
| f427fea | 20 Integration, 37 übertragene Bedienprüfungen | 57/57 |
| c0cd65c | zusätzlich 17 Speicher und Kontowechsel | 74/74 |
| 1cdc21c | zusätzlich 13 Abgleich | 87/87 |
| f14ea22 | zusätzlich 24 Rechenkern, Produkte und Rezepte | 111/111 |
| f237a52 | zusätzlich 21 Kalender, Health und Trinkstatus | 132/132 |
| Rezept-Ergänzung laut vorhandenem Protokoll ce5d2a1 | Chromium 131 mit sieben zusätzlichen Prüfungen | 139/139, hier nicht erneut ausgeführt |

Die ersten Stufen nutzten Node und Playwright mit WebKit. Für die Ausgangsmessung wurde der Health-Import der synthetischen Profile nach dem Laden angestoßen. Ab Stufe 1 erledigt dies der Programmstart. Ein Prüfschritt ist jeweils eine gezählte Bedingung, keine vollständige Nutzersitzung.

## Erneut auf dem aus GitHub gelesenen Code dbbcda7

56 von 56 Einzelprüfungen bestanden. Ausführung im JavaScript-Laufzeitsystem V8 mit einem Adapter für Dateizugriff und Testausgaben. Keine Ausführung des gesamten Node- oder Browserprogramms. Die Zahlen überschneiden sich mit den früheren Läufen und dürfen nicht addiert werden.

| Datei in tests/ | Anzahl | Tatsächlich geprüft |
|---|---:|---|
| openai-integration.cjs | 20 | Syntax, Rechenwege der Fotoanalyse, simulierte Antworten und Eingabeschutz |
| recipe-portions.cjs | 6 | Faktor 1,5, Filtrat, überholte Rezeptbasis, unvollständige Werte, Null und unendliche Menge |
| 6-release.test.cjs | 20 | Journal und Konfliktfunktionen aus dem Programm, simulierter Speicher, ungültige Aufträge, Profiltrennung, Last, Versionsmarker und Beschriftungen |
| 7-restore.test.cjs | 7 | Tatsächliche Importfunktion mit JSON. Dialoge, Download, Speicherung und Cloud simuliert. Offene Änderungen, fehlende Kontobindung, falsche Struktur, fremde Profile, neue Revision, Abbruch und erfolgreicher Import |
| 9-worker.test.cjs | 3 | HTTP 429, unvollständige und inhaltlich ungültige Antwort. HTTP-Umgebung, Prüfsummenfunktion und Anbieter simuliert. Kein Nachweis der Authentifizierung. |

Bei 365 Tagen pro Testjahr, zwei Profilen und sechs Einträgen pro Tag blieben nach Lesen, Prüfen und erneutem Serialisieren alle JSON-Inhalte gleich. Letzte Einzelmessung in V8, ohne Oberfläche, Speicherquoten oder Netzwerk.

| Jahre | Einträge | JSON-Zeichen | Zeit |
|---:|---:|---:|---:|
| 1 | 4.380 | 396.659 | 13 ms |
| 3 | 13.140 | 1.190.579 | 41 ms |
| 5 | 21.900 | 1.992.119 | 73 ms |

Die Zeiten sind keine Prognose für Safari. Die Verschlüsselung wurde in Stufe 1 mit realem Web Crypto und Testdaten einschließlich falschem Konto und beschädigter Datei geprüft. Für die endgültige Fassung ist der Download mit Gegenkopie und Rückimport in 8-acceptance.test.cjs erneut zu prüfen. Der dortige Vergleich auf neun Ansichten und drei Bildschirmbreiten erkennt horizontales Überlaufen, keine verdeckten Einzelfelder.

## Reproduktion des vollständigen Laufs

In einer frischen Arbeitskopie von entwicklung-v58 in einem isolierten Verzeichnis mit Node 24, npm und freiem lokalem Port 8767 ausführen. Die Installation benötigt Netzwerk für die Testwerkzeuge. Kein privates Browserprofil einbinden.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install webkit
node tests/run.cjs
```

Der Starter setzt Europe/Berlin, führt Integration, Smoke-Test, Portionsrechnung und alle nummerierten Testdateien aus und bricht beim ersten fehlgeschlagenen Prozess ab. Den letzten Lauf einschließlich Commit, Browserstand und Ausgabe aufbewahren. WebKit muss mit seinen Systembibliotheken vorhanden sein. Für Einzelprüfungen zum Beispiel `node tests/6-release.test.cjs` oder `node tests/8-acceptance.test.cjs` verwenden.

**Prüfgrenzen.** Nur synthetische Daten. Dropbox, Fotoanalyse, externe Produktsuche und Kurzbefehlsdateien sind Testnachbildungen. Kontoautorisierung, reale Dateirevisionen, Funkabbrüche, Betriebssystemberechtigungen, Kurzbefehlsausführung, Kamera, Ausdruck, Gerätewechsel und realer Altbestand sind nicht nachgewiesen. Versionsvergleich und fehlender direkter HealthKit-Schreibweg wurden anhand des Codes geprüft. Kein produktiver Worker, kein kostenpflichtiger Aufruf und keine produktive Wiederherstellung.
