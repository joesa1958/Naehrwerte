## Abschluss am 18.12.2026

1. Erledigt im Programmstand 02736a90903c7b5df3138c01902217a01ba1ca1f – Druckkorrektur, präzise Profilwerte, Schutz bei fehlerhafter Speicherung der Profilwahl und ergänzte Regressionen.
2. Erledigt – vollständige Browserläufe, private Gerätefassung und separater Dropbox-Testzugang mit vorbereiteten synthetischen Dateien.
3. Ausstehend – Safari-PDF aus dem gemeldeten Mac-Fall, tatsächliche iPhone-/iPad-Bedienung sowie persönliche Anmeldung und Kurzbefehlskopie gemäß [Kurzliste](FREIGABEPRUEFUNG.md).
4. Entscheidung nach praktischer Abnahme. Vor einer späteren Umschaltung erneut den Stand von main und alle offenen Buchungen vergleichen.

---

# GutEssen V58 · Verbleibende Arbeiten

17.12.2026 · [5722cec](https://github.com/joesa1958/Naehrwerte/commit/5722ceca4f011b5a5c748580bfe969b47ea030ff)

1. **Abgeschlossen** – Beide vollständigen Läufe, Passwortdialog, Teilwerte, Konfliktschutz beim erneuten Wechsel, private Testfassung. Der frühere offene Gesamtlauf entfällt.
2. **Geräteabnahme** – Nur die kurze Liste in [FREIGABEPRUEFUNG.md](FREIGABEPRUEFUNG.md) durchführen. Jede Abweichung im Entwicklungszweig korrigieren und beide vollständigen Läufe wiederholen.
3. **Vor der Umstellung** – W1 besprechen. Unterschiedliche App-Herkünfte und lokale Kopien erfassen. Echten Dropbox-Zugriff und Kurzbefehle nur mit gesondert isolierter Testablage prüfen. Die private Testfassung enthält absichtlich keine echte Verbindung.
4. **Entscheidung** – Bei unbekannter Kontozuordnung, offenen Warteschlangen, fehlender Rücksicherung oder wiederkehrendem P1 keine Freigabe. W6, W7 und W11 samt Restgrenzen dokumentiert akzeptieren oder gesondert bearbeiten. Vorher main erneut vergleichen.
5. **Nach ausdrücklicher Freigabe** – Geräte nacheinander umstellen. Den vorherigen V57.3-Code und den letzten geprüften Datenstand separat aufbewahren. Keine automatische Rückmigration.

Keine Datenbankentwicklung, native App, Änderung produktiver Dienste oder Umstellung der Kurzbefehle in diesem Auftrag.

---

## Archiv · frühere Dokumentation vor dem abschließenden Gesamtlauf

# Reparaturplan · Fortschreibung am 17.12.2026

| Stufe | Gesicherter Stand | Noch nötig |
|---|---|---|
| 0 | f427fea · Referenz und isolierte Tests | Referenz erhalten |
| 1 | c0cd65c · Journal, Konto, Sicherung | Wiederanmeldung, Speichergrenze und unabhängige Rücksicherung auf Geräten |
| 2 | 1cdc21c · Revisionsabgleich | Zwei reale Testgeräte mit getrennten lokalen Änderungen |
| 3 | f14ea22 · Rechenkern und Quellen | Etiketten, Kamera, Fachvergleich alter und neuer Einheiten |
| 4 | f237a52 · Kalender und Kurzbefehle | Testdateien mit realen Kurzbefehlen und Testablage |
| Rezept-Ergänzung | ce5d2a1 · Portionsübernahme | In WebKit wiederholen |
| 5 | dbbcda7 · V57.3-Bedienung, Validierung und Abnahmetests | Vollständigen Lauf nachholen. Keine Veröffentlichung. |
| 6 | Zurückgestellt | GutEssen Data und native App separat beauftragen |

**Reihenfolge bis zur Entscheidung**

1. [Gesamtlauf](TESTBERICHT.md) mit beiden Profilen wiederholen. Jeden Fehler auf dem Entwicklungszweig beheben und alle Tests neu starten.
2. Datenschutzgrenzen der gemeinsamen Herkunft und frühere Beispiele gesondert bewerten. Eine Änderung der Herkunft erfordert einen neuen Plan zur Übernahme lokaler Änderungen.
3. Isolierte Rücksicherung und Rückweg einschließlich altem Offline-Gerät üben. IDs, Tage, Profile und Nährwerte exakt vergleichen.
4. Geräte, Synchronisation und Kurzbefehle nach [Abnahmeliste](FREIGABEPRUEFUNG.md) prüfen. Vor Freigabe Änderungen an main seit 22312f4 erneut berücksichtigen.
5. Über die Veröffentlichung separat entscheiden. Bei offenen kritischen Fehlern oder ungeklärten Bestandsabweichungen bleibt die bisherige Version aktiv.

---

## Archiv · ursprüngliche Planung

# GutEssen · Reparaturplan für V57

Stand 14.12.2026 · Vorschlag zur Entscheidung · Keine Reparatur begonnen

Die Reihenfolge richtet sich nach dem Risiko für bestehende Daten. P2-Aufgaben stehen früh, wenn ein P1-Fehler ohne sie nicht dauerhaft behoben werden kann. Die IDs verweisen auf den [Prüfbericht](QUALITAETSPRUEFUNG.md).

## 0 · Ausgangsstand und Testumgebung

- Nach Freigabe aktuellen Hauptzweig erneut abgleichen. Geprüfte Referenz 07fadb7 und tatsächliche Ausgangsversion eindeutig sichern. Getrennten Entwicklungszweig verwenden.
- V5 und W9 vorbereiten. Reproduzierbare Tests mit erfundenen Daten, kontrollierter Uhr, zwei Profilen und zwei getrennten Browserkontexten einrichten. Zusätzlich zwei Tabs desselben Kontexts prüfen. Externe Dienste durch Attrappen ersetzen.
- Für jeden Fehler zunächst das aktuelle Fehlverhalten nachweisen. Die bisherigen 20 und 37 Prüfungen dauerhaft integrieren. Tatsächliche Revisionsbedingungen im Testserver prüfen.
- Vor einer Datenumstellung unabhängige geschützte Kopie und getesteten Rückweg vorsehen. Keine Gesundheitsdaten, Exporte, Zugangsdaten oder privaten Testbilder in Git aufnehmen.

**Abnahme** — Rückkehr zur Referenz in der Testumgebung möglich. Tests lassen sich ohne produktive Zugänge und Gebühren ausführen.

## 1 · Verlust lokaler Änderungen verhindern

**K1, K2, K4, W1, W2, W9, W11**

1. Vollständigen lokalen Zustand atomar sichern. Fehler melden und Rettungsexport bereitstellen. Schema validieren und Aufträge an Konto und Profil binden.
2. Erneute Anmeldung mit offenen Aufträgen ermöglichen. Explizites Trennen und Löschen getrennt behandeln. Restdaten bereinigen, sobald der gesicherte Zustand geklärt ist. Öffentliche Beispiele neutralisieren. Keine pauschale Löschung von Altbeständen.
3. Pro Entwurf die Person festhalten und konkurrierende Tabs koordinieren. Unbekannte Dateiversion, fehlende Datei und Erstanlage unterscheiden.
4. Rücksicherung in einer isolierten Umgebung prüfen. Erst nach Datenvergleich eine übernehmbare Fassung anbieten.

**Abnahme** — Nach Schreibfehler, Verbindungsabbruch, Ablauf der Anmeldung und Neustart ist jeder bestätigte Eintrag vorhanden oder ein ausstehender Auftrag sichtbar. Kein Profilwechsel verschiebt einen Entwurf. Keine Daten eines anderen Kontos werden eingemischt.

## 2 · Abgleich und Wiederholungen

**K3, W10, W11 sowie die Grundlage für W8**

- Datei und Revision als Paar behandeln. Bei Konflikten unabhängige Änderungen zusammenführen. Änderungen am selben Eintrag nur bei eindeutigem Ausgangsstand automatisch übernehmen.
- Unaufgelöste Fälle sichtbar lassen. Wiederholung desselben Auftrags muss ohne doppelte Buchung und ohne zusätzliche Zähler möglich sein. Bewusst wiederholte Mahlzeiten bleiben erlaubt.
- Letzten erfolgreichen Abgleich erst nach Bestätigung anzeigen. Statusdatei aus dem bestätigten Tagesstand ableiten.

**Abnahme** — Zwei Geräte ergänzen unabhängig, ändern gleichzeitig, verschieben gegen Löschen und verlieren eine Uploadantwort. Wiederholung nach vier Konflikten, späterer Neustart und Abgleich ergeben denselben nachvollziehbaren Bestand. Jede nicht übernommene Änderung bleibt auffindbar.

## 3 · Nährwerte und Produktzuordnung

**K5, K6, K7, W4, W5, W6, W12, V2**

- Gemeinsamen Rechenkern für normale Einträge, Schnellerfassung, Schätzer, Gruppen, Rezepte, Foto und Vorschau verwenden. Nicht geänderte Felder unverändert übernehmen. Rohwerte von Anzeigeformaten trennen.
- Erst nach Einführung der Schema- und Sicherungsprüfungen fehlende Werte, Einheiten und Herkunft eindeutig modellieren. Altdaten mit Nullwerten nicht automatisch umdeuten.
- Produktkorrekturen und GTIN prüfen. BLS-Einheiten und Zuckerregel an Referenzfällen absichern. Mengen, Ausbeute und nicht zugeordnete Zutaten transparent machen.

**Abnahme** — Kontrollrechnungen des Berichts bestehen einschließlich unverändert gespeicherter Pizza, 0,04 g Salz, Apfelvorschau, Honig, GTIN-Löschung und Portionswechsel. Keine rückwirkende Änderung bestehender Einträge. Möglicherweise beschädigte Altwerte nur mit gesicherter Quelle und eigener Entscheidung korrigieren.

## 4 · Zeiträume, Statistiken und Erinnerungen

**K8, K9, W3, W7, W8, V1**

- Eine gemeinsame Regel für belegte, pausierte und leere Tage sowie alle acht Größen. Anzeige von Zielbezug und Zeitraum präzisieren.
- Health-Datei mit Messzeit, Einheit, Profil und Gültigkeit verarbeiten. Bisherige Formate nachvollziehbar weiter lesen. Den bisherigen Kurzbefehl bis zur Abnahme der neuen Variante erhalten.
- Statusversand je Person nach bestätigtem Abgleich. Bei Fehlern letzten gültigen Wert und Alter nennen.

**Abnahme** — Kontrollwoche und Monatsbericht stimmen mit dem Protokoll überein. Alle 401 Tage sind berücksichtigt oder die Begrenzung ist vorher sichtbar. Tests um Mitternacht, bei Zeitumstellung, Wiederholung, falscher Einheit, fehlender Datei und Gerätewechsel bestehen.

## 5 · Bedienung, Wartbarkeit und Freigabe

**V3, V4, V5, V6**

- Vorhandene Bedienwege beibehalten. Fachlogik, Speicherzugriff, Quellen und Darstellung schrittweise trennen, sobald diese Bereiche ohnehin bearbeitet werden. Kein vollständiger Austausch des Programms erforderlich.
- Testdatenbestände vergrößern und Laufzeit messen. Hilfstexte und Versionsmarker aktualisieren. Vorherige Version und Rückweg dokumentieren.
- Alle bisherigen und neuen Fälle erneut ausführen. Echte Geräte separat mit Testprofilen abnehmen. Kamera, Fotoauswahl, Wischgesten, Bildschirmtastatur, Druck, Home-Bildschirm, parallele Synchronisation sowie Kurzbefehle mit Testdaten prüfen. Gebührenpflichtige Aufrufe bleiben außerhalb der Tests.

**Abnahme** — Keine offenen P1-Fälle, verbleibende Grenzen dokumentiert, Versionsangaben konsistent und Rückweg erprobt. Erst nach gesonderter Freigabe veröffentlichen.

## 6 · Eigenständige Folgeprojekte

**Z1 · GutEssen Data** — Kleine lesende Schnittstelle mit Textsuche, GTIN und Detailabruf. Ein Produkt liefert stabile ID, Quelle, Datenstand, Einheit, Bezugsgröße, Nährwerte und Kennzeichnung fehlender Werte. Im Tagebuch bleibt die beim Eintragen verwendete Kopie erhalten. Kein Schreiben von Profil- oder Gesundheitsdaten in den Produktbestand. Bei Ausfall bleiben bisherige Quellen verfügbar.

**Z2 · Native iOS-App** — Datenvertrag, Fachregeln, BLS-Daten mit Herkunft, Referenzfälle, Reihenfolge der Ansichten und vertraute Gesten übernehmen. Oberfläche, sichere lokale Speicherung, Anmeldung, Kamera, Gerätefreigaben, Hintergrundabgleich und HealthKit nativ entwickeln. Die Web-App bis zur Abnahme verfügbar halten.

1. Vollständig synchronisierten Export im Testbestand unverändert sichern. Original-IDs, Tagesschlüssel, Gruppen, Pausen, Profile, Einheiten, absolute Schätzungen, Korrekturen und unbekannte Felder erhalten.
2. In einen leeren nativen Bestand importieren. Kennungen, Anzahl je Profil und Tag sowie alle acht ungerundeten Werte einschließlich beider Zuckergrößen vergleichen. Ein zweiter Import darf keine Dubletten erzeugen.
3. Zunächst lesend vergleichen. Beim Wechsel nur ein schreibendes System zulassen, bis beide denselben Konflikttest bestehen. Bei Abweichung zur gesicherten Quelle zurückkehren.

**Z3 · HealthKit** — Mit lesendem Zugriff auf aktive Energie und Gewicht beginnen. Pro Gerät ausdrücklich ein Profil zuordnen. Schreiben von Ernährung nur als spätere, getrennt freizugebende Funktion. Je Eintrag und Messgröße eine stabile Synchronisationskennung mit Version vorsehen. Zeitpunkt der Mahlzeit und Zeitzone künftig erfassen. Bei Altbeständen ohne Uhrzeit keine genaue Messzeit erfinden. Gesamtzucker und tatsächliches Wasser fachlich von Zielanrechnung bzw. Getränkemenge unterscheiden. Salz nicht unverändert als Natrium übertragen. Nur eigene eindeutig zugeordnete Messungen ändern oder entfernen. Teilfehler pro Wert quittieren. Widerruf, Wiederanlauf, Änderung und Löschung mit Testdaten auf einem Gerät nachweisen.
