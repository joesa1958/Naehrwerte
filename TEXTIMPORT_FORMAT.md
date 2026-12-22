# GutEssen · Textformat für den Lebensmittelimport (ab V66)

Empfohlenes Format, damit „Neues Lebensmittel › Text einfügen“ einen Nährwerttext sicher und vollständig übernimmt. Die Auswertung läuft nur auf dem Gerät (textimport.js), ohne KI und ohne Netz. Andere übliche Formate werden weiter verstanden (siehe unten).

## Format „GutEssen-Import 1“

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

Regeln:

1. Eine Angabe pro Zeile, „Bezeichnung: Wert Einheit“. Reihenfolge beliebig.
2. **Bezug** ist Pflicht: `100 g` (feste Lebensmittel) oder `100 ml` (Getränke). Alle Nährwerte gelten je 100 g bzw. 100 ml, nie je Portion.
3. Energie in `kcal`. Steht nur `kJ` da, rechnet die App ÷ 4,184 um und sagt das. Stehen beide da und passen nicht zusammen, wird das gemeldet.
4. Nährstoffe in `g` (Salz auch in `mg`). Dezimalkomma oder Dezimalpunkt.
5. Unbekannte Werte als `unbekannt` (oder weglassen). Sie bleiben in der App leer, nie 0.
6. `Portion:` beliebig oft, je Zeile eine Einheit: `Bezeichnung = Menge g` bzw. `ml` (z. B. `Scheibe = 45 g`, `Glas = 200 ml`). Packungsinhalt ist keine Portion.
7. `Marke:` darf fehlen oder `unbekannt` sein. Die Kopfzeile `GutEssen-Import 1` ist empfohlen, aber nicht nötig.

## Vorlage für ChatGPT oder Claude

In der App unter „Text einfügen“ › „Vorlage für ChatGPT/Claude kopieren“. Inhalt:

```
Gib die Nährwerte für das folgende Lebensmittel genau in diesem Format aus, ohne weitere Erklärungen.
Nur Werte angeben, die auf der Verpackung oder in einer verlässlichen Quelle stehen. Fehlende Werte als „unbekannt“ angeben, nicht schätzen.
Werte immer je 100 g (feste Lebensmittel) bzw. je 100 ml (Getränke), nie je Portion. Dezimalkomma verwenden.

GutEssen-Import 1
Name: …
…
Lebensmittel: <hier das Lebensmittel nennen>
```

Die Antwort kopieren und in „Text einfügen“ einsetzen.

## Weitere verstandene Formate

- Packungstext in einer Zeile: „Nährwerte je 100 g: Energie 1580 kJ / 377 kcal, Fett 6,8 g, davon gesättigte Fettsäuren 1,2 g, …“
- Englisch: „Nutrition facts per 100g: Energy 377kcal; Fat 6.8g; of which saturates …; Carbohydrate; Sugars; Fibre; Protein; Salt“, auch „Sodium“ (Salz = Natrium × 2,5, mit Hinweis).
- Tabellen mit mehreren Spalten (Markdown mit `|`, Tabulatoren oder Leerzeichen): Es wird nur die Spalte „pro 100 g/ml“ genommen. Portions- und %-Spalten werden nie als 100-g-Werte übernommen; eine Portionsgröße in der Kopfzeile („pro Portion (30 g)“) wird als Einheit vorgeschlagen.
- Aufzählungen mit Fettdruck aus KI-Antworten („- **Fett:** 3,0 g“), Überschrift als Name („# Produkt – Nährwerte pro 100 ml“).
- Bezug je Zeile („Energie (pro 100 g): 377 kcal“) oder am Ende („(Angaben je 100 g)“).
- JSON, z. B. `{"name":"…","bezug":"100 g","energie_kcal":52,"fett_g":0.2,…}`.

## Was nicht übernommen wird (und gemeldet wird)

- Werte ohne erkennbaren Bezug je 100 g/ml und reine Portionswerte (keine Umrechnung).
- Mehrere verschiedene Werte für denselben Nährstoff, Spannen („3–4 g“), Energie ohne Einheit.
- „Spuren“ bleibt unbekannt. „< 0,5 g“ wird als Höchstwert 0,5 übernommen und genannt, „ca.“ wird genannt.
- Unmögliche Werte (über 100 g bzw. 900 kcal je 100), Zucker über Kohlenhydraten und eine deutliche Abweichung zwischen kcal und Nährstoffen (dieselbe Energieprüfung wie beim Lebensmittelbestand) werden markiert. Beim Speichern gilt weiter die bestehende Prüfung.

Übernommene Werte stehen nur in der Eingabemaske. Gespeichert wird erst mit „Speichern“ bzw. „Speichern und eintragen“.


## V71 (Entwicklung): Sammelimport

Unter „Unsere Lebensmittel › Mehrere Lebensmittel importieren“ eine UTF-8-Textdatei auswählen oder mehrere Importblöcke einfügen. Vorschau prüfen und einmal bestätigen. Bis zu 250 Blöcke bzw. 1 MB Datei. Jeder Block **muss** die Kopfzeile `GutEssen-Import 1` haben; die übrigen Zeilen entsprechen dem obigen strukturierten Beispiel. Nummerierte Überschriften (z. B. „01 · Testgericht“) und Trennlinien aus Bindestrichen werden zwischen den Blöcken ignoriert. Einführungstext vor der ersten Kopfzeile ist erlaubt, nicht aber unmarkierte Nährwertfelder.

Für den Sammelimport bewusst ausschließlich das strukturierte deutsche Format verwenden: Name, Bezug 100 g/ml, Energie in kcal sind Pflicht; die übrigen sieben Werte können als `unbekannt` angegeben oder ausgelassen werden. Marke optional. Portionen mit eindeutigem Namen und Gramm/ml, je eine pro Zeile. Zahlen mit Punkt oder Komma; `ca.` erlaubt, geschätzte Nährwerte erhalten, falls noch nicht erkennbar, den Namenszusatz „(Schätzwert)“. Andere Formate und unklare Angaben wie kJ allein, Spannen, widersprüchliche Werte oder reine Portionswerte im Einzelimport prüfen. Bei Fehlern wird kein Block gespeichert.

Dubletten anhand von normalisiertem Namen und Marke werden übersprungen (einschließlich ausgeblendeter vorhandener Lebensmittel). Gleichnamige Blöcke mit abweichenden Angaben innerhalb derselben Datei blockieren den Import. Kein Überschreiben vorhandener Datensätze, keine Tagebucheinträge, keine Änderung an Profilen oder Mahlzeiten. Die normale Dropbox-Synchronisation folgt auf die lokale atomare Journal-Speicherung; bei paralleler gleichnamiger Anlage bleibt der bereits gespeicherte Datensatz erhalten. Quellen- und Allergenhinweise werden nicht als neue zusätzliche Lebensmittelfelder gespeichert; eine separate Dokumentation bleibt maßgeblich.

Tausenderpunkte in Portionen und bei der Energie (`1.200 g`) sind mehrdeutig und werden als Fehler gemeldet; bitte `1200 g` schreiben. Dateien mit unlesbaren Umlauten (nicht UTF-8) werden abgewiesen. Geschützte Leerzeichen, unsichtbare Zeichen und zerlegte Umlaute aus der Zwischenablage werden vertragen. Wurde ein importiertes Lebensmittel später umbenannt, gilt es weiter als vorhanden; die Vorschau nennt den heutigen Namen. Alkoholische Getränke fallen wegen der Energieprüfung aus dem Sammelimport heraus und werden einzeln angelegt. Der Zusatz „(Schätzwert)“ zählt beim Vergleich nicht mit: „Suppe“ und „Suppe (Schätzwert)“ sind dasselbe Lebensmittel.
