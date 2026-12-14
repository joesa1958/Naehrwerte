# Änderungsprotokoll · Entwicklung ab V57

## Stufe 0 · Referenz
main und referenz-v57-07fadb7 zeigen auf 07fadb7feb9323802d5af34b95900bacab510f97. Der Entwicklungszweig beginnt auf dem Dokumentationscommit a0b70c0. Die 37 Übergabeprüfungen laufen mit synthetischen Profilen, WebKit und lokalem Server. Der Testadapter liest Blob-Inhalte und prüft das erwartete Revisionsargument. Keine reale Kontoanmeldung.

## Stufe 1 · Lokaler Bestand, Profile und Sicherungen
Ein atomarer Speicherwert ersetzt die vier voneinander abhängigen Einzelwerte. V57-Aufträge werden zuerst übernommen, anschließend zusammen mit der Basis gesichert. Eine Web-Locks-Sperre erlaubt nur ein schreibendes Fenster. Abgelaufene Anmeldung behält die Warteschlange, entfernt aber lokale Zugänge und Health-Cache. Geschützte Sicherung mit AES-GCM und eigener Passphrase, Prüfung alter JSON-Exporte und kontrollierte Wiederherstellung. Health wird beim Start nach dem Tagebuch geladen.

## Stufe 2 · Abgleich
Bedingter Upload mit Originalrevision. Bei Konflikten werden Ziele mit dem ursprünglichen Stand verglichen. Unabhängige Buchungen lassen sich zusammenführen. Änderungen desselben Eintrags bleiben zur Entscheidung lokal. Die Übernahme des Dropbox-Stands erfordert zuvor eine Sicherung. Getestet wurden unter anderem Antwortverlust, vier Konflikte in Folge, Gegenbuchungen und Offline-Wiederholung.

## Stufe 3 · Rechenkern und Quellen
nutrition.js bündelt Eintragswerte, Zuckerregel, Summen, Zielwerte, Einheitenprüfung und GTIN. Tagesziele bleiben individuell einstellbar. Die automatische Rundung beachtet die bestehende Untergrenze. Unbekannte Einzelwerte neuer Produkte bleiben null. Alte Werte werden nicht ergänzt. BLS-Neutreffer verwenden die Bezugsgröße g der Quelle. Vorhandene Produktkopien behalten ihre Einheit. Schätzungen behalten auch die nicht sichtbaren Felder. Für die spätere Produktquelle gibt es einen rein lokalen Datenvertrag.

## Stufe 4 · Zeiträume, Health und Trinkstatus
Bei belegten Tagen gilt ein alter Pausenmarker nicht als Ausschluss. Verschieben hebt eine Pause am Ziel auf. Der Wochenschnitt enthält Fett und KH. Protokolle enthalten bis zu 3.660 Tage vollständig, darüber erscheint ein Hinweis. Der bisherige TXT-Import bleibt nutzbar. Neue Prüfungen schützen vor unklaren Einheiten und leeren Dateien. Der Trinkstatus wird nach bestätigter Hauptrevision mit Konfliktschutz gesendet.
