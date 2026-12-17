# GutEssen V58 · Gemeinsame praktische Abnahme

**Entscheidung am 17.12.2026 · Noch nicht freigeben.** Diese Liste ist ein Prüfplan. Ein Häkchen erst nach tatsächlichem Nachweis setzen. Bei einer Abweichung Gerät, Systemversion, Programmstand und synthetischen Fall festhalten. Keine Tagebücher, Zugangsdaten oder privaten Screenshots ins Repository übernehmen.

## 1 · Prüfstand und Rückweg vorbereiten

- [ ] Vollständigen Lauf gemäß TESTBERICHT.md auf dem vorgesehenen Commit erfolgreich abschließen. Änderungen auf main seit 22312f4 vergleichen.
- [ ] Getrennte Testherkunft, eigenes Testkonto und Testablage einrichten. Verbindungen zu produktiven Dateien und kostenpflichtigen Diensten ausschließen. Zwei künstliche Profile mit unterscheidbaren Werten verwenden.
- [ ] V57 und V57.3 als Rückweg im Test bereitstellen. Auf dem Testgerät dieselbe Web-Herkunft für die aufeinanderfolgenden Versionen verwenden. Nie zwei Versionen gleichzeitig schreiben lassen.
- [ ] Eintrag in V57 offline vormerken, Gerät schließen und V58 mit weiterhin ausstehender Buchung starten. Auf dem zweiten Gerät vorher unabhängig buchen. Nach Wiederverbindung müssen beide genau einmal erscheinen. Bei unklarer Kontobindung muss das Original erhalten bleiben.
- [ ] Dasselbe Ziel auf dem zweiten Gerät ändern oder löschen. Erwartet wird ein sichtbarer Konflikt. Lokale Fassung sichern und vergleichen, bevor der Dropbox-Stand gewählt wird.

## 2 · Gemeinsam auf iPhone, iPad und Mac

- [ ] Safari und Home-Bildschirm getrennt prüfen. Anmeldung, Wiederanmeldung, App-Wechsel, zweites Fenster, Hoch- und Querformat, Bildschirmtastatur, Zurück und Wischen testen.
- [ ] Für beide Profile anlegen, bearbeiten, verschieben, kopieren und löschen. Nach Neustart Person, Datum, Menge und alle acht Werte vergleichen. Individuelle Ziele unverändert. Pausentag und Monatswechsel einbeziehen.
- [ ] Schätzen, eigene kcal, Fotoauswahl ohne Versand, Strichcode mit Testantwort, Produkte mit Lücken, Favoriten, Rezeptanteile und ausgefilterte Zutaten prüfen. Keine echten KI-Anfragen.
- [ ] Wochenmittel und langes Protokoll prüfen. Auf Mac und iPad Druckvorschau und PDF auf vollständige Seiten prüfen.
- [ ] WLAN trennen, speichern und wieder verbinden. Abbruch während Upload und bei verlorener Antwort simulieren. Kein doppelter Eintrag. Speicherfehler muss sichtbar bleiben. Offline-Kaltstart als eigenen Fall protokollieren.
- [ ] Auf dem iPhone Kopien der Kurzbefehle nur mit künstlichen Eingaben und Testpfaden ausführen. Profil, kcal, kg, Tageswechsel, wiederholte und leere Datei prüfen. Trinkstatus nach bestätigter Buchung kontrollieren. Keine Werte ins persönliche Health schreiben.

## 3 · Sicherung und Wiederherstellung nur im Test

- [ ] Einstellungen öffnen, verschlüsselt sichern, eigenes Passwort mit mindestens zwölf Zeichen getrennt verwahren. Datei außerhalb des Browser-Speichers aufbewahren. Ohne Passwort ist sie nicht wiederherstellbar.
- [ ] In der Testablage eine weitere Buchung anlegen und abgleichen. Erste Datei wiederherstellen. Die vorgeschaltete zweite Sicherung tatsächlich öffnen und separat behalten. Erst danach das Ersetzen des gesamten gemeinsamen Tagebuchs bestätigen.
- [ ] Nach Neustart je Profil IDs, Datum, Anzahl, Gruppen, Pausen, Ziele, eigene Produkte, unbekannte Felder und alle acht Werte samt Summen vergleichen. Danach mit der zweiten Datei den späteren Teststand zurückholen.
- [ ] Falsches Passwort, beschädigte Datei, fremdes Konto, geänderte Revision und Abbruch dürfen nichts ersetzen. Alten JSON-Export zusätzlich prüfen. Er ist unverschlüsselt und besitzt keine gesicherte Kontokennung.
- [ ] Rückkehr zu V57.3 mit der gesicherten alten Testdatei üben. Neue V58-Einträge separat erhalten und gegenprüfen. Die Sicherung enthält die Tagebuchansicht, keine Anmeldung, Warteschlangenhistorie oder Health-Zwischenspeicher.

## 4 · Erst nach gesonderter Freigabe

1. Buchungen kurz pausieren. Jedes Gerät und jede installierte Web-App einzeln auf offene Änderungen prüfen. Vor Abmeldung oder Neuladen lokale Exporte geschützt aufbewahren. Keine Website-Daten löschen.
2. Gerät für Gerät abgleichen und die letzten Einträge beider Profile vergleichen. Bei offenen Änderungen oder abweichenden Kopien stoppen. Vollständig abgeglichenen bisherigen Stand unabhängig sichern und die zugehörige Revision festhalten.
3. Alte Fenster schließen. Zuerst ein Gerät umstellen, beide Profile und letzte Buchungen prüfen. Weitere Geräte nacheinander umstellen. Keine parallele Nutzung unterschiedlicher Versionen.
4. Bei Problemen Schreibvorgänge stoppen. Offene V58-Daten auf jedem Gerät sichern. V57 liest das neue Journal nicht. Niemals eine alte Datei über spätere Einträge schreiben. Abweichungen vor einer gesondert entschiedenen Rückkehr zur vorherigen Version vollständig abgleichen.

**Abnahmeprotokoll** · Commit ______ · Geräte und Systemstände ______ · Prüftag ______ · Abweichungen ______ · Entscheidung ______

Eine erfolgreiche technische Abnahme löst keine Veröffentlichung aus.
