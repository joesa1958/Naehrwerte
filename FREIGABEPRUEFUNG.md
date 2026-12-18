## Kurzliste ab 18.12.2026

Die am Mac bestätigten Bedienprüfungen vom 17.12. sind im [Abschlussbericht](ABSCHLUSSBERICHT.md) dokumentiert. Die folgenden Punkte ersetzen die frühere vollständige Gerätecheckliste.

1. **Mac, Safari** – Lokale private Testfassung öffnen, oben „V58 · TEST“. Den zuvor beanstandeten Monat mit denselben Druckeinstellungen als A4-PDF sichern. Erwartet wird eine lesbare Seite mit letzter Spalte, Schnitt und Erläuterung. Im Zeitraumprotokoll mit mehreren Seiten den Seitenwechsel ansehen.
2. **iPhone** – In der lokalen Testfassung einen Barcode scannen und ein neutrales Foto auswählen. Berechtigungen, Wischgeste und Bildschirmtastatur prüfen. Bei Nutzung über den Home-Bildschirm ein eigenes Testsymbol verwenden. Kamera und Dateiauswahl müssen zurück in das richtige Testprofil führen.
3. **iPad** – Testbericht im Hoch- und Querformat öffnen und die systemeigene Druckvorschau prüfen. Insbesondere rechte Tabellenspalte und die letzten Zeilen ansehen.
4. **Dropbox mit zwei Geräten** – Über den gesonderten Link „Dropbox-Schnittstellentest“ aus dem persönlichen Abschlussbericht öffnen. „V58 · DROPBOX-TEST“ kontrollieren. Auf beiden Geräten bei Dropbox anmelden und den angezeigten Code jeweils im selben Testfenster bestätigen. Ausschließlich Test A und Test B verwenden. Auf einem Gerät eine eindeutig benannte Testbuchung erstellen und abgleichen. Auf dem zweiten Gerät „Jetzt abgleichen“. Sie muss genau einmal in derselben Person erscheinen. Anschließend auf zwei Geräten verschiedene Testbuchungen vormerken, eines vorübergehend offline halten und nacheinander abgleichen. Beide Buchungen müssen erhalten bleiben.
5. **iOS-Kurzbefehl** – Eine Kopie des bisherigen Kurzbefehls verwenden. Gesundheitsabfragen darin durch feste Eingaben ersetzen. Den Speicherpfad ausschließlich auf die Testdatei `Apps/Wohnmobil-Checkliste/GutEssen-V58-Abnahme-20261218/naehrwerte-health-alpha.txt` richten. Beispielsweise zwei Zeilen „Energie: 125 kcal“ und „Gewicht: 72 kg“ schreiben. Nach neuem Öffnen der Dropbox-Testfassung in Test A die Werte prüfen, anschließend ein zweites Mal ausführen. Erwartet werden weiterhin 125 kcal und 72 kg, ohne Übernahme in Test B. Für die Trinkautomation beim Lesen entsprechend die Statusdatei mit der Testprofilkennung in demselben Unterordner wählen.

Die Oberfläche der isolierten Standardfassung simuliert Dienste. Der separate Prüfpfad führt OAuth und freigegebene Dateioperationen über Dropbox aus. Niemals einen persönlichen Datenexport oder bestehende Kurzbefehle auf diese Testpfade umstellen. Den Acht-Werte-Vergleich und das falsche Passwort decken jetzt automatische Tests ab. Der manuelle Nachweis dieser beiden Punkte wird weiterhin als teilweiser bzw. offener manueller Nachweis geführt.

**Freigabehindernisse** – unerklärte Differenzen bei lokalen Buchungen oder Profilen, erfolgloser tatsächlicher Dropbox-Abgleich oder beschädigte Rücksicherung. Bei reproduziertem Druckfehler die Safari-Druckvorschau mit Papiergröße und Skalierung festhalten. Veröffentlichung erst nach gemeinsamer Entscheidung. Der unten dokumentierte kontrollierte Umstieg und Rückweg gilt weiterhin.

---

# GutEssen V58 · Kurze praktische Abnahme

17.12.2026 · [5722cec](https://github.com/joesa1958/Naehrwerte/commit/5722ceca4f011b5a5c748580bfe969b47ea030ff)

**Nur die private Testseite aus dem Abschlussbericht öffnen.** Oben muss „V58 · TEST“ stehen. Falls nötig mit dem zugehörigen ChatGPT-Konto anmelden. Niemals einen Dropbox-Zugang, private Sicherungen, persönliche Fotos oder echte Gesundheitsdaten einsetzen. Der Test ist in jedem Browser getrennt. „Test zurücksetzen“ löscht nur die lokale Testkopie.

## Auf den Geräten

| Gerät | Ausprobieren | Erwartung |
|---|---|---|
| iPhone · Safari | Test A antippen, auf Test B wechseln und die Analyse öffnen. Danach einen Eintrag über „Schätzen“ und „kcal selbst schätzen“ mit 100 kcal ergänzen. | Aus 250 werden 350 kcal. Fehlender Zucker erscheint als unbekannt. Test A bleibt gleich. |
| iPhone | Eintrag bearbeiten, Tastatur schließen, nach links wischen und den Testeintrag löschen. Safari schließen und wieder öffnen. | Bedienfelder erreichbar. Test B steht wieder bei 250 kcal. |
| iPhone | Strichcode auf einer Packung scannen. Bei der Fotoauswahl ein neutrales Testbild verwenden. | Kamera, Berechtigungsdialog und Bildauswahl funktionieren. Die Produktauskunft ist künstlich. Die Mahlzeitenanalyse zeigt Testreis. |
| iPhone oder iPad | In Einstellungen „Verschlüsselt sichern“. Nur ein Testpasswort mit mindestens zwölf Zeichen nehmen. Datei in „Dateien“ prüfen. Eine Testbuchung hinzufügen, Abgleich abwarten, erste Testdatei wiederherstellen und die zweite Sicherung aufbewahren. | Beide Downloads auffindbar. Die Zwischenbuchung fehlt nach dem Rückimport. Die Gegenkopie enthält sie weiterhin. |
| iPad | Hoch- und Querformat, Mengenfeld, Tagesansicht und Verlauf prüfen. | Keine verdeckten Schaltflächen, Tastatur und Scrollen funktionieren. |
| Mac · Safari | Monatsbericht und Protokoll in der Druckvorschau öffnen. | Spalten, Seitenwechsel, Sternchen und Erläuterung vollständig sichtbar. |
| Falls als Home-Bildschirm-App genutzt | Testseite getrennt als „GutEssen Test“ hinzufügen und erneut öffnen. | Testhinweis bleibt sichtbar. Ein eigener frischer Testbestand ist möglich. Bestehendes produktives Symbol unverändert lassen. |

Eine kurze Rückmeldung mit Gerät, Arbeitsschritt und Abweichung genügt. Die umfangreichen früheren Testlisten unten sind ein Archiv. Es ist keine manuelle Wiederholung der automatisierten Prüfungen erforderlich.

## Grenzen dieser Abnahme

Es gibt absichtlich keinen geräteübergreifenden Abgleich in der Testfassung. Dropbox, Kurzbefehlsdateien, Produktabfragen und Fotoantworten werden lokal nachgebildet. Für die spätere Integrationsabnahme ausschließlich ein getrenntes Testkonto und Testpfade verwenden. Zwei Geräte mit unabhängigen Buchungen und einem Konflikt am selben Eintrag prüfen. Kopien der Kurzbefehle mit Testwerten für beide Profile, Tageswechsel, Wiederholung und Abbruch prüfen. Keine echten Health-Daten lesen oder schreiben. Die produktiven Kurzbefehle unverändert lassen.

## Sicherer Wechsel erst nach ausdrücklicher Freigabe

1. **Bestandsaufnahme.** Buchungen kurz pausieren. Jedes Gerät sowie Safari und Home-Bildschirm einzeln erfassen. Vor jedem Neuladen die lokale V57.3-Ansicht exportieren und geschützt aufbewahren. Der alte JSON-Export ist lesbar. Nicht abmelden und keine Websitedaten löschen.
2. **Abgleichen.** Letzte Buchungen beider Profile und offene Änderungen je Gerät vergleichen. Bei Abweichungen beide Kopien sichern und zuerst klären. Die alte Version ist bei Konflikten nicht zuverlässig genug für blindes wiederholtes Synchronisieren.
3. **Rückweg sichern.** Vollständige Hauptdatei mit Revision und Datum separat sichern. Wiederlesbarkeit sowie IDs, Profile, Einheiten, unbekannte Felder, Gruppen, Pausen, Ziele und Summen prüfen. V57.3-Code 22312f4 als Rückweg festhalten. Der V57-Referenzzweig enthält einen älteren Programmstand.
4. **Ein Gerät zuerst.** Alle alten Fenster schließen. Nach gesonderter Veröffentlichung V58 zunächst auf einem Gerät öffnen, Versionsanzeige, Konto, beide Profile und letzte Buchungen vergleichen. Erst danach weitere Geräte einzeln umstellen. Keine parallelen Schreibzugriffe verschiedener Versionen.
5. **Stopp bei Konflikten.** Bei Startblockade alte und neue Speicherstände erhalten. Bei Speicherwarnung Fenster offen lassen und lokale Ansicht sichern. Keine veraltete Datei über die gemeinsame Datei laden. Erst nach erfolgter Gegenprüfung fortfahren.
6. **Rückkehr.** Neue Buchungen pausieren, auf jedem Gerät V58 sichern, offene Aufträge vollständig abgleichen und aktuellen gemeinsamen Stand erneut sichern. V57.3 kann das V58-Journal nicht lesen und unter anderem historische goals-Felder entfernen. Rückweg zuerst auf einer separaten Kopie testen. Bei Abweichungen V58-Daten aufbewahren und die Ursache beheben. Erst nach gesonderter Entscheidung den alten Programmcode mit dem neuesten kompatiblen Bestand einsetzen. Die alte Datensicherung allein enthält keine späteren Buchungen.

Abnahme am ______ · Geräte ______ · Abweichungen ______ · Freigabeentscheidung ______

---

## Archiv · frühere Dokumentation vor dem abschließenden Gesamtlauf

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
