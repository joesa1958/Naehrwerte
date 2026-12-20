# GutEssen V66 · Lebensmittel aus Text importieren

20.12.2026 · Zweig `claude/project-thread-1ihrqp` · Ausgang: V65 produktiv auf main `f014319` · Rückweg: main bleibt V65, bei späterer Veröffentlichung Zweig `referenz-v65-f014319`

## Freigabe

Am 20.12.2026 hat die Projektleitung V66 nach dem iPhone-Test freigegeben („Test bestanden – Freigabe“). V66 steht ohne `pruefung/` auf main. Rückweg-Zweig `referenz-v65-f014319` ist angelegt. Keine Datenumstellung.

## Ergebnis und Empfehlung

**Freigabe von V66 empfohlen, sobald der kurze iPhone-Test (Abschnitt 6) ohne Befund ist.** Alle automatischen Prüfungen sind grün (Chromium), darunter die neue Gruppe „Text einfügen“ mit 36 Prüfungen. Nicht veröffentlicht, main unverändert auf V65. Datenformat unverändert (keine neuen Felder in naehrwerte.json), keine Datenumstellung.

## 1. Bedienung

- Eingabemaske „Neues Lebensmittel“: unter „Foto machen“ / „Aus Fotos wählen“ neue Taste **„Text einfügen“** über die volle Breite mit Zwischenablage-Symbol. Sie erscheint auch ohne GutEssen-Zugang (die Auswertung braucht keinen).
- Antippen öffnet ein Textfeld. Dazu „Aus Zwischenablage“ (wenn der Browser das erlaubt; sonst lang ins Feld tippen › Einfügen), „Übernehmen“, „Vorlage für ChatGPT/Claude kopieren“, „Schließen“.
- „Übernehmen“ füllt die **bestehende** Maske: Name, Marke, Gramm/Milliliter, kcal, Fett, KH, Zucker, Ballaststoffe, Eiweiß, Salz, Wasser, Einheiten (z. B. „Scheibe 45“). Danach steht eine Rückmeldung über der Maske: übernommen / bleibt unbekannt / **Bitte prüfen** (orange). Betroffene Felder sind orange umrandet.
- **Nichts wird gespeichert**, bis „Speichern“ bzw. „Speichern und eintragen“ getippt wird. Alle Felder bleiben wie gewohnt änderbar; Strichcode, Scannen, kcal-Berechnung und Weiterleitung zur Mengenseite unverändert.
- „Werte ändern“ (bestehende Lebensmittel) bleibt ohne Textimport, wie bisher.

## 2. Auswertung (lokal, textimport.js)

Läuft vollständig auf dem Gerät, ohne KI und ohne Netzverbindung, keine Kosten.

| Erkannt | Beispiele |
|---|---|
| Bezeichnungen deutsch/englisch | Energie, Brennwert, Kalorien, Energy, Calories · Fett, Fat, Total Fat · Kohlenhydrate, KH, Carbohydrate · Zucker, davon Zucker, Sugars · Ballaststoffe, Fibre/Fiber · Eiweiß/Eiweiss, Protein · Salz, Salt (Natrium/Sodium × 2,5 mit Hinweis) · Wasser, Wassergehalt, Water |
| Zahlen | Dezimalkomma und -punkt, „1.580 kJ“ als 1580, mg bei Salz |
| Aufbau | „Name: Wert“-Zeilen, Packungstext in einer Zeile, Markdown-Tabellen, Tabulator- und Leerzeichen-Spalten, Aufzählungen mit Fettdruck aus KI-Antworten, JSON |
| Bezug | „je/pro/per 100 g“ bzw. „100 ml“ als Kopfzeile, Spalte, Abschnitt, je Zeile („Energie (pro 100 g): …“) oder am Ende |
| Einheiten | „Portion: 40 g“, „1 Scheibe = 45 g“, „Serving size 1 bar (40 g)“, Portionsgröße aus der Spaltenüberschrift „pro Portion (30 g)“ |
| Ignoriert | gesättigte Fettsäuren, Stärke, Zuckeralkohole, zugesetzter Zucker, Vitamine, %RI-Spalten, Packungsinhalt |

## 3. Datenqualität

- **Fehlende Angaben bleiben unbekannt** (leeres Feld, beim Speichern null, nie 0). „unbekannt“, „k. A.“, „–“, „Spuren“ ebenso.
- **Keine Schätzung.** Einzige Umrechnungen: kJ → kcal (÷ 4,184) nur wenn keine kcal-Angabe da ist, Natrium → Salz (× 2,5); beide werden angezeigt.
- **Portionswerte nie als 100-g-Werte:** Bei Tabellen zählt nur die Spalte je 100 g/ml. Reine Portionsangaben werden nicht umgerechnet („Nur Werte je Portion gefunden …“). Ohne erkennbaren Bezug werden keine Nährwerte übernommen (Hinweis: „je 100 g“ ergänzen). Einheiten in ml bei Bezug je 100 g (und umgekehrt) werden nicht übernommen.
- **Kenntlich gemacht und nicht übernommen:** verschiedene Werte für denselben Nährstoff, Spannen („3–4 g“), Energie ohne Einheit, mehrdeutige Spalten, gleichzeitig g- und ml-Bezug.
- **Kenntlich gemacht, Wert übernommen:** kJ und kcal passen nicht zusammen, „< 0,5 g“ (als Höchstwert), „ca.“-Werte.
- **Bestehende Plausibilitätsprüfung verwendet:** dieselbe Energieprüfung wie beim Lebensmittelbestand (`FoodDB.energyCheck`, merkliche/deutliche Abweichung), Zucker > KH, Werte über 100 g bzw. 900 kcal je 100. Beim Speichern gilt unverändert `per100` (z. B. Zucker > KH wird abgelehnt – getestet).
- **Unlesbarer Text überschreibt nichts** (getestet). Ein erneuter Import ersetzt die Werte und Einheiten des vorigen Imports, eigene Eingaben in „Eigene Einheiten“ bleiben.

## 4. Empfohlenes Textformat „GutEssen-Import 1“

Vollständig dokumentiert in [TEXTIMPORT_FORMAT.md](TEXTIMPORT_FORMAT.md) (dort auch die Vorlage für ChatGPT/Claude, die die App kopiert).

```text
GutEssen-Import 1
Name: Haferflocken zart
Marke: Beispielmarke
Bezug: 100 g
Energie: 372 kcal
Fett: 6,7 g
Kohlenhydrate: 58,7 g
davon Zucker: 0,7 g
Ballaststoffe: 10,0 g
Eiweiß: 13,5 g
Salz: 0,02 g
Wasser: unbekannt
Portion: Portion = 40 g
Portion: Esslöffel = 10 g
```

Eine Angabe je Zeile; Bezug ist Pflicht (100 g oder 100 ml); alle Werte je 100, nie je Portion; Energie in kcal; Unbekanntes als „unbekannt“; „Portion:“ beliebig oft. Die anderen üblichen Formate (Abschnitt 2) bleiben unterstützt.

## 5. Automatische Tests (20.12.)

`BROWSER=chromium node tests/run.cjs`: **alle Prüfläufe bestanden** (Protokoll TESTLAUF-V66-chromium.txt). Neu: **„Text einfügen“ 36** – Format, Einzeilen-Etikett, Englisch, Markdown-Tabelle mit Portions- und %-Spalte, Leerzeichen-Spalten, KI-Aufzählung, JSON, nur Portionswerte, ohne Bezug, Bezug je Zeile, Widersprüche, kJ/kcal, Spanne, Spuren, Höchstwert, Energieprüfung, Packungsinhalt, falsche Einheit, Unsinn; in der App: Taste und Lage, Textfeld, unlesbarer Text ändert nichts, Felder gefüllt, **nichts gespeichert**, Rückmeldung, Korrektur bleibt beim Neuzeichnen, Markierung, Ersetzen beim zweiten Import, eigene Einheit bleibt, Speichern mit acht Werten (Wasser unbekannt), Mengenseite, bestehende Ablehnung Zucker > KH, „Werte ändern“ ohne Textimport, keine Skriptfehler.
Unverändert grün u. a.: Nährwerte 24, Fehlende Werte 20, Duplizieren 56, Wiederherstellen 43, Wie gestern 25, Lebensmittelbestand in der App 58, Abweichungen 25, Bestand prüfen 17, Tagesübersicht 9, Bestandsschutz 8, Speicher 17, Smoke 37/37, OpenAI-Anbindung 20. WebKit im Container nicht verfügbar; der iPhone-Test ersetzt diesen Nachweis.

Geänderte Dateien: `textimport.js` (neu), `app.js` (Taste, Textfeld, Übernahme, Versionsnummer), `style.css`, `index.html` (Skript, ?v=66), `version.json` (66), `TEXTIMPORT_FORMAT.md` (neu), Tests: `25-textimport.test.cjs` (neu), `11-switch` (Versionsnummer), `device-build.cjs` (kopiert textimport.js), `katalog-geraetetest.cjs` (Banner V66). `nutrition.js`, `journal.js`, `fooddb.js`, `katalog.js`, Worker unverändert.

## 6. iPhone-Test durch die Projektleitung

Testversion: Link in der Nachricht, oben „V66 · TEST“, Tagebuch nur im Testordner.

1. Plus › Suche › „Neues Lebensmittel anlegen“: Unter den Foto-Tasten steht „Text einfügen“. Antippen.
2. In ChatGPT oder Claude: Vorlage (Taste „Vorlage für ChatGPT/Claude kopieren“) einfügen, Lebensmittel ergänzen, Antwort kopieren. Zurück, „Aus Zwischenablage“ (oder lang tippen › Einfügen), „Übernehmen“. Werte stehen in der Maske, nichts ist gespeichert.
3. Einen Packungstext von einer Webseite kopieren (mit Spalten je 100 g und je Portion) und übernehmen: Es müssen die 100-g-Werte erscheinen.
4. Einen Wert ändern, „Speichern und eintragen“: wie bisher weiter zur Mengenseite.

## 7. Veröffentlichung und Rückweg

Erst nach ausdrücklicher Freigabe: Rückweg-Zweig `referenz-v65-f014319` anlegen, V66 ohne `pruefung/` nach main. Keine Datenumstellung. Rückweg: main auf `f014319` zurücksetzen (neuer Commit). V65 liest alle mit V66 gespeicherten Lebensmittel unverändert.
