## Abschlusslauf am 18.12.2026

Geprüfter Git-Commit **02736a90903c7b5df3138c01902217a01ba1ca1f**. WebKit 26.5 **278/278**, Chromium 131.0.6778.0 **292/292**. Node 24.24.0, Playwright 1.62.1 und Testzeitzone Europe/Berlin. Die unveränderten Tests sind in der nachfolgenden historischen Tabelle aufgeschlüsselt. Neu oder erweitert sind folgende Gruppen.

| Datei | WebKit | Chromium | Inhalt |
|---|---:|---:|---|
| 8 | 36 | 36 | Zusätzlich falsches Passwort und beschädigter verschlüsselter Inhalt, Revision und lokale Ansicht bleiben identisch |
| 11 | 12 | 12 | Zusätzlich Profil, Ziele, eigene Produkte, Zuordnungen, Gewicht und Pausen über den Wechsel vergleichen |
| 12 | 12 | 12 | Druckausblendung des echten Testbanners |
| 13 | 5 | 19 | Vier Drucklayouts. Chromium erzeugt echte A4-PDFs. Poppler prüft Seitentext, letzte Spalte, Schnitt und Eintragsnamen |
| 14 | 8 | 8 | Acht ungerundete Werte im gespeicherten Testeintrag, Profileingaben, unbekannte Felder und Speicherfehler |
| 15 und 16 | 11 | 11 | Zulässige Dropbox-Pfade, gesperrte Fremdpfade sowie Browser-Anmeldung und Buchung mit simulierten API-Antworten |

[WebKit-Protokoll](prueflauf/2026-12-18-webkit.txt) · [Chromium-Protokoll](prueflauf/2026-12-18-chromium.txt). Zum Wiederholen den unten beschriebenen Teststarter verwenden. Chromium benötigt zusätzlich pdftotext aus Poppler im Suchpfad. Die letzte Version aller Programm- und Testdateien wurde mit den Git-Objekten des Entwicklungszweigs verglichen. Die bekannten drei unveränderten PNG-Symbole wurden auch hier nicht auf Gerätequalität geprüft.

| PDF-Fall mit 125 % Bildschirmschrift | A4-Seiten nach Korrektur |
|---|---:|
| Januar mit einem belegten Tag | 1 |
| Vollständiger Januar mit 31 belegten Tagen | 1 |
| Ein Tag mit einer Buchung | 1 |
| 31 Tage mit 180 Buchungen | 7 |

Auf jeder PDF-Seite ist Tabelleninhalt vorhanden. Rechts außen sind die Überschriften der Flüssigkeits- bzw. Salzspalte extrahierbar. Der Schnitt erscheint auf der letzten Seite. Alle 180 benannten Positionen sind im langen Protokoll nachweisbar. Ein WebKit-Druckmedientest prüft die Layoutregeln je Fall. Das tatsächlich vom Mac erzeugte PDF nach der Korrektur steht noch aus.

Die Lastprobe mit 21.900 synthetischen Buchungen ergab einen identischen JSON-Rundlauf. Sie misst Serialisierung und Validierung, keine mehrjährige reale Safari-Sitzung. Bereits geprüfte Revisionskonflikte, wiederholte Uploadantworten, Netzausfall und Sitzungsablauf liefen erneut. Beim Versionswechsel wurde die unveränderte app.js von V57.3 über ihren Git-Hash identifiziert.

**Reale Dropbox-Schnittstelle** · Über den autorisierten Connector wurden künstliches Tagebuch und Health-Text hochgeladen, in der Testablage gefunden und im separaten Prüfverzeichnis gelesen. Die vom Dienst gelieferten Dropbox-Inhaltshashes stimmen mit den lokalen Dateien überein, auch für den vorbereiteten App-Testordner. Der Browserpfad zur echten API wurde mit Attrappen für Konto und Dateioperationen geprüft. Eine persönliche PKCE-Anmeldung und gleichzeitiger Betrieb realer Geräte wurden hier nicht ausgeführt. Tatsächlicher Zugriff auf Apple Health und produktive Ernährungsdaten fand nicht statt.

---

# GutEssen V58 · Abschließender technischer Prüfbericht

17.12.2026 · [5722cec](https://github.com/joesa1958/Naehrwerte/commit/5722ceca4f011b5a5c748580bfe969b47ea030ff) · Programm und Tests im Commit 5722ceca4f011b5a5c748580bfe969b47ea030ff. Ausgang 848b697331fbcf75fa147a137f09ffc16a34779b. Alle lokal geprüften Quell- und Testdateien mit den Git-Objekten des Entwicklungszweigs abgeglichen. Die drei PNG-App-Symbole wurden nicht lokal geprüft. Sie sind im Repository unverändert.

**Zwei vollständige Läufe mit jeweils 250 bestandenen Prüfungen, kein Fehler und kein übersprungener Test.** Davon jeweils 194 Browserprüfungen und 56 browserunabhängige Prüfungen. Die Wiederholungen sind keine 500 verschiedenen Fälle. Protokolle für [WebKit](prueflauf/webkit.txt) und [Chromium](prueflauf/chromium.txt).

| Testdatei bzw. Bereich | WebKit 26.5 | Chromium 131.0.6778.0 |
|---|---:|---:|
| openai-integration · lokale Antworten | 20 | 20 |
| smoke · Oberfläche und Kontrollrechnungen | 37 | 37 |
| recipe-portions · einzelne Assertions | 6 | 6 |
| 1 · Speicher und Konto | 17 | 17 |
| 2 · Abgleich | 13 | 13 |
| 3 · Rechnen und Quellen | 24 | 24 |
| 4 · Zeiträume, Health und Status | 21 | 21 |
| 5 · Rezeptübernahme | 7 | 7 |
| 6 · Version, Aufträge und Last | 20 | 20 |
| 7 · geführter Import mit Ersatzdiensten | 7 | 7 |
| 8 · Download, Rücksicherung und 27 Ansichtsprüfungen | 34 | 34 |
| 9 · Worker-Fehlerantworten | 3 | 3 |
| 10 · unbekannte Werte und Auswertungen | 19 | 19 |
| 11 · tatsächlicher Wechsel der Programmdatei | 11 | 11 |
| 12 · isolierte Testfassung | 11 | 11 |
| **Summe** | **250** | **250** |

## Was tatsächlich ausgeführt wurde

Node 24.24.0, Playwright 1.62.1, Linux, Europe/Berlin. WebKit lief im kopflosen Modus ohne GTK-Oberfläche. Die Prüfung der GTK-Bibliotheken wurde beim Start übersprungen. Für Chromium kam nach fehlgeschlagenem Download des Standardbrowsers der ausführbare Headless-Browser aus @sparticuz/chromium 131 zum Einsatz. Kein physisches Apple-Gerät. 390, 820 und 1.440 Pixel bedeuten Fensterbreiten. Der Test prüft die jeweilige Route, den Hauptinhalt und horizontales Überlaufen. Kein pixelgenauer Nachweis.

Nach jeder Korrekturrunde wurden beide Gesamtläufe neu gestartet. Frühere Läufe stoppten unter anderem am blockierten Passwortdialog, einer falschen Testadresse der Lebensmittelliste und beim Ausbau der Kennzeichnung an einem Namenskonflikt in der Tagesansicht und einem fehlerhaften Verweis im Verlauf. Diese Ursachen wurden beseitigt. Die Wechselprüfung wartet vor Seitenwechseln auf die simulierten Health-Antworten. Die Kennzeichnung der Geräteprüfung wird anhand des sichtbaren Banners geprüft. Ausschließlich die letzten vollständigen Läufe zählen oben.

**Sicherung** – Reales Web Crypto im Browser, Passwortdialog, Dateidownload ohne sichtbare Profilkennung, entschlüsselte Gegenkopie nach einer Zwischenbuchung, Rückimport und Vergleich des gesamten JSON-Inhalts vor und nach erneutem Laden. Manipulierte Sicherung und anderes Konto abgewiesen. Die Auswahl der Datei wurde mit Playwright vorgenommen. Dropbox war simuliert.

**Versionswechsel** – tests/11-switch.test.cjs verifiziert die Git-Objektkennung von app.js aus 22312f42c7e4744d3937c5d8016028bdda3ee5fd. Im isolierten Browser lädt die Testseite nacheinander die alten und neuen Programmdateien. Ein Auftrag aus V57.3 übersteht zwei V58-Starts mit unterbrochener simulierter Dropbox-Verbindung. Eine unabhängige Änderung im entfernten Stand bleibt bestehen. Profil B und zusätzliche unbekannte Felder bleiben gleich. Nach einer synchronisierten V58-Buchung liest V57.3 den vollständigen Stand. Eine weitere Buchung in V57.3 kommt wieder bei V58 an. Bei anschließend abweichender alter Warteschlange bleibt der Start gesperrt. Kein Test eines realen App-Cachewechsels oder einer kompletten alten Installation.

**Grenze des Rückwegs** – V57.3 kennt das neue lokale Journal nicht und entfernt beim Normalisieren das alte Profilfeld goals. Die bisherige Version kann unbekannte Nährwerte als 0 darstellen. Deshalb ist die erfolgreiche Rundreise des Testbestands kein Nachweis verlustfreier Rückwärtskompatibilität für beliebige historische Felder. Bei solchen Feldern keine Rückkehr zum alten Schreibbetrieb ohne Feldvergleich und zusätzliche Sicherung.

**Last** – JSON-Rundlauf mit 4.380, 13.140 und 21.900 synthetischen Einträgen über ein, drei und fünf Testjahre in beiden Prozessen identisch. Das größte Beispiel hatte 1.992.119 Zeichen. Gemessen wurden 59 und 65 ms im jeweiligen Node-Prozess. Kein Maß für die Speicherkapazität oder Geschwindigkeit auf einem iPhone.

**Gerätefassung** – Statische Dateien über tests/device-build.cjs erzeugt. Getrennter Speicher, lokale Testantworten, ausgehende Verbindungen im Dokument auf die eigene Herkunft beschränkt. Keine produktive Dropbox, keine kostenpflichtige Analyse. Profilwechsel, künstliche Foto- und Barcodeantwort, Speichern und Zurücksetzen im isolierten Browser geprüft. Kein externer Dienstaufruf in diesen Fällen. Der Testbuild ist nach erneutem Erzeugen dateigleich mit dem separat bereitgestellten privaten Stand 0ed10006c098f7c522b80177884432ec24b3f1d0. Zugriff laut Hosting-Dienst nur für den Inhaber. Der persönliche Zugang bleibt außerhalb dieses Repositorys. Keine Prüfung einer angemeldeten Safari-Sitzung am bereitgestellten Standort.

## Reproduktion

Vollständige Git-Arbeitskopie einschließlich des V57.3-Commits verwenden. Keine produktiven Profile laden. Bei fehlender Git-Historie kann V57_APP auf die unveränderte app.js von V57.3 zeigen. Der Test prüft deren Hash vor Ausführung. In einer frischen Arbeitskopie mit vollständigen Browserabhängigkeiten genügen folgende Befehle.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install webkit chromium
BROWSER=webkit node tests/run.cjs
BROWSER=chromium node tests/run.cjs
```

Alternativ CHROMIUM_PATH auf den vorhandenen Browser setzen. Die Protokolle enthalten die abschließende Erfolgsmeldung der aufrufenden Shell. Testdaten, Revisionsantworten, Geräteabweichung, Fehlerzustände und Anbieterantworten sind synthetisch. Geprüft wurde der lokal gespeicherte Worker-Quelltext mit Ersatzantworten. Keine Produktivsysteme, privaten Dateien oder kostenpflichtigen KI-Aufrufe verwendet.

**Empfehlung** – Für die praktische Prüfung geeignet. Gemeinsame Geräteabnahme, getrennte Integrationsprüfung und ausdrückliche Entscheidung stehen aus. Siehe [Befunde](QUALITAETSPRUEFUNG.md) und [Umstiegsplan](FREIGABEPRUEFUNG.md).

---

## Archiv · frühere Dokumentation vor dem abschließenden Gesamtlauf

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
