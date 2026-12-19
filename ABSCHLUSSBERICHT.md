# GutEssen V58 · Abschluss der Fehlerbehebung am 18.12.2026

**Empfehlung** · Für die abschließende Geräte- und Schnittstellenabnahme geeignet. Den produktiven Wechsel erst nach deren Ergebnis und ausdrücklicher Freigabe durchführen.

| Stand | Git-Commit |
|---|---|
| Geprüfter Programmcode und Tests im Entwicklungszweig | 02736a90903c7b5df3138c01902217a01ba1ca1f |
| Vorher geprüfte V58 | 5722ceca4f011b5a5c748580bfe969b47ea030ff |
| Produktive V57.3 auf main | 22312f42c7e4744d3937c5d8016028bdda3ee5fd |
| Bereitgestellte private Testfassung im separaten Hosting-Repository | e3ec21247c8ce4747d8a95f8eb191388f86f2330 |

Die korrigierte Druckgestaltung liefert unter Chromium für einen dünn belegten und einen vollständigen Monat je eine A4-Seite. Das lange Protokoll enthält auf sieben Seiten alle 180 Einträge. Zusätzlich wurden der Erhalt präziser Profilwerte, unbekannter Zielfelder und die Profilwahl bei Speicherfehlern korrigiert. Acht gespeicherte Nährwerte stimmen nach unverändertem Bearbeiten exakt überein. Falsches Passwort und beschädigte Datei führen im Browsertest zu keiner Änderung der lokalen Ansicht oder der simulierten Dropbox-Revision.

## Belege

**Automatisiert** · 278/278 in WebKit 26.5 und 292/292 in Chromium 131. Der Unterschied sind 14 Prüfungen an tatsächlich erzeugten PDF-Dateien. Die früheren neun kritischen und zwölf wesentlichen Befunde sind mit ihrer Bewertung erhalten. Die Programmänderungen betreffen Druck, Profil und die getrennte Prüfumgebung. Die Schnittstelle für spätere Produktdaten, die fachliche Zuckerregel und das Tagebuchformat bestehen fort. [Testbericht](TESTBERICHT.md) · [Befundmatrix](QUALITAETSPRUEFUNG.md)

**Praktisch am Mac am 17.12.** · Laut gemeinsamer Abnahme mit Screenshots, Dateien und Bestätigung erfolgreich: Flüssigkeitserfassung und Neuberechnung, Personentrennung, Mengenänderung und Nährwertberechnung, Löschen, Kennzeichnung fehlender Werte, Wochenübersicht, Monatsbericht sowie verschlüsselte Sicherung und Wiederherstellung. Der PDF-Seitenumbruch war beanstandet. Der manuelle Acht-Werte-Vergleich war teilweise erbracht. Das falsche Passwort war manuell ungeprüft. Die neuen automatisierten Nachweise ersetzen diese beiden offenen Wiederholungen in der persönlichen Kurzliste.

**Schnittstellen** · Reale Dropbox-Dateiübertragung und Inhaltsprüfung über den Connector mit synthetischen Testdateien. Browser-Anmeldung, Abgleich, Statusdateien und Fehlerwege automatisiert mit simuliertem Gegenüber. Web Crypto, Browser-Download und Wiederherstellung wurden tatsächlich ausgeführt. Die Apple-Health-Dateien waren künstlich. Alte TXT-Dateien enthalten keine eindeutigen Messungskennungen. Ein Gerätetest soll die tatsächliche Ausführung der Kurzbefehlskopie und die Profilzuordnung prüfen.

## Zugang und Restabnahme

- [Lokale Geräteprüfung öffnen](https://gutessen-v58-geraetetest.drawnnightingale1.chatgpt.site/) für Mac-PDF, iPhone und iPad. Änderungen bleiben im jeweiligen Browser.
- [Dropbox-Schnittstellentest öffnen](https://gutessen-v58-geraetetest.drawnnightingale1.chatgpt.site/integration/index.html) für echte Geräte und die Kopie des Kurzbefehls. Erlaubte Dateipfade liegen im eigens vorbereiteten App-Unterordner GutEssen-V58-Abnahme-20261218. Der zweite Testpfad sendet keine Fotoanalyse. Falls die Anmeldung einen anderen App-Ordner öffnet oder der Testbestand fehlt, anhalten. Die Entwicklungsversion erzeugt die Hauptdatei nicht automatisch neu.
- [Kurze Abnahmecheckliste](FREIGABEPRUEFUNG.md) mit erwarteten Ergebnissen. Beide Seiten teilen die private Zugriffsbeschränkung des Hosting-Diensts. Die OAuth-Anmeldung bei Dropbox muss der Kontoinhaber durchführen.

## Sichere Umstellung

Buchungen kurz pausieren. Jede Geräte- und Browserinstallation separat erfassen und geschützt exportieren. Offene Änderungen und letzte Buchungen beider Personen vergleichen. Unter V57.3 ungeklärte Unterschiede nicht durch wiederholtes Hochladen auflösen. Nach vollständigem Abgleich den gemeinsamen Stand mit Datum und Revision unabhängig sichern. Erst nach Freigabe alte Fenster schließen und zunächst ein Gerät auf V58 wechseln. Auf diesem Gerät beide Profile, Ziele, eigene Produkte und letzte Einträge kontrollieren. Anschließend die übrigen Geräte nacheinander umstellen.

Bei Problemen auf jedem Gerät den neuesten lokalen Stand retten und alle inzwischen erfassten Einträge zusammenführen. V57.3 kann das V58-Journal nicht lesen und beim Normalisieren historische goals-Felder entfernen. Eine Rückkehr zum alten Schreibbetrieb setzt eine getrennte Vergleichskopie und einen bestätigten vollständigen Datenstand voraus. Kein Zurückspielen einer veralteten Datei über neuere Buchungen.

**Verbleibende Grenzen** · Persönliche Anmeldung, echte Geräte beim Abgleich, native Druckvorschau, iOS-Kamera, Home-Bildschirm-Speicher und Kurzbefehle. Zu den dokumentierten Architekturgrenzen zählen die gemeinsame Produktionsherkunft mit lokal lesbarem Speicher, die Qualität externer Nährwertdeklarationen, begrenzte Informationen alter Health-Dateien und der Offline-Kaltstart. Keine Prüfung produktiver persönlicher Ernährungsdaten auf historische Fehler. Als stabile Referenz erst den gemeinsam abgenommenen Stand festlegen.
