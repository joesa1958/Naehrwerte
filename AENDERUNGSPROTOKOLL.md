## 02.01.2027 · V81 Grundrezepte mit Varianten ausblenden (Produktivfreigabe 02.01.2027)

Hat ein GutKochen-Rezept Varianten, zeigen Liste und Suche nur die Varianten. Erkennung über `varianten` und `varVon` in der Rezeptdatei (`isVariantBase` in app.js). Test 33 neu, drei ältere Tests an V74 bis V79 angepasst. Datenformat unverändert.

---

## 01.01.2027 · V73 KI-Verbrauch zurücksetzen (Produktivfreigabe 01.01.2027)

Taste „Zurücksetzen“ unter „Kosten“ mit Rückfrage. Alte Aufträge bleiben im Kostenbuch. Tests 31 und 32 erweitert.

---

## 01.01.2027 · V72 KI-Einstellungen und Kosten (Produktivfreigabe 01.01.2027)

Einstellungsbereich für die KI wie in der Rezepte-App (Schalter, Zugangscode, Kosten). Der Worker erfasst Kosten je Auftrag und setzt eine Gesamtgrenze durch. Tests 31 und 32 neu. Datenformat unverändert.

---

## 20.12.2026 · V66 Lebensmittel aus Text (Produktivfreigabe 20.12.2026)

„Neues Lebensmittel“ hat die Taste „Text einfügen“. Ein kopierter Nährwerttext (Packung, Webseite, ChatGPT/Claude) wird lokal ausgewertet (textimport.js, ohne KI) und in die bestehende Maske übernommen, nicht gespeichert. Nur Werte je 100 g/ml, Portionswerte werden nie übernommen, Unbekanntes bleibt leer, Widersprüche werden markiert, bestehende Energie- und Speicherprüfung gelten. Empfohlenes Format „GutEssen-Import 1“ in TEXTIMPORT_FORMAT.md. Test 25 neu (36 Prüfungen). Datenformat unverändert.

---

## 19.12.2026 · V65 Einheitliche Darstellung

Unvollständig-Hinweise und Sternchen entfallen in allen Ansichten (zentral in nutrientText/incomplete). Teilwerte zeigen die bekannte Summe, Unbekanntes bleibt „–“. Warnung „Kalorien unvollständig“ bleibt. Analyse › Flüssigkeit zeigt den Balken mit bekannten Anteilen. Rechnung, Farben, Quellenanzeige unverändert.

---

## 19.12.2026 · V64 Kompaktere Tagesübersicht

In der Tageskarte entfallen der Hinweis „Unvollständig … – unbekannt · * nur bekannte Anteile“ und alle Sternchen (auch Flüssigkeitsbilanz). Teilwerte zeigen die bekannte Summe, ganz Unbekanntes bleibt „–“. Farben, Rechnung und Kennzeichnung in allen Detailansichten unverändert. Test 24 neu (9 Prüfungen).

---

## 19.12.2026 · V63 Fehlerbehebung „Auf neuen Stand prüfen“

Die manuelle Prüfung zeigt jetzt Beginn („Prüfe auf neuen Stand …“, Taste gesperrt), Ergebnis (gleicher oder neuer Stand mit Uhrzeit) und Fehler (Grund, alter Stand bleibt). Ursache in V62: Prüfung lief, aber ohne sichtbare Änderung; Fehler wurden nicht angezeigt. Aus-/Einschalten mit kurzer Bestätigung, eine laufende Prüfung kann den Schalter nicht mehr überschreiben. Test 23 ist neu (17 Prüfungen). Datenformat unverändert.

---

## 19.12.2026 · V62 „Wie gestern“ mit Auswahl

Die Taste „Wie gestern“ öffnet in der Mahlzeit eine Auswahl der Vortagseinträge (Name, Menge, Einheit, kcal, alle vorausgewählt, Alle auswählen/abwählen, Anzahl und kcal-Summe, Übernehmen/Abbrechen). Übernommen werden vollständige Kopien als neue Einträge mit beim Öffnen festgelegten Kennungen. Test 22 ist neu (25 Prüfungen). Datenformat unverändert.

---

## 19.12.2026 · V61 Gelöschte Einträge wiederherstellen

Nach jedem Löschen erscheint 8 Sekunden lang „Rückgängig“. In den Einstellungen zeigt „Zuletzt gelöscht“ die letzten fünf gelöschten Einträge je Person mit „Wiederherstellen“. Die Liste steht im optionalen Feld `trash` von naehrwerte.json (Format v2, V60 liest es ohne Fehler). Wiederherstellen ist ein `add` mit Kennzeichen `undel`, gleicher Kennung und alter Position. Test 21 ist neu (43 Prüfungen). Die Vortags-Übernahme wurde nur abgeglichen (PRUEFBERICHT_V61.md Abschnitt 2), nicht geändert.

---

## 19.12.2026 · V60 Einträge duplizieren

Das Wischmenü einzelner Einträge hat neu eine vierte Taste „Duplizieren“ mit Symbol. Sie öffnet die bestehende Eingabe- bzw. Schätzmaske im Duplikatmodus: Überschrift „Eintrag duplizieren“, Ziel (Mahlzeit, Datum, vorbelegt heute) oben, „Duplikat speichern“. Das Duplikat ist ein neuer, eigenständiger Eintrag (`add`), das Original bleibt unverändert. Test 20 ist neu (56 Prüfungen). Datenformat, journal.js, nutrition.js, Bestand und Worker sind unverändert.

---

## 18.12.2026 · 02736a9

A4-Druckgestaltung für Monatsbericht und Zeitraumprotokoll in style.css. Das Testbanner trägt dieselbe Druckausblendung wie die Bedienelemente. In app.js werden Profilwahl und persönliche Zielwerte zuverlässiger gespeichert. Keine automatische Änderung alter Tagebücher. Tests 8, 11 und 12 erweitert, Tests 13 bis 16 ergänzt. Der optionale Dropbox-Testzugang wird separat für die Geräteprüfung erzeugt und nutzt einen festen Unterordner für die Testdateien. Der Quellenvertrag für GutEssen Data wurde nicht verändert.

---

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

## Ergänzung · Portionswerte der Rezepte-App V65

Bei vollständigen Portionswerten für Energie, Eiweiß, Fett und Kohlenhydrate lässt sich die gewünschte Portionsmenge direkt als Schätzung übernehmen. Der Eintrag bleibt eine Kopie. Unbekannte Zusatzwerte werden als null übergeben und tragen zur Summe nichts bei. Die separate Zutatenrechnung bleibt wählbar. Bei geänderten Mengen oder Zutaten mit abweichender nutritionBasis wird die frühere Schätzung nicht angeboten. Bei nutritionMethod = filtrate ist die Berechnung aus abgesiebten Zutaten gesperrt.

Geprüft mit Chromium 131 und simulierten Diensten. Die 132 bisherigen Prüfungen und sieben zusätzliche Prüfungen zur Rezeptübernahme bestanden. Der neue Test prüft die gespeicherten Werte, den erneuten Aufruf, die Trennung von Dokumenten und die Sperre für Filtrate. Zusätzlich node tests/recipe-portions.cjs für die Umrechnung ausführen. Die Freigabe von V58 bleibt separat. WebKit, iPhone und der reale Abgleich mit dem privaten Tagebuch stehen für diese Erweiterung noch aus.


## Stufe 5 · 17.12.2026 · Wechsel und Abnahme

Der Referenzzweig bleibt auf V57. main steht inzwischen auf V57.3 (22312f4). Die Rezeptübernahme im Entwicklungszweig bleibt bestehen. Aus V57.3 wurden die Beschriftungen für Schätzen, Foto und eigene kcal sowie der Link zum Restguthaben nachvollzogen. Kein Aufruf eines kostenpflichtigen Dienstes.

Das lokale Journal prüft Auftragsprofil, Tag, Ziel und Kennungen vor der Übernahme strenger. Eine Bearbeitung ohne Zieleintrag bricht ab. Die lokale Basis darf bei vorhandener Revision oder offenen Aufträgen nicht fehlen. Alte Daten werden bei einem solchen Abbruch nicht automatisch korrigiert.

Neue Tests 6 bis 9 für Wechsel, Last, Import, Download, Layout und Worker. Der gemeinsame Lauf umfasst auch die sechs Portionsrechnungen. Der abschließende Browserlauf ist noch offen. Einzelheiten im TESTBERICHT.md.

## 17.12.2026 · Technische Abnahmevorbereitung · 5722cec

- Die Formularsteuerung lässt native Passwortdialoge abschließen. Wiederherstellung setzt eine aktive Schreibsitzung voraus.
- Unbekannte Nährwerte und echte Nullen bleiben getrennt. Nur bekannte Beiträge fließen in gekennzeichnete Summen und Mittelwerte ein. Die kcal-Ersatzrechnung setzt vollständige Rechengrößen voraus. Neue Gerichtsschätzungen ohne Wasserangabe speichern dort null. Alte Werte bleiben unangetastet.
- Ein abweichender alter Auftragsbestand neben einem bereits angelegten Journal stoppt die Übernahme. Keine automatische Auflösung.
- Der Teststarter unterstützt WebKit und Chromium. Neue Prüfungen für Teilwerte, tatsächlichen V57.3-Programmwechsel und die isolierte Testfassung. Vollständige Läufe mit jeweils 250 bestandenen Prüfungen.
- Private Gerätefassung mit zwei künstlichen Profilen und lokaler Simulation. Keine Veröffentlichung der produktiven App. Die Dokumentation enthält die aktuelle Bewertung, frühere Befunde bleiben als Archiv erhalten.
