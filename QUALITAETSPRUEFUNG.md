## Nachprüfung am 18.12.2026

Alle Regressionen zu den neun K- und zwölf W-Fällen liefen erneut auf 02736a90903c7b5df3138c01902217a01ba1ca1f. Die folgende Bewertung ergänzt die Befundmatrix vom 17.12. W9 hat jetzt einen praktischen Mac-Nachweis für Download und Rückimport sowie negative Browsertests. Die grundsätzlichen Grenzen bei W1, W6, W7 und W11 bestehen fort.

| Priorität | Befund und Anwenderwirkung | Korrektur und Nachweis |
|---|---|---|
| P2 | Mac-PDF mit zusätzlicher Seite. Im Browser wirkten die Bildschirmhöhe, Flex-Anordnung, Tabellencontainer und vergrößerte Schrift auf die Druckaufteilung. Auch der Testhinweis konnte mitgedruckt werden. Der automatisierte Ausgangsfall erzeugte zwei Seiten, deren zweiter Teil Tabelleninhalt enthielt. | Gemeinsames A4-Drucklayout, wiederholte Tabellenköpfe, mit dem Inhalt wachsende Tabellen, Schrift und Abstände für Papier. Test 13 und Test 12. Sichtkontrolle des konkret gemeldeten Safari-Falls steht aus. |
| P2 | Erneutes Speichern des Profils konnte individuelle Nachkommastellen runden, ungültige Zeichen abschneiden und unbekannte Zielfelder entfernen. Relevant für persönliche Ziele und den späteren Datenwechsel. | Präzise Eingabewerte, vollständige Zahlenprüfung für Gewicht und individuelle Ziele, Übernahme unbekannter Zielschlüssel. Bekanntes Ziel lässt sich weiterhin durch Leeren auf Automatik setzen. Test 14. |
| P2 | Bei vollem lokalem Speicher konnte die angezeigte Person wechseln, obwohl der Browser die bisherige Auswahl behielt. | Wechsel erst nach bestätigter Speicherung. Bei Fehler bleibt das bisherige Profil gewählt. Test 14 sowie bestehende Fenstersperre aus Test 1. |

Jeweils mit synthetischen Daten reproduzierbar. Die Druckkorrektur ist unabhängig von Speicherung und Abgleich. Der Profilschutz ergänzt K2/K4. Die übrigen bestehenden Schutzmaßnahmen wurden im Gesamtlauf mitgeprüft. Ein Gerätewechsel mit offenen Konflikten und eine Rückkehr in den alten Schreibbetrieb mit inkompatiblen unbekannten Feldern bleiben Freigabehindernisse für den betroffenen Datenbestand.

---

# GutEssen V58 · Bewertung aller ursprünglichen Befunde

17.12.2026 · [5722cec](https://github.com/joesa1958/Naehrwerte/commit/5722ceca4f011b5a5c748580bfe969b47ea030ff) · Diese Bewertung ersetzt die früheren Zwischenstände. Ursachen und Reproduktionswege stehen weiter unten. Die Zahlen beziehen sich auf die Testdateien in tests/. Alle Bewertungen gelten für synthetische Daten.

- **A** – Vollständig behoben und geprüft für den beschriebenen Fehlerfall.
- **B** – Behoben, praktische Geräteprüfung erforderlich.
- **C** – Teilweise behoben, mit konkret benannter Restgrenze.
- **D** – Weiterhin offen, ohne wirksame Abhilfe.

| Fall | Status | Nachweis und verbleibende Grenze |
|---|---|---|
| K1 Abmeldung | B | 1, 11 · Abmeldung mit Aufträgen blockiert, Sitzungserneuerung simuliert. Kontorückkehr am Gerät prüfen. |
| K2 Lokaler Speicher | B | 1, 6, 11 · Speicherfehler sichtbar und Wiederholung getestet. Tatsächliche Safari-Speicherbereinigung bleibt außerhalb der Kontrolle der App. |
| K3 Konflikte | B | 2, 11 · Unabhängige Buchungen zusammengeführt. Gegensätzliche Bearbeitung, Löschung und abweichende Altaufträge stoppen. Reale Dropbox-Revisionen offen. |
| K4 Profil in mehreren Tabs | B | 1, 12 · Schreibsperre, Profilwechsel und Entwürfe. Safari und Home-Bildschirm können getrennte Speicher besitzen. |
| K5 Nährwertverlust | A | 3, 5, 10 · Acht Positionen vor und nach Bearbeitung, Upload und erneutem Laden. Unbekannt bleibt unbekannt. |
| K6 Zahlen und Genauigkeit | A | 3, 6, 10 · Dezimalzahlen, 0,04 g, negative und fehlerhafte Eingaben, Bezug und leere Werte. Zielrundung bleibt fachlich getrennt. |
| K7 Getränke | A | 3 · Honig, Knäckebrot und Mayonnaise nach Gramm, Getränk nach ml. Bestehende Kopien nicht umklassifiziert. |
| K8 Pause | A | 4 · Verschieben auf Ruhetag und Auswertung belegter Tage. |
| K9 Lange Protokolle | A | 4 · 399, 400, 401 Tage geprüft. Über der Grenze von 3.660 Tagen sichtbare Aufforderung zum Aufteilen. |
| W1 Datenschutz | C | 1, 12 · Cachebereinigung und isolierter Prüfstand. Gemeinsame Produktionsherkunft, unverschlüsselter Browserspeicher und alte Git-Stände bleiben. |
| W2 Datei und Schema | A | 1, 6, 7 · Kein automatisches Ersetzen fehlender Datei. Version, Datum, Struktur und Aufträge geprüft. Keine Aussage über beliebige beschädigte Fremdformate. |
| W3 Wochenwerte | A | 4, 10 · Fett und KH im Schnitt, unvollständige Tage gekennzeichnet. |
| W4 Zucker | A | 3, 10 · Vorschau und Bilanz mit gleicher Anrechnung. Fehlender Zucker begründet keinen Zielerfolg. |
| W5 Produktzuordnung | B | 3, 12 · GTIN, Duplikat, Löschen einer Nummer und falsche Produktantwort geprüft. Kameratest offen. |
| W6 Quellen | C | 3, 10 · Fehlende Einzelwerte sichtbar. Altdaten, unbestätigte Bezugsgrößen und Richtigkeit externer Etiketten bleiben unsicher. |
| W7 Health | C | 4 · Format, Einheit, Tag, falsches Profil in JSON, Unterbrechung und Wiederholung geprüft. TXT identifiziert keine einzelnen Messungen. |
| W8 Trinkstatus | B | 4 · Status nach Bestätigung, getrennte Dateien, Wiederholung und Revision geprüft. Reale Automation offen. |
| W9 Wiederherstellung | B | 1, 7, 8 · Passwortdialog repariert. Datei, Gegenkopie, Kontobindung, Manipulation, Abbruch, Profil- und Revisionsschutz sowie Neustart geprüft. Apple-Dateiauswahl offen. |
| W10 Wiederholung | A | 2 · Verlorene Antwort, vier Konflikte, keine Doppelzählung und Wiederanlauf. |
| W11 Offline | C | 1, 2, 11 · Arbeiten nach Laden, lokale Speicherung und erneute Verbindung geprüft. Kein garantierter Kaltstart ohne Internet. |
| W12 Rezept | A | 3, 5, recipe-portions · Ausbeute, Bruchteile, Übernahme, veraltete Rezeptbasis und Filtrat geprüft. Ohne bekannte Ausbeute ist eine Gewichtsberechnung weiterhin eine Schätzung. |

**Gesamt** · 10 A, 7 B, 4 C, 0 D. Kein reproduzierter ursprünglicher P1-Ausfall im Abschlusslauf. Die sieben Gerätevorbehalte und vier Teilbefunde bleiben bestehen.

## Bedeutung unvollständiger Daten

Ein Strich bedeutet unbekannt, ein Stern eine Summe nur aus bekannten Beiträgen. Eine erfasste Null bleibt 0. Für Tage mit teilweise bekannter Aufnahme wird der bekannte Anteil im Schnitt über die erfassten Tage verteilt und der Schnitt gekennzeichnet. Er ist keine Hochrechnung. Aus einer unvollständigen Bilanz lässt sich kein verlässliches Restbudget ableiten. Im Tages- und Wochenvergleich werden Zucker und Energie bei fehlenden Werten nicht als bestätigter Zielerfolg gewertet. Getränkevolumen bleibt messbar, selbst wenn der Wassergehalt fester Nahrung fehlt.

Die Markierungen gelten für die App einschließlich Druckansichten. Der Trinkstatus nennt zusätzlich unvollständige Größen. Alte Kurzbefehle können diese Zusatzinformation ignorieren. Eine Erinnerung kann daher auf der bekannten Mindestmenge beruhen. Historische Nullen werden nicht verändert. Inhalte der Originaldateien wurden nicht zur Prüfung herangezogen.

## Datenschutz und Betrieb

Eine Profilwahl trennt die Zuordnung, sie schützt nicht vor Einsicht durch andere Personen mit demselben Konto. Die Verschlüsselung der Sicherungsdatei erstreckt sich nicht auf lokale Arbeitsdaten, Sitzungsschlüssel oder den manuellen JSON-Export. Eine andere Anwendung derselben Herkunft könnte grundsätzlich auf denselben Speicher zugreifen. Vor einem Herkunftswechsel braucht jedes Gerät eine gesicherte Übergabe. Die Git-Historie wurde nicht umgeschrieben. Ein geschlossener Teststand beseitigt diese Grenzen im Produktivsystem nicht.

---

## Archiv · frühere Dokumentation vor dem abschließenden Gesamtlauf

# Nachprüfung V58 · 17.12.2026

Der V57-Bericht unten bleibt einschließlich Ursachen, Auswirkungen, Abhängigkeiten und Reproduktionswegen erhalten. Seine Zeilenangaben gelten nur für V57. Die folgende Tabelle beschreibt die Änderungen gegenüber diesem Befund. Zahlen in der letzten Spalte bezeichnen Dateien in tests/ mit dem entsprechenden Nummernpräfix. Die Stufenläufe und die Grenzen der Nachprüfung stehen im [Testbericht](TESTBERICHT.md). Ein implementierter Schutz ersetzt keine Geräteabnahme.

| Fall | Eingriff und erwartetes Verhalten | Regression und Restgrenze |
|---|---|---|
| K1 | app.js sperrt manuelles Trennen mit offenen Buchungen. Nach Sitzungsablauf bleibt das Journal für das bisherige Konto erhalten. | 1, 6 · echte Wiederanmeldung und veraltete V57-Revision prüfen |
| K2 | journal.js speichert Basis, Revision und Aufträge zusammen. Bei Schreibfehler Warnung, Sicherung und erneuter Versuch. | 1, 6 · Bei vollem Speicher Fenster offen lassen, flüchtige Daten können beim Schließen verloren gehen. |
| K3 | app.js prüft Ziel und Ausgangsstand. Unabhängige Buchungen zusammenführen, widersprüchliche Änderungen anhalten. | 2, 6 · Gesicherte lokale Fassung manuell vergleichen, keine automatische Feldwahl. |
| K4 | Ein schreibendes Fenster per Web Locks, feste Profilwahl im Fenster und Prüfung beim Buchen. | 1 · getrennte Geräte weiterhin über Revisionen, kein Passwortschutz zwischen Profilen |
| K5 | Schätzungen und Änderungen behalten auch unsichtbare Werte. | 3 · unter anderem 850 kcal, 110 g KH, 6 g Ballaststoffe und 4,5 g Salz nach Bearbeitung |
| K6 | nutrition.js prüft Zahlen und Bezugsgrößen vor Übernahme. Keine Rundung der gespeicherten Portionswerte. | 3, 6 · 0,04 g erhalten. Bestehende fachliche Zielrundung bleibt. |
| K7 | Neue BLS-Treffer nach Gramm der Quelle. Getränkevolumen nur bei passender Einheit, Lebensmittelwasser separat. | 3 · 100 g Honig mit 18,6 ml Wasser. Alte Einheiten bleiben unverändert. |
| K8 | Verschieben hebt Pause am Ziel auf. Belegte Tage zählen auch bei altem Pausenmarker. | 4 · Tages- und Wochenwerte vergleichen |
| K9 | Protokoll bis 3.660 Tage, darüber sichtbare Grenze. | 4 · mehr als 400 Tage, Schalttag und Kalenderwechsel |
| W1 | Neutrale Beispiele und Profile, Bereinigung von Health-Cache und Zugangsdaten beim Trennen. | 1 · teilweise offen. Gemeinsame Web-Herkunft, lokaler Klartext und frühere Git-Stände bleiben. |
| W2 | journal.js prüft Version, Zuordnung und Struktur. Fehlende Hauptdatei wird nicht automatisch angelegt. | 1, 6, 7 · abweichende Altdaten gesondert untersuchen |
| W3 | Wochenmittel enthält auch Fett und Kohlenhydrate. | 4 · vollständige Woche |
| W4 | Vorschau und Bilanz nutzen dieselbe Zuckeranrechnung. | 3 · 10,5 g ergeben bei halber Anrechnung 5,25 g |
| W5 | GTIN mit Prüfziffer und führenden Nullen, Dublettenprüfung und Auswahl. Entfernte Angaben bleiben entfernt. | 3 · echte Kamera ausstehend |
| W6 | Unbekannte Einzelwerte neuer Produkte bleiben null. Suchtreffer, Cache, Herkunft und Einheit differenziert behandeln. | 3 · OFF-Angaben und aus Packungstext geschlossene Einheit bleiben prüfbedürftig. Summen können unvollständig sein. |
| W7 | TXT und JSON lesen, fehlerhafte Einheiten und leere Dateien verwerfen, neueren gültigen Stand wählen, manuelles Gewicht schützen. | 4 · Im alten TXT fehlen eindeutige Messkennungen und Messzeit. Falsche Dateiablage oder doppelte Werte innerhalb einer Datei sind nicht sicher erkennbar. |
| W8 | Trinkstatus erst nach bestätigter Hauptdatei, mit Revisionsschutz und sichtbarem Fehler. | 4 · getrennte Dateien sind keine gemeinsame Transaktion. Kurzbefehle separat prüfen. |
| W9 | Verschlüsselte Sicherung, Prüfung vor Download, kontrollierter Import mit Gegenkopie und Revisionskontrolle. | 1, 7, 8 · Download und Rückweg auf echten Geräten offen. Kein automatisches unabhängiges Archiv. |
| W10 | Begrenzte Wiederholungen, offene Aufträge nach vier Konflikten, keine Doppelbuchung bei verlorener Antwort. | 2 · Abgleich erneut anstoßen |
| W11 | Fenster sperren und noch ausstehende Aktionen lokal halten. | 1, 2, 6 · geöffnete App offline nutzbar, Kaltstart ohne Netz nicht garantiert |
| W12 | Ausbeute und Stückanteile, Warnung bei fehlenden Mengen, Übernahme vorhandener Portionswerte mit Prüfung der Rezeptbasis. Filtrate geschützt. | 3, 5 und recipe-portions.cjs · ohne verlässliche Ausbeute bleibt die Berechnung eine Schätzung |

**P3.** Historische Zielstände werden nicht erfunden. Die automatische Untergrenze hat Vorrang vor Abrundung. Bekannte Bedienwege bleiben bestehen. Rechenfunktionen und lokaler Speicher sind getrennt testbar. Die große app.js, die Prüfung der externen Abhängigkeiten und Messungen auf den Zielgeräten bleiben Wartungsaufgaben. productRecord definiert eine lokale Schnittstelle für spätere Produktdaten, ohne das Folgeprojekt einzubinden.

---

## Archiv · ursprünglicher Prüfbericht

# GutEssen · Qualitätsprüfung der Web-App V57

14. Dezember 2026 · Prüfstand [07fadb7](https://github.com/joesa1958/Naehrwerte/commit/07fadb7feb9323802d5af34b95900bacab510f97) · Nur Dokumentation

**Urteil** — Die normale Portions- und Tagesrechnung ist in den geprüften Fällen korrekt. Die größten Risiken liegen im Verlust ungesendeter Änderungen, in der Zuordnung zur Person und im erneuten Speichern von Nährwerten. Vor einer Erweiterung sollten die neun P1-Befunde behoben werden. Die Tests belegen mögliche Fehlerwege. Sie belegen keinen Schaden an realen Tagebüchern.

## Prüfgrundlage und Beweisstärke

- **Praxis** bezeichnet einen ausgeführten Test in der isolierten V57, einschließlich Funktionsaufrufen im Browser. **Simulation** bedeutet ausgeführter Originalcode mit künstlichen Speicher-, Netzwerk- oder Datenzuständen. **Code** kennzeichnet die statische Prüfung. **Offen** bedeutet fehlenden Nachweis. Zeilen beziehen sich auf app.js dieser Revision, sofern keine andere Datei genannt ist.
- **Live** — Anmeldeseite von GitHub Pages geöffnet, ohne Anmeldung. Skript und CSS mit v=57 sowie version.json mit 57 stimmen mit main überein. Kein Bytevergleich der ausgelieferten Skripte und kein Nachweis für lokal zwischengespeicherte Installationen oder den produktiven Worker.
- **Unterlagen** — Übergabe vom 11.12. mit V51 (6a6840b), Projektübersicht, Verzeichnis, Konzept, Lastenheft, Entwürfen, Datenmodell, Bedienung, Technik, Entscheidungen, Kurzbefehlen, Projektgedächtnis, Verlauf, Versions- und Testunterlagen. Hauptdokumente und fachlich relevante Passagen ausgewertet. Für die neueren 34 Commits zählt der tatsächliche Stand auf main. Grafiken, historische Dialoge, ZIP und Git-Bundle wurden nicht einzeln vollständig nachgeprüft.
- **Dropbox** — Nur Übergabematerial und Metadaten der relevanten App-Dateien. Hauptdatei, Rezeptquelle, zwei Statusdateien, eine Health-Textdatei und ein früherer Konfigurationsdateiname sichtbar. Kein passender installierbarer Health-Kurzbefehl im geprüften Kurzbefehlsordner. Die Dateinamen belegen keine erfolgreiche Ausführung. Keine produktiven Inhalte als Testdaten, kein Upload, kein Öffnen von Schlüsseldateien.
- **Codeintegrität** — Git-Objektkennungen der geprüften Kopien von app.js, bls.json, ZXing, Worker und Integrationstest stimmen mit dem Quellbaum überein. Keine Änderung der App oder der bestehenden Dokumentation.

## Ausgeführte Prüfungen

| Nachweis | Ergebnis und Aussagekraft |
|---|---|
| Repository, `node tests/openai-integration.cjs` | 20/20 bestanden. Syntax, Fotoanteile, Datenbankvorrang, Mehrdeutigkeit, Korrekturen, Zucker, Wasser, Token und Auftragsarten mit simulierten Antworten. |
| Übergabe, tests/smoke-test.js | 37/37 bestanden. Loginansicht, Tag, Analyse, Erfassung, Menge, Verlauf, Profil, Einstellungen, Kurzbefehle, Rezepte, Schätzer, Mahlzeiten, Protokoll, Rezeptdetail, Trinkbuchung und Statusversand. Viele Ansichten nur über Textmerkmale geprüft. Dunkle Ansicht aufgerufen. |
| Reproduktion | V57 als quellcode neben tests und den erfundenen beispieldaten der Übergabe bereitstellen. Testkopie in Playwright mit WebKit statt lokal fehlendem Chromium ausführen. Unbekannte HTTPS-Ziele sperren. Im Testadapter Blob vor Übergabe an die Netzwerkattrappe mit await body.text() auslesen. Ohne diese Anpassung erhielt der Testadapter einen leeren Uploadtext. Keine Änderung am App-Code. Die Attrappe prüft keine echten Dropbox-Revisionen. |
| Ergänzende Browserläufe | WebKit unter Linux, de-DE, Europe/Berlin. Bei 390, 820 und 1440 Pixel Breite je neun Ansichten mit Inhalt und ohne horizontalen Überlauf des Gesamtdokuments. Heute, Analyse, Verlauf, Einstellungen, Eintragen, Bericht, Protokoll, Profil und Lebensmittel. Lokales Scrollen in Tabellen, Tastatur, Wischgefühl, VoiceOver und Druckbild offen. |
| Bedienung | Schätzgericht angelegt, erneut gespeichert und bestätigt gelöscht. Wechsel beider Profile, BLS-Eintrag mit 125,5 g, eigenes Lebensmittel angelegt und korrigiert, Suche nach Apfel über mehrere Quellen. Export als Datei heruntergeladen, geparstes JSON identisch mit der berechneten lokalen Sicht. |
| Produkt und Foto | Generiertes EAN-13-Bild 4006381333931 über decodeImageFile und productCode korrekt erkannt. Separater lokaler Worker-Test mit künstlichem Bildinhalt und abgefangener Gegenstelle ergab bei Drosselung 429, bei unvollständiger Antwort und falschem Schema jeweils 502. Keine kostenpflichtige Anfrage. |
| Datenbank | Alle 7.140 BLS-Zeilen mit eindeutigen Codes und exakten Namen, acht nichtnegativen Zahlen, kein Zucker über KH um mehr als 0,11 g. Zusätzlich ein lokaler Eintrag in BLS_EXTRA. Keine analytische Prüfung der Laborwerte oder aller Produktvarianten. |
| Datumslogik | Schaltjahr, Jahreswechsel und beide Berliner Zeitumstellungen 2026 mit dadd korrekt. Tagesverschiebung und Trennung der Personen im Datenmodell geprüft. Mehrtabbetrieb siehe K4. |
| Synchronisation | Nach künstlichem Netzfehler blieb ein Auftrag lokal erhalten. Nach Revisionskonflikt blieben zwei unabhängige Ergänzungen erhalten. Gegenfälle folgen unten. Keine echte Dropbox-Sitzung. |

### Kontrollrechnung

Für 125 g mit je 100 g angegebenen Werten (200 kcal · 10 g Eiweiß · 8 g Fett · 22 g KH · 6 g Zucker · 3 g Ballaststoffe · 0,4 g Salz · 50 g Wasser) ergab die Anwendung wie erwartet 250 kcal, 12,5 g Eiweiß, 10 g Fett, 27,5 g KH, 7,5 g Zucker, 3,75 g Ballaststoffe, 0,5 g Salz und 62,5 ml Lebensmittelwasser. Bei g=null gelten absolute Werte. Die unabhängige Tagesrechnung der Übergabe ergab 1.713 kcal. 100 ml Getränk zählen als 0,1 l, die Flüssigkeitsbilanz nutzt das volle Trinkvolumen. Absolutschätzungen liefern derzeit kein Wasser.

Für den Zeitraum 1.–7. Januar 2024 wurden am 2., 3. und 4. Januar 200, 500 und 800 kcal erfasst. Bei 2.000 kcal Ziel sind 1.500 kcal insgesamt, 500 kcal je erfasstem Tag und 4.500 kcal unter Ziel korrekt. Woche, Monat und Protokoll liefern den richtigen kcal-Schnitt. Fett 8/10/10 und KH 20/40/40 g ergeben 9,33 und 33,33 g. Das Protokoll zeigt 9,3 und 33,3, der Monat gerundet 9 und 33, die Woche versagt bei beiden Werten.

**Formelprüfung** — entryVals und sumVals (229–246) skalieren mit Menge/100 und summieren vor Anzeige. goalsOf (250–273) verwendet 10 × kg + 6,25 × cm − 5 × Kalenderalter + 5 bzw. −161, Aktivitätsfaktor und prozentuale Unterdeckung. Die Übergabeprobe ergab 1.697 Grundumsatz und 2.020 Ziel-kcal. Eiweiß 1,6 g/kg, Fett 30 % der automatischen Energie / 9, KH als Rest / 4 mit Untergrenze null, Flüssigkeit 35 ml/kg auf 0,1 l, Zucker 50, Ballaststoffe 30 und Salz 6 g. Individuelle Vorgaben überschreiben Einzelziele. Bei eigenem kcal-Ziel bleibt das automatische Fett vom ursprünglichen Ziel abhängig. Prognose mit 7.000 kcal/kg und konstanter Differenz, keine Anpassung durch Aktivitätsenergie. Das sind Programmregeln, keine medizinische Bewertung.

**Weitere Rechenwege** — ½ und 1½ TL zu 2,5 und 7,5 g sowie „Stück 45,5 g“ korrekt verarbeitet. Rezeptanteil nach Portionen oder Gewicht geteilt durch zugeordnete Zutatenmasse. Gruppen runden Gramm auf Zehntel und Stückzahlen auf halbe Schritte. Der Schätzer passt Fett mit 9 kcal/g an. Fehlende kcal im eigenen Lebensmittel werden aus Fett × 9, KH und Eiweiß × 4 sowie Ballaststoffen × 2 geschätzt. Open Food Facts nutzt kcal oder kJ / 4,184. Natürlicher Zucker wird gemäß Projektentscheidung bei ausgewählten BLS-Produkten halb auf das Limit angerechnet. Gesamtzucker und angerechneter Zucker sind verschiedene Größen.

## P1 · Kritisch

Jeder Abschnitt nennt Nachweis, Ursache, Auswirkung, Abhilfe, Abhängigkeit und Abnahmetest. Die Testfälle sind ausschließlich mit isolierten Daten auszuführen.

### K1 · Offene Änderungen verschwinden bei Abmeldung

**Simulation, 424–436, 2187.** Einen noch offenen Auftrag speichern, Zugriffstoken auslaufen lassen und beim Erneuern invalid_grant zurückgeben. logout leert die Warteschlange im Speicher und auf dem Gerät. Manuelles Trennen benutzt denselben Weg. Damit kann eine offline erfasste Mahlzeit unwiederbringlich fehlen.

**Abhilfe und Test** — Anmeldung und Löschung lokaler Daten trennen. Ausstehende Änderungen geschützt ans ursprüngliche Konto binden, Export und erneute Anmeldung anbieten. Nach Neustart und Wiederanmeldung genau einmal senden, bei anderem Konto sperren. Gemeinsam mit K2 und W1.

### K2 · Lokales Speichern kann unbemerkt scheitern

**Simulation, 18–20, 365–376.** Schreibfehler für localStorage simulieren. Ein Auftrag erschien im Arbeitsspeicher, dauerhaft lagen null vor. lsSet verschluckt Fehler. Basis, Revision und Warteschlange werden getrennt geschrieben. Bei nur teilweise erfolgreichem Schreiben droht eine alte Basis zu einer neuen Revision.

**Abhilfe und Test** — Zusammengehörigen Stand transaktional sichern, Fehler sichtbar machen und Rettungsexport ermöglichen. Schreibfehler an jeder Teiloperation sowie Neustart ohne Netz prüfen. Entweder vollständiger alter oder vollständiger neuer Stand. Grundlage für K1, K3 und K4.

### K3 · Konflikte können Änderungen lautlos verwerfen

**Simulation und Code, 312–360, 441–510.** Gerät A bearbeitet einen Eintrag, Gerät B löscht oder verschiebt ihn vorher. Nach Konflikt findet set die alte ID am alten Tag nicht, der folgende Upload wird dennoch bestätigt und die Warteschlange geleert. Im Test fehlte die erwartete Änderung bei Status ok. Bei Änderungen am selben Feld gewinnt der spätere Auftrag. Zusätzlich kann eine getrennt nachgeladene Revision zu einem anderen Dateistand gehören.

**Abhilfe und Test** — Ursprungswert und Version mitführen, fehlendes Ziel erkennen, ungelöste Operation erhalten und Konflikt anzeigen. Nur nachweislich zusammengehörige Daten und Revisionen schreiben. Löschen gegen Ändern, Verschieben gegen Ändern, zwei Feldänderungen und unabhängige Ergänzungen in beiden Reihenfolgen prüfen. Benötigt K2 und die Eingangsprüfung aus W2.

### K4 · Falsche Person in zwei Tabs

**Praxis, 379, 2188–2190, 2310–2316.** In Tab A unter Profil A eine Schnellerfassung beginnen. Im zweiten Tab desselben Browserprofils zu B wechseln. In A speichern. Der Testeintrag landete nur bei B. who liest beim Speichern die gemeinsam geänderte Auswahl. Auch die Warteschlangen zweier Tabs arbeiten mit getrennten Speicherabbildern.

**Abhilfe und Test** — Person beim Öffnen an den Entwurf binden, beim Wechsel eindeutig anzeigen und vor widersprüchlichem Speichern stoppen. Schreibzugriff zwischen Tabs koordinieren. Den Zweitabtest mit Mahlzeit, Profil und Foto wiederholen. Keine fremden Einträge oder verlorenen Aufträge. Zusammen mit K2/K3.

### K5 · Erneutes Speichern löscht Nährwerte

**Praxis, 1179–1191, 1401–1405, 1816–1843, 2310–2316.** Pizza Margherita normal schätzen, öffnen und ohne Änderung speichern. 850 kcal bleiben, aber 110 g KH, 6 g Ballaststoffe und 4,5 g Salz werden alle zu null. Der Schnelleditor ersetzt den gesamten Vektor durch vier sichtbare Werte und Nullen.

**Abhilfe und Test** — Nur tatsächlich geänderte Felder aktualisieren. Unverändertes Speichern und reine Umbenennung müssen alle acht Werte exakt erhalten. Alle Schätzgerichte und eigene Schnelleinträge prüfen. Bereits verlorene Werte nur aus gesicherten Versionen vergleichen, nie pauschal ergänzen. Zusammen mit K6.

### K6 · Fehlerhafte Zahlen und Präzisionsverlust

**Praxis und Simulation, 27–30, 227–246, 532–547, 1211–1224, 2151–2164.** Eigenes Produkt mit kcal „abc“, Zucker −5 und Salz 0,04 anlegen. Ergebnis 0 kcal und negativer Zucker. Nur kcal korrigieren und erneut speichern. Salz wird 0, weil der Editor gerundete Werte zurückschreibt. Auch der Produktimport rundet 0,04 auf 0. Leere Felder, unlesbare Zahlen und echte Nullen sind schwer unterscheidbar. Dadurch können Summen zu niedrig sein.

**Abhilfe und Test** — Eingaben vollständig parsen, negative und nicht endliche Werte sperren, Zucker über KH und offenkundige Ausreißer kennzeichnen. Unbekannt getrennt speichern. Nur für die Anzeige runden. Tests mit Komma, Punkt, Text, Leerfeld, echter Null, negativem Wert und 0,04 × 10 Portionen. Basis für K5, W5, W6 und die spätere Schnittstelle.

### K7 · Feste Lebensmittel zählen als Getränk

**Praxis, 192–193, 229–235.** Die Namenssuche erkennt „Nektar“ in Blütenhonig (Nektarhonig). Für die Menge 100 werden 100 ml Getränk statt 18,6 ml Lebensmittelwasser je 100 g gebucht. Weitere Treffer sind Knäckebrot mit Milch und Mayonnaise mit Zitronensaft. Einheiten und Flüssigkeitsbilanz werden falsch. Zudem sind Werte pro 100 g nicht ohne Weiteres Werte pro 100 ml.

**Abhilfe und Test** — Bezugsgröße und Getränkeeigenschaft getrennt führen. BLS standardmäßig je 100 g, geprüfte Zuordnung für Getränke, Dichte nur bei belegter Umrechnung. Honig, Brot, Milch, Wasser, Saft, Pulver und Mischgerichte prüfen. Bestehende Einträge unverändert lassen. Mit K6/W6.

### K8 · Pausentag verschluckt verschobene Mahlzeit in der Statistik

**Simulation, 315–336, 886–887, 1237–1254, 2004–2044.** Leeren 29.02.2024 pausieren und 400 kcal vom Vortag hinein verschieben. Der Tag enthält 400 kcal und bleibt pausiert. Das Protokoll zählt ihn, Woche und Monat schließen ihn aus. Die Schaltfläche zum Aufheben ist bei belegtem Tag verborgen. add entfernt eine Pause, set mit moveTo nicht.

**Abhilfe und Test** — Pausenregel zentral für Anlegen, Verschieben, Gruppen und Abgleich anwenden. Widersprüche in Altständen sichtbar machen. Tageswert, Woche, Monat, Protokoll und Trinkstatus müssen übereinstimmen. Mit K3/W3.

### K9 · Lange Protokolle enthalten unbemerkt nur 400 Tage

**Praxis, 2032–2055, 2257.** 01.01.2024 bis 04.02.2025 auswählen. Ein Testeintrag am 401. Tag fehlt, einzeln ist er sichtbar. Die Schleife bricht bei 400 ab, der Titel nennt den vollen Zeitraum. Der Schnitt ist unvollständig.

**Abhilfe und Test** — Vollständig abschnittsweise berechnen oder den Zeitraum vorab klar begrenzen. 399, 400, 401 und 730 Tage mit Einträgen an beiden Enden prüfen, einschließlich Titel und Druckvorschau. Mit K8 und W3.

## P2 · Wesentlich

| ID und Nachweis | Ursache, Reproduktion und Auswirkung | Lösung, Abhängigkeit und Regression |
|---|---|---|
| W1 · Datenschutz, Code und Simulation, 202–205, 276–287, 424–429, 1849, 2103, 2258–2259 | Öffentlicher Code enthält Vornamen, Musterprofile und ein laut Übergabe aus einer realen Datei stammendes Beispiel. Echtheit und Zuordnung der Zahlen nicht verifiziert. Nach Abmeldung blieb der Health-Cache im Test bestehen. Der lokale Fotozugang wird separat entfernt. Daten und Tokens teilen den Browserspeicher derselben Herkunft mit anderen Projekten. Profilwahl bietet keinen Zugriffsschutz. | Mit K1 zuerst offene Daten sichern. Beispiele vollständig synthetisieren und frühere Fassungen gesondert bewerten. Eigene Herkunft und begrenzte Zugriffsrechte vorsehen. Nach Kontowechsel dürfen alte Health-Werte, Entwürfe und Zugänge nicht erscheinen. Test mit zwei künstlichen Konten. |
| W2 · Fehlende Datei und Schema, Simulation und Code, 206–222, 441–450, 484–499 | Bei fehlender Hauptdatei wurde automatisch eine neue aus dem lokalen Stand geschrieben. Eine absichtliche Entfernung oder ein anderer Kontokontext kann so einen veralteten Bestand erhalten. ensureDoc macht selbst aus einer unbekannten Version 3 eine Version 2 und entfernt alte Zielfelder. Keine vollständige Strukturprüfung. | Vor K3 Erstanlage von Wiederherstellung unterscheiden. Fremde Versionen oder defekte Strukturen nur lesend öffnen. Leere, fehlende und beschädigte Datei sowie v1/v2/v3 prüfen. Ohne Freigabe kein Ersatzupload bei unbekannter Vorgeschichte. |
| W3 · Wochenwerte fehlen, Praxis, 1248–1269 | vHistory mittelt sechs Schlüssel, nutGridInner benötigt auch f und c. Bei vollständigen Daten steht zweimal NaN. Die Werte sind weiterhin vorhanden. | Gemeinsame Feldliste für alle Auswertungen. Kontrollwoche oben muss 9 bzw. 33 g anzeigen. Leere und pausierte Woche ohne ungültige Zahlen. Mit K8/K9. |
| W4 · Zuckervorschau, Praxis, 240–242, 1127–1149 | 100 g Apfel roh bei 47,9625 g angerechnetem Zucker. „Danach“ zeigt 58 g, gespeichert werden korrekt 53,2125 g. In der normalen Vorschau fehlen Produkt-ID und Name. Die Verarbeitungsregel über Namensfragmente kann außerdem verarbeitete Produkte falsch einordnen. | Eine gemeinsame Berechnung für Vorschau und Buchung, Gesamtmenge separat beschriften. Apfel, Saft, Trockenobst, umbenanntes Produkt, eigene Ware und Foto vergleichen. Mit K7. |
| W5 · Produktzuordnung, Praxis und Code, 349–355, 548–554, 629–633, 686–695, 2153–2164, 2423 | EAN im eigenen Produkt leeren und speichern. Die alte Nummer bleibt durch Zusammenführen mit dem alten Objekt erhalten. Gleiches Risiko bei Marke. Doppelte EAN werden nicht verhindert, erster aktiver Treffer gewinnt. Manuelle Eingabe prüft nur Mindestlänge, fremden Antwortcode akzeptiert die Produktabfrage. | Löschen ausdrücklich übertragen, GTIN als Zeichenfolge samt führenden Nullen prüfen, bei Mehrdeutigkeit Auswahl verlangen. Entfernen, zwei gleiche Nummern, falsche Prüfziffer, abweichende Antwort und lokale Korrektur testen. Mit K6/W6. |
| W6 · Quellenqualität, Code und Simulation, 184–193, 530–564, 965–976, 1058–1077 | BLS ist ein lokaler abgeleiteter Auszug. Markenwerte können unvollständig sein. OFF ohne Energie entfällt, fehlende Einzelwerte erscheinen als 0. Einheit über Packungstext geschätzt. Gleiches Produkt kann aus mehreren Quellen erscheinen. Nach Ausblenden eines OFF-Produkts verhindert sein vorhandener Schlüssel teilweise die erneute Zwischenspeicherung. | Quelle, Stand, Bezugsgröße und Korrekturen getrennt halten. Identische Nummern gruppieren, Namen nur als Hinweis nutzen. Ausblenden und Wiederfinden per Text und Scan, fehlende Energie, 100 ml, 429 und Offlinefall mit Attrappen prüfen. Mit W5/K6. |
| W7 · Health-Import, Simulation und Code, 250–256, 275–310, 2079–2117, 2455 | TXT enthält keine verbindliche Person, Messzeit oder Einheit. Maßgeblich sind Dateiname und Uploadtag. 418 kJ und 150 lb wurden als 418 kcal und 150 kg übernommen. 12:30 vor 75 kcal ergab 117, „1.234 kcal“ ergab 1. Zwei gleiche 100er-Zahlen ergeben 200. Alter Gewichtswert kann einen gleich datierten manuellen Wert verdrängen. Fehler lassen Cache stehen, leere Datei kann gültige Werte ersetzen. | Mit W1/W8 versioniertes Format mit Profil, Zeitraum, Messzeit je Wert, Einheit und Erstellungszeit. Unvollständige Dateien ablehnen, letzten gültigen Stand mit Alter zeigen. Mitternacht, Wiederholung, falsche Person, leere Datei, alte TXT neben neuer JSON, fehlendes Gewicht und Verbindungsabbruch prüfen. |
| W8 · Trinkstatus, Code, 1850–1855, 2060–2073, 2467–2484 | Eigene Datei wird zeitversetzt überschrieben, Schreibfehler bleiben unsichtbar. Vergleichssignatur ohne Person, kein gesicherter Neuversand nach jedem reinen Fremdabgleich. Veraltetes Gerät kann aktuellen Status verdrängen. | Nach K3/K4 pro Person und bestätigter Revision senden. Fehler anzeigen und erneut versuchen. Zwei identische Tageswerte, Wechsel vor Zeitablauf, parallele Geräte, Pause und Neustart prüfen. |
| W9 · Wiederherstellung, Praxis und Code, 1388–1390, 2325–2329 | Download enthält die gesamte lokale Sicht beider Profile als lesbare Datei. Kein geführter Rückimport, keine automatische unabhängige Sicherung und keine geprüfte Rücksicherung im Programm. Export ist kein Abbild von Zugangsdaten, Warteschlange oder Health-Cache. | Mit W2/K2 geschützte Sicherung, Prüfbericht und Rücksicherung zuerst gegen eine leere Testumgebung. Anzahl, IDs, alle Summen, Gruppen und Korrekturen nach Rundreise vergleichen. Beschädigte Kopie darf den Originalstand nicht ersetzen. |
| W10 · Wiederholungen und Konfliktstatus, Simulation und Code, 312–348, 477–523, 1048–1056, 2303–2306 | Vier Konflikte setzen intern ok und lastSync, obwohl die Oberfläche bei offener Warteschlange korrekt warnt. Zweimaliges add mit gleicher ID ergibt einen Eintrag, aber zwei Nutzungen. Nach zwischenzeitlichem Verschieben kann die ID am Ursprung erneut entstehen. Wiederholte echte Bedienaktionen erzeugen neue IDs. | Im Rahmen von K3 bestätigte Operationen eindeutig kennzeichnen. Erfolg nur bei Bestätigung, Doppeltipp abfangen. Antwortverlust, vier Konflikte, Replay nach Verschieben und bewusst zweimal gebuchte identische Portion testen. |
| W11 · Offline und mehrere Tabs, Code und Simulation, 365–376, 477–513, 2447–2484 | Geöffnete App kann Änderungen vormerken. Ein Start ohne Netz ist mangels Service Worker nicht garantiert. Neue Suchdaten, BLS beim ersten Laden, Fotos und Dropbox können fehlen. Beim Schließen eines Tabs kann dessen lokaler Stand von einem anderen verdrängt werden. | K2/K4 zuerst. Lokal gesicherte und noch ausstehende Aktionen klar trennen. Test mit Flugmodus vor und nach Laden, zwei Tabs, Neustart und Wiederverbindung. Offline-Start nur bei tatsächlichem Bedarf ergänzen. |
| W12 · Rezept und Portionsangaben, Code, 842–845, 1475–1482, 1539–1546, 1638–1643, 1762–1765, 2216–2223 | Grammanteil basiert auf zugeordneten Zutaten, Gewichtsverlust beim Garen und nicht zugeordnete Zutaten fehlen. Beim Speichern als Mahlzeit fallen absolute Schätzungen ohne Gramm heraus. Stückzahl und tatsächliches Gewicht können beim Skalieren auseinanderlaufen. | Mit K5/K7 ausgeschlossene Bestandteile und geschätzte Ausbeute zeigen, optional gewogenes Endgewicht verwenden. 1.000 g roh, 800 g fertig, 200 g gegessen ergeben 25 % des fertigen Gerichts. Zusätzlich ¼ Stück und gemischte Mahlzeit mit Schätzung prüfen. |

## P3 · Verbesserungen

| ID und Nachweis | Ursache und Wirkung | Empfehlung und Test |
|---|---|---|
| V1 · Historische Ziele, Code, 250–273, 1237–1273, 2004–2025 | Aktuelles Gewicht und heutige Ziele gelten rückwärts. Bei Profiländerung können Solltage früherer Monate wechseln. Schon ein Getränk zählt als erfasster Tag. Die Serie beginnt unabhängig von der gewählten Woche heute bzw. gestern. | Nach W3 Berechnungsbasis beschriften, ggf. Ziele mit Gültigkeitsdatum führen. Zielwechsel und reine Trinktage in zwei Monaten prüfen. Keine historischen Ziele erfinden. |
| V2 · Rundung und Profil, Praxis und Code, 257–266, 2424–2432 | 40 Jahre, männlich, 180 cm, 70,3 kg, Faktor 1,2 und 20 % ergeben Untergrenze 1.633, gerundet 1.630 kcal. Geburtsjahr nur nach unten beschränkt. Individuelle Ziele können untereinander widersprüchlich sein. | Mit K6 Untergrenze nach Rundung beachten, unplausible Kombinationen melden. Beide Formelvarianten, Grenzwerte, Zukunftsjahr und individuelle Makros prüfen. |
| V3 · Bedienung, Praxis und Code, 774–780, 996–1005, 1431–1452, 2252–2255 | Gemeinsame Lebensmittel und Favoriten sind gewollt. Ohne eigene letzte Menge kann die zuletzt gemeinsam gespeicherte Menge vorgeschlagen werden. Einzelnachweise, Gruppen und Wischlöschen haben unterschiedliche Bestätigungen. | Mit K4 Person und Menge vor Übernahme erkennbar halten, kurzzeitiges Rückgängigmachen anbieten. Auf echtem iPhone, iPad und Mac mit großer Schrift, Tastatur, Wischen und VoiceOver prüfen. |
| V4 · Wartung und Geschwindigkeit, Code, 372–376, 462–475, 978–985, 1431–1452, 2296 | Große gemeinsame Datei, vollständige Kopien, komplette Seitenneuzeichnung und Upload des gesamten Bestands. Mehrfachaktionen wiederholen die Arbeit. myStats betrachtet bis zu 120 belegte Datumsschlüssel. Kein belastbarer Langzeittest. | Nach K2/K3 zusammengehörige Änderungen bündeln. Mit synthetischen 1-, 3- und 5-Jahres-Beständen Zeit, Speicher und Uploadgröße erfassen. Erst danach weitere Optimierung. |
| V5 · Version und Tests, Code und Praxis | CLAUDE.md nennt V51/V52, README beschreibt teils alten Health-Pfad und Entwicklungszweig, Manifest-Icons v56. Kein Testworkflow im untersuchten Baum. Übergabetests extern, Repository-Test extrahiert Programmteile. Alle bisherigen Tests bestehen trotz K1–K9. | Nach Freigabe Versionsprüfung, feste Testdaten und neue Regressionen im Repository verankern. Vor Release Versionsmarker vergleichen, lokalen Browserlauf und Update mit offenem Entwurf prüfen. Abhängig von allen fachlichen Korrekturen. |
| V6 · Abhängigkeiten und Fehlermeldungen, Code, 360, 636–685, 965–975, 1849–1907, Worker 36–74 | replaceAll ohne festgestellten Bedienweg, manuelle ZXing-Einbindung, teils leere Fehlerbehandlung. Foto-Worker prüft Schema und Größe, aber keine fachlichen Obergrenzen. Betriebsseitige Kostenlimits unbekannt. | Nach K6/W7 Fehler nach Quelle unterscheiden. Abhängigkeiten und Lizenzen dokumentieren, ungenutzten Code erst nach Referenztest entfernen. Ladefehler, unlesbares Etikett, überhöhte Werte und Zeitüberschreitung mit Attrappen testen. |

## P4 · Perspektive

| ID | Ausgangslage und Risiko | Empfehlung und Abnahme |
|---|---|---|
| Z1 · GutEssen Data | Produktquellen, IDs, Einheiten und Oberfläche sind in app.js gekoppelt. Eine externe Aktualisierung könnte lokale Korrekturen verdrängen. | Nach K6/K7/W5 einen ausschließlich lesenden Adapter für Text, GTIN und stabile Quell-ID vorsehen. Version, Bezugsmenge, Einheit, fehlende Werte und Herkunft übergeben. Lokale Korrekturen haben Vorrang. Test mit künstlichem Anbieter, geändertem Produkt und Ausfall. Eigenständiges Projekt ohne Zugriff auf Tagebücher. |
| Z2 · Native App | Browserzustand, HTML und Gerätefunktionen sind eng gekoppelt. Ein Neuschreiben ohne Vergleich kann Einträge verändern. | Nach W9/V5 Datenvertrag und Referenzfälle übernehmen. UI, lokale Speicherung, Kamera, Anmeldung und Synchronisation nativ umsetzen. Referenzimport zweimal ausführen, alle Felder und Tageswerte vergleichen. Details im Reparaturplan. |
| Z3 · HealthKit | Derzeit kein Schreiben von Ernährungswerten. Eine künftige Übertragung ohne Zuordnung könnte Personen oder Messungen vermischen. | Nach K4/W7/Z2 zunächst nur lesen. Schreiben optional separat freigeben. Ein fest gebundenes Profil, stabile Identität pro Eintrag und Messgröße, Version und Quittung. Wiederholung, Änderung, Löschung und Widerruf auf Testgerät prüfen. |

## Sicherheit und Grenzen

**Öffentliches Repository** — Keine produktive Tagebuchdatei und kein erkennbarer privater API-Schlüssel im geprüften Stand. Zusätzlich 86 über main erreichbare Commitantworten auf typische Schlüsselpräfixe und direkt zitierte 64-stellige Hexwerte geprüft, ohne Treffer. Bei vier Commits fehlten einzelne Patches. Kein lückenloser Ausschluss für alte Objekte, andere Zweige, Bilder, Protokolle oder Betriebsgeheimnisse. Die öffentliche Dropbox-App-Kennung ist vom privaten Zugang zu unterscheiden. Die Übergabe weist auf die Herkunft eines Beispiels hin. Werte und persönliche Einzelheiten werden hier bewusst nicht wiederholt.

**Schutzgrenzen** — OAuth mit PKCE, Dropbox-Revisionen und getrennter Foto-Worker sind sinnvolle Grundlagen. Der Code sendet Foto und optionalen Hinweis an den Worker. Im Worker steht store=false. Das belegt keine vollständige Löschung bei Dienstleistern. Geheimnisse der Gegenstelle, Rechte der Dropbox-App, historische Schlüsselgültigkeit, Versionsaufbewahrung und tatsächlich laufende Konfiguration wurden nicht geprüft. Keine externen Zugangsversuche.

**Health** — Nur der Import aktiver Energie und Gewicht sowie eine separate Statusdatei für Erinnerungen sind vorhanden. Wiederholtes Lesen ersetzt den Stand je Profil. Es entstehen keine neuen Ernährungsdatensätze in Apple Health. Änderungen oder Löschungen im Tagebuch lösen dort ebenfalls nichts aus. Die Kurzbefehl-Anleitung nennt Gewicht aus den letzten Tagen und Energie von heute. Ausführungszeit, tatsächliche Einheiten, Überschreiben statt Anhängen, Berechtigungen und Automation beider Geräte bleiben offen.

**Weitere Grenzen** — Keine produktiven Daten auf Dubletten oder frühere Fehler geprüft. Keine echte Anmeldung, keine tatsächliche Wiederherstellung, kein Test mit zwei physischen Geräten, kein echter Kamera-Livestream, keine realen Produktantworten oder KI-Aufrufe. Keine Prüfung sämtlicher historischen Versionen, Rezeptvarianten, Touch-Gesten, Betriebssystemstände, Drucker oder Lastfälle. Tests der Kernwege sind kein Nachweis für jede Eingabekombination. Die zusätzlichen Prüfungen sind oben als reproduzierbare Fälle beschrieben, noch nicht als dauerhafte Tests eingecheckt.

Technische Referenzen für die Folgestufen sind [Browserspeicher und Grenzen](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [HealthKit-Berechtigungen](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) und [HealthKit-Synchronisationskennung](https://developer.apple.com/documentation/healthkit/hkmetadatakeysyncidentifier). Datenquellen und Lizenzen siehe [README](README.md).

[Projektstatus](PROJEKTSTATUS.md) · [Reparaturplan](REPARATURPLAN.md)
