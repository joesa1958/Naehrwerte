# GutEssen · Großer Lebensmittelbestand: schnellster Weg in den Betrieb

18.12.2026 · Zweig `claude/project-thread-mdfjle` · Grundlage V58 (936b4ee) · Stand produktiv: V57.3 (22312f4), unverändert

## Ergebnis in einem Satz

Der schnellste sinnvolle Weg ist: den **schon fertigen Export 2026-12-18.2** (rund 438.000 Einträge) unverändert aus GutEssen Data nach Dropbox legen, ihn über die vorhandene Testadresse auf dem iPhone prüfen und ihn **direkt nach der V58-Freigabe als V59** einschalten. Auf den Data Collector muss dafür niemand warten. Neue Daten kommen später einfach als neue Ausgabe nach.

## Was schon fertig ist

| Baustein | Stand |
|---|---|
| Datenformat `gutessen-fooddb` v1 | festgelegt, Entscheidungen vom 18.12. eingearbeitet ([FOODDB_SCHNITTSTELLE.md](FOODDB_SCHNITTSTELLE.md)) |
| Aufbauprogramm `tools/fooddb-build.cjs` | von GutEssen Data bereits genutzt (Pilot 1.707, Vollbestand 438.095) |
| Lesemodul `fooddb.js` | Suche, Barcode, Prüfketten, Rückfall, Zwischenspeicher; 139 Prüfungen |
| App-Anbindung `katalog.js` | im Testpfad fertig, Prüfansicht für unklare Werte; 31 Prüfungen |
| iPhone-Test mit echter Dropbox | bestanden am 18.12. (Pilot) |

## Die acht Anforderungen

1. **Technische Anforderungen.** Statische Dateien in Dropbox, keine Server, keine Kosten, kein neuer Dienst. Die App braucht nur die bestehende Dropbox-Anmeldung. Läuft auf V58 auf (Web Crypto, DecompressionStream, Cache Storage; alles in iOS-Safari vorhanden).
2. **Datenformat und Speicherstruktur.** Je Ausgabe ein unveränderlicher Ordner `releases/<JJJJ-MM-TT.n>/` mit kleinen gzip-JSON-Dateien: Einträge in Blöcken zu 256, Barcode-Fächer (1.000), Suchwort-Teile, Prüfsummen. `current.json` zeigt auf die gültige Ausgabe und wird zuletzt geschrieben. Ein halb hochgeladener Stand wird deshalb nie benutzt.
3. **Bereitstellung über Dropbox.** Ort: `Apps/Wohnmobil-Checkliste/gutessen-daten/` im zentralen Konto. Die App liest immer im App-Ordner des Kontos, mit dem man sich anmeldet. Jörg und Anne müssen also mit diesem Konto angemeldet sein (wie heute für `naehrwerte.json`). Nur lesend. Die heutige App V57.3 beachtet den Ordner nicht. Das Ablegen dort verändert also nichts an der laufenden App.
4. **Schnelle Suche nach Name, Marke, Barcode.** Name, Marke, Hersteller und Stichwörter sind im Suchindex. Barcode = 1 Datei, Suche = 1 bis 6 kleine Dateien (18 bis 104 KB). Treffer nach Rang: eigene Lebensmittel, BLS, geprüfte, dann ungeprüfte Produkte, dann Beliebtheit. Echte Ladezeiten mit dem Vollbestand auf dem iPhone sind noch nicht gemessen (siehe Schritt 2 unten).
5. **Lokale Speicherung und Offline.** Stufe 1 (sofort): Alles, was einmal gesucht wurde, bleibt im Gerätespeicher (aktuelle und vorherige Ausgabe). Jedes eingetragene Produkt landet ohnehin als Kopie in „Unsere Lebensmittel“ und ist damit offline da, genau wie BLS. Stufe 2 (später): Taste „Bestand offline laden“. Dafür sollte GutEssen Data zusätzlich wenige große Pakete liefern, denn 11.300 Einzelabrufe aus Dropbox wären zu viele. Für die iOS-App bleibt `full.jsonl.gz` plus wöchentliche Änderungsdatei vorgesehen.
6. **Aktualisieren ohne Verlust.** Der Bestand ist nur zum Lesen da. Alles Persönliche bleibt in `naehrwerte.json`: eigene Lebensmittel, Korrekturen (`corrected`), bestätigte Werte, Favoriten, Tagebuch. Eigene Einträge gehen in der Suche immer vor (gleicher Barcode wird nicht doppelt gezeigt). Tagebucheinträge haben eigene Nährwertkopien, eine neue Ausgabe ändert also nichts Vergangenes. Neue Ausgabe = neuer Ordner + neuer Zeiger. Die App wechselt beim nächsten Start; geht etwas schief, bleibt die vorige Ausgabe aktiv.
7. **Fehlende Nährwerte.** Unbekannt bleibt `null`, nie 0, und wird als „unbekannt“ angezeigt. Unklare Bezugsbasis oder widersprüchliche Werte: auffindbar, aber nur über die Prüfansicht mit Packungsvergleich und Häkchen übernehmbar. Dezenter Hinweis „ungeprüft“ bei noch nicht geprüften, sonst brauchbaren Werten.
8. **Erhalt aller Daten und Funktionen.** Keine Änderung an Dateiformat v2, Tagebuch, Kurzbefehlen, Foto, Rezepten. Open Food Facts online bleibt als Rückfall per Taste. Ohne Bestand (offline, Datei fehlt) arbeitet die App wie V58. Der Test „Bestehende Lebensmittel unverändert“ läuft automatisch mit.

## Schnellster Weg, Schritt für Schritt

| Nr. | Wer | Was | Aufwand |
|---|---|---|---|
| 1 | GutEssen Data / Jörg | Den fertigen Export 2026-12-18.2 nach `Apps/Wohnmobil-Checkliste/gutessen-daten/` legen, so dass dort `current.json` und `releases/` liegen. Am einfachsten über die Dropbox-App am Mac (Ordner hineinziehen, Hochladen abwarten). Empfohlen, aber nicht nötig: den Export vorher mit dem aktuellen Aufbauprogramm erneut ausgeben (dauert rund 30 s, gleiche Daten, zusätzliche Prüfsumme „Anker“). | 15–30 min Hochladen |
| 2 | Jörg | Mit der Testadresse auf dem iPhone Vollbestand testen: zehn Produkte aus dem Alltag per Name, Marke und Barcode suchen. Tempo und Trefferqualität notieren. Die Testadresse nimmt automatisch `gutessen-daten/`, sobald dort etwas liegt. | 15 min |
| 3 | Claude | V59 vorbereiten = V58 + Bestand fest eingeschaltet auf `gutessen-daten/`, Schalter in den Einstellungen zum Abschalten, Testpfad entfernt, Tests und Bericht. Erst nach V58-Freigabe zusammenführen. | ca. ½ Tag |
| 4 | Jörg | V58 freigeben, danach V59 freigeben. Umstieg wie bei V58: ein Gerät zuerst. | – |
| 5 | GutEssen Data | Neue Ausgaben je nach Bedarf, z. B. wöchentlich, in denselben Ordner. Alte Ausgaben ein paar Wochen liegen lassen. | je Ausgabe 15–30 min |
| 6 | später | Offline-Paket (Stufe 2), Messwerte, ggf. Zusammenarbeit mit dem Data Collector. | offen |

Schritt 1 und 2 können sofort und parallel zur V58-Abnahme laufen. Sie ändern keine Nutzerdaten und nichts an der laufenden App.

## Risiken und offene Punkte

- **Tempo im Mobilfunknetz** mit dem Vollbestand noch nicht gemessen. Wenn zu langsam: größere Blöcke oder Vorabladen der häufigsten Suchwörter (Änderung im Aufbauprogramm, nicht in der App).
- **Datenqualität:** Ein Teil der Open-Food-Facts-Einträge hat eine unklare Bezugsbasis (im Pilot rund 360 von 1.707). Diese sind auffindbar, verlangen aber den Packungsvergleich. Je mehr GutEssen Data klärt, desto weniger Prüfansichten.
- **Ausgabe 2026-12-18.2 ist „unverankert“.** Lesbar und gegen Beschädigung geprüft; nur ein gezielter Austausch von Prüfliste und Datei wäre nicht erkennbar. Mit erneuter Ausgabe (Schritt 1) erledigt.
- **Dropbox-Grenzen:** Viele gleichzeitige Abrufe können gebremst werden (429). Der Leser fängt das ab und bleibt beim letzten Stand.
- **Zwei Geräte, ein Konto:** Beide Personen müssen am zentralen Konto angemeldet sein. Das gilt heute schon für das Tagebuch.
