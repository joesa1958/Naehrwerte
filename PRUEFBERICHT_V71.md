# GutEssen V71 · Sammelimport – unabhängiger Prüfbericht

22.12.2026 · Geprüft: `entwicklung-v71-sammelimport`, Commit `200fd2d` · Korrigierter Stand: Zweig `claude/project-thread-6uuihe`, App-Stand `f40cff8` · Vorher produktiv: V70 (`16376fa`)

## Empfehlung

**Freigegeben.** Die Projektleitung hat V71 am 22.12.2026 nach der iPhone-Abnahme ausdrücklich freigegeben. Veröffentlicht wird der korrigierte Stand, nicht der ursprüngliche `200fd2d` mit den unten beschriebenen Fehlern.

## Ergebnis der Testläufe

| | WebKit 26.6 | Chromium 159 |
|---|---|---|
| 30 Testgruppen (29 bisherige und eine neue) | alle bestanden | alle bestanden |
| Smoke, Rezeptportionen, Foto-Schnittstelle | bestanden | bestanden |

Gruppe 13 prüft A4-Seiten als PDF nur unter Chromium, unter WebKit laufen dort 5 statt 19 Prüfungen. Protokolle: TESTLAUF-V71-webkit.txt und TESTLAUF-V71-chromium.txt (Projektablage).

## Gefundene und behobene Fehler

1. **Import, sofortige Buchung und parallele Anlage (Pflichtprüfung 1).** Hatte Gerät B dasselbe Lebensmittel angelegt, sperrte sich der Abgleich auf Gerät A. Jetzt gilt der zuerst gespeicherte Datensatz. Buchungen, Favoriten und Mahlzeiten des anderen Geräts zeigen danach auf ihn. Jede Buchung behält ihren Namen (mit „(Schätzwert)“) und ihre Nährwerte.
2. **Mit und ohne „(Schätzwert)“ (Pflichtprüfung 2).** „Suppe“ und „Suppe (Schätzwert)“ wurden doppelt angelegt. Jetzt gelten sie als dasselbe Lebensmittel. Die Vorschau meldet „Vorhanden“ und nennt den gespeicherten Namen. Stehen beide mit gleichen Werten in einer Datei, wird eines angelegt und die Kennzeichnung bleibt. Bei abweichenden Werten ist der Import gesperrt.
3. **Umbenanntes Lebensmittel.** Wurde ein importiertes Lebensmittel umbenannt, scheiterte ein erneuter Import der Datei ganz, und ein zweites Gerät mit offenem Import wurde gesperrt. Jetzt gilt es als vorhanden.
4. **Gewählte Datei ging verloren**, wenn der Hintergrundabgleich die Seite bei offener Dateiauswahl neu zeichnete. In beiden Browsern nachgestellt.
5. **Mehrdeutige Zahlen.** „1.200 g“ wurde als 1,2 g übernommen. Jetzt Fehlermeldung bei Portionen und Energie.
6. **Unlesbare Umlaute** (Datei nicht in UTF-8) konnten in Namen landen. Jetzt Fehlermeldung.
7. **Zwischenablage.** Geschützte Leerzeichen und zerlegte Umlaute führten zu unnötigen Fehlern. Die stille Kürzung sehr langer Texte im Eingabefeld ist entfernt.

Geändert wurden nur `app.js` und `textimport.js` sowie Tests und Dokumente. Datenformat, Tagebuchlogik, Bewertung und Farben blieben unberührt.

## Geprüft

- **27 Lebensmittel** aus Datei (BOM, Windows-Zeilenenden) und durch echtes Kopieren und Einsetzen: alle 216 Nährwertfelder, davon 5 unbekannt, Einheiten, Marken, Portionen und Schätzkennzeichen exakt. Auch 250 auf einmal.
- **Doppelimporte:** erneuter Import, Doppeltipp, zwei Geräte mit derselben Datei, umbenannte und ausgeblendete Lebensmittel. Vorhandene Datensätze blieben unverändert.
- **Fehlerfälle:** voller Gerätespeicher (nichts teilweise gespeichert), kein Netz mit Neustart, verlorene Antwort von Dropbox, dauerhafte Ablehnung, geänderter Stand zwischen Vorschau und Bestätigung.
- **Pflichtprüfung 1** in sechs Varianten: gleiche und abweichende Werte, beide Reihenfolgen, Neustart, verlorene Antwort.
- **V70:** Ein V70-Gerät liest und nutzt die importierten Lebensmittel. Offene V70-Änderungen überleben den Wechsel auf V71. Tagebücher, Profile, Mahlzeiten und Gewicht waren am Ende unverändert.

## Verhalten, das du kennen solltest

- Importiert Gerät A zuerst und auf Gerät B wurde dasselbe Lebensmittel mit **anderen Werten von Hand** angelegt, bleiben beide stehen. Sonst ginge die Handeingabe verloren. Bei gleichen Werten entsteht kein Duplikat.
- Wird das importierte Lebensmittel vor dem ersten Abgleich noch **bearbeitet oder gelöscht**, während das andere Gerät es parallel anlegt, zeigt die App weiter einen Konflikt. Daten gehen dabei nicht verloren.
- Der Schutz bei paralleler Anlage braucht V71 auf beiden Geräten.
- Alkoholische Getränke scheitern im Sammelimport an der Energieprüfung und werden einzeln angelegt.
- Ausgeblendete Lebensmittel werden übersprungen und nicht wieder eingeblendet.
- Solange ein Sammelimport noch nicht abgeglichen ist, nicht auf V70 zurückwechseln.

## Anpassungen an Tests

Kein Test wurde abgeschaltet. Gruppen 26 bis 28 lesen die Farbe jetzt eindeutig aus, weil das neuere Chromium „transparent“ anders schreibt (Gruppe 27 scheiterte ebenso auf V70). Gruppe 20 erzeugt Wischgesten auch unter WebKit. Gruppe 18 läuft in einem dauerhaften Profil, weil WebKit im privaten Fenster den Gerätespeicher beim Neuladen verwirft. Dort wird die Online-Suche nach „pesto“ nun auf mindestens eine statt genau eine Abfrage geprüft, denn die App sucht nach 0,9 Sekunden auch selbst (wie V70). Eine WebKit-Meldung zu absichtlich unterbrochenen Verbindungen zählt nicht mehr als Skriptfehler.

## Nicht geprüft

- **Zweites iPhone:** nicht durchgeführt, von der Projektleitung am 22.12.2026 ausgelassen. Der Abgleich zwischen zwei Geräten ist nur mit simulierten Geräten unter WebKit und Chromium geprüft.

## iPhone-Abnahme

Testversion: https://raw.githack.com/joesa1958/Naehrwerte/f40cff8c06e077e9095394443c2a3853ec300bb3/pruefung/katalog-test/index.html

Sie zeigt oben „V71 · TEST“. Im Test gingen Tagebuch-Zugriffe nur in den Dropbox-Testordner `GutEssen-V58-Abnahme-20261218`, nie an die echte Datei. Testdatei: `Testimport-27-Lebensmittel.txt`.

1. „Unsere Lebensmittel“ › „Mehrere Lebensmittel importieren“ › Testdatei wählen: „27 erkannt · 27 neu“, 18 davon mit „(Schätzwert)“.
2. Importieren, ein Lebensmittel mit Portion ins Tagebuch eintragen.
3. Dieselbe Datei als Text einfügen: „0 neu · 27 übersprungen“.
4. Auf dem zweiten iPhone abgleichen: Lebensmittel und Eintrag sind da, nichts doppelt.
5. App schließen und neu öffnen: alles noch vorhanden.

### Stand der Abnahme (22.12.2026, ein iPhone, Safari)

| Schritt | Ergebnis |
|---|---|
| Import der privaten Datei mit 27 Gerichten | bestanden, in der Dropbox-Testdatei nachgesehen: 27 Gerichte, jedes einmal, mit Schätzkennzeichen und Portion, 5 Werte unbekannt |
| Buchung mit Portion | bestanden, in der Testdatei gespeichert, frühere Testeinträge erhalten |
| Erneuter Import | bestanden: „27 erkannt · 0 neu · 27 übersprungen“ |
| Neustart | bestanden, von der Projektleitung bestätigt |
| Zweites iPhone | nicht durchgeführt |

Beim ersten Versuch sperrte die App den Import, weil der Testordner im verbundenen Dropbox-Konto fehlte. Nach Zurücksetzen und neuer Verbindung lief er. Der Hinweistext nennt den genauen Grund nicht; das ist eine mögliche spätere Verbesserung.

## Rückweg

Zweig `referenz-v70-16376fa` (V70). Offene Sammelimporte vor einem Rückwechsel zuerst abgleichen.
