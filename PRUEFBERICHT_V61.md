# GutEssen V61 · Entwicklungs- und Prüfbericht „Gelöschte Einträge wiederherstellen“

19.12.2026 · Zweig `claude/project-thread-fi7q1b` · Ausgang: V60 produktiv auf main `4c25bbd` · Rückweg V60: main `4c25bbd`

## Freigabe

Am 19.12.2026 hat die Projektleitung V61 nach erfolgreichem Gerätetest freigegeben. V61 steht ohne `pruefung/` auf main. Der Rückweg-Zweig `referenz-v60-4c25bbd` ist angelegt.

## Ergebnis und Empfehlung

**Freigabe von V61 empfohlen, sobald der kurze Gerätetest der Projektleitung (Abschnitt 6) auf dem iPhone ohne Befund ist.** Alle 22 automatischen Prüfgruppen sind unter Chromium grün, davon die neue Gruppe „Wiederherstellen“ mit 43 Prüfungen. Die 21 Gruppen aus V60 laufen unverändert durch.

**Nicht erledigt: WebKit.** Im Entwicklungscontainer lässt sich WebKit nicht installieren (Download-Server gesperrt). Der WebKit-Lauf kann auf dem Mac nachgeholt werden (`node tests/run.cjs` ohne `BROWSER=chromium`). Ohne diesen Lauf ersetzt der iPhone-Test (Safari = WebKit) den automatischen WebKit-Nachweis.

## 1. Umfang Teil 1 (Wiederherstellung)

| Anforderung | Umsetzung |
|---|---|
| Unmittelbar nach dem Löschen zeitlich begrenzt „Rückgängig“ | Nach jedem Löschen (Wischen, Eintrag, ganzes Gericht, „Tag leeren“) erscheint unten „Gelöscht · Rückgängig“ für 8 Sekunden. Danach ist die Taste weg; ein späterer Tipp wirkt nicht. |
| Bereich „Zuletzt gelöscht“ in den Einstellungen | Einstellungen › „Zuletzt gelöscht · Name“, vor „Sicherung“. Je Eintrag Name, Datum, Mahlzeit, Menge, Gericht, kcal und „Wiederherstellen“. |
| Letzte fünf je Personenprofil | Neueste zuerst, höchstens fünf je Person. Beim „Tag leeren“ mit mehr als fünf Einträgen bleiben die letzten fünf in der Liste; „Rückgängig“ stellt aber alle gelöschten Einträge des Vorgangs wieder her. |
| Vollständige Wiederherstellung | Der gelöschte Eintrag wird unverändert aufbewahrt und zurückgeschrieben: Kennung, Datum, Mahlzeit, Menge, Einheit, gewählte Mengeneinheit und Anzahl (auch ½-Schritte), alle acht Nährwerte, Lebensmittel- und Quellenbezug, Schätz-/Fotokennzeichen, Gerichtszugehörigkeit. Er kommt an seine alte Stelle in der Mahlzeit. Der Test vergleicht Feld für Feld. |
| Dauerhaft, in Abgleich und Sicherung | Die Liste steht in `naehrwerte.json` (neues optionales Feld `trash`, je Person). Sie läuft über Gerätejournal und Dropbox-Abgleich und ist in verschlüsselter Sicherung und JSON-Export enthalten. Nach Neustart aus Dropbox geprüft. |
| Personentrennung | Jede Person sieht und bearbeitet nur ihre eigene Liste. Wiederherstellen für eine andere Person wird abgelehnt (getestet). |
| Keine doppelte Wiederherstellung, keine Konflikte | Der Eintrag behält seine Kennung. Ist er schon wieder da (zweiter Tipp, anderes Gerät), wird nichts doppelt angelegt; der Abgleich meldet keinen Konflikt (getestet mit gleichzeitiger Wiederherstellung auf zwei Geräten). |
| Wiederhergestellte Einträge aus der Liste entfernen | Ja, im selben Schritt. |
| Tages- und Zeitraumauswertungen | Werden wie bisher aus dem Tagebuch berechnet und sind sofort aktuell (Tagesbilanz, Zeitraum geprüft). |

Bilder: [Rückgängig](/mnt/project-files/v61/v61-rueckgaengig.png) · [Zuletzt gelöscht](/mnt/project-files/v61/v61-zuletzt-geloescht.png)

## 2. Teil 2: Abgleich „Mahlzeit vom Vortag übernehmen“ (nichts geändert)

Vorhanden ist seit früheren Versionen nur die Taste **„Wie gestern: …“**. Sie erscheint in einer Mahlzeit, die am angezeigten Tag noch leer ist, wenn dieselbe Mahlzeit am Vortag Einträge hatte. Ein Tipp übernimmt sofort alle Einträge.

| Anforderung V58 | Stand V60/V61 |
|---|---|
| Einzelne Lebensmittel auswählen | **fehlt** – es werden immer alle übernommen |
| Anzeige Name, Menge, kcal | **teilweise** – nur die ersten zwei Namen und die kcal-Summe auf der Taste, keine Mengen, keine kcal je Lebensmittel |
| Standardmäßig alle ausgewählt | entfällt (keine Auswahl) |
| „Alle auswählen“ / „Alle abwählen“ | **fehlt** |
| Anzahl und kcal-Summe der Auswahl laufend | **fehlt** |
| Ausdrückliche Bestätigung oder Abbruch | **fehlt** – ein Tipp übernimmt sofort |
| Alle Nährwerte und Eigenschaften | erfüllt – vollständige Kopie jedes Eintrags |
| Eigenständige neue Einträge | erfüllt – jeder mit neuer Kennung |
| Mehrfachübernahme verhindern | **teilweise** – Doppeltipp-Sperre (0,45 s), danach verschwindet die Taste, weil die Mahlzeit nicht mehr leer ist. Übernahme in eine schon belegte Mahlzeit ist gar nicht möglich. |

Wie beauftragt nicht umgesetzt; Rückmeldung an die Projektleitung.

## 3. Datensicherheit und Rückweg

- Bestehende Einträge und Funktionen bleiben unverändert. Löschen schreibt wie bisher den Auftrag `del`; neu ist nur, dass dabei eine Kopie in `trash` abgelegt wird. Wiederherstellen ist ein normaler Auftrag `add` mit Kennzeichen `undel` und alter Position; er zählt die Lebensmittel-Statistik nicht erneut.
- Format bleibt v2. `trash` ist zusätzlich und optional. **V60 liest Dateien mit `trash` und offene V61-Wiederherstellungen ohne Fehler** (mit dem V60-`journal.js` geprüft) und lässt das Feld beim Speichern stehen. V60 legt selbst keine Einträge in `trash` ab.
- Nur `app.js`, `journal.js` (Prüfung des neuen Feldes), `style.css`, `index.html`, `version.json` geändert; `nutrition.js`, `fooddb.js`, `katalog.js`, Worker unverändert.

**Umstellung** (erst nach ausdrücklicher Freigabe): V61 ohne `pruefung/` nach main; Rückweg-Zweig `referenz-v60-4c25bbd` anlegen.
**Rückweg zu V60:** main auf `4c25bbd` zurücksetzen (neuer Commit). Gelöschte Einträge in der Liste bleiben in der Datei, sind in V60 aber nicht sichtbar.

## 4. Geänderte Dateien

`app.js`, `journal.js`, `style.css`, `index.html`/`version.json` (Version 61), `tests/21-wiederherstellen.test.cjs` (neu), `tests/11-switch.test.cjs` (Serverversion 61), `tests/katalog-geraetetest.cjs` (Banner „V61 · TEST“).

## 5. Automatische Tests (19.12.)

`BROWSER=chromium node tests/run.cjs`: **22 Gruppen, alle bestanden** (Protokoll `TESTLAUF-V61-chromium.txt`). Smoke 37/37, Speicher 17, Fehlende Werte 19, Programmwechsel 12, Gerätetest 12, A4-Berichte 19, Bestandsschutz 8, Schnittstellentest 7, Dropbox-Testseite 4, Schnittstelle 139, Lebensmittelbestand 58, Abweichungen 25, Abgleich 13, Duplizieren 56, **Wiederherstellen 43 (neu)**, Nährwerte 24, Zeiträume und Health 21, Portionswerte 7, Wechsel und Last 20, Import 7, Sicherung und Bildschirmbreiten 36, Worker 3.

Die neue Gruppe prüft: Rückgängig nach Wischen (Tag, Bilanz, Dropbox identisch, Statistik unverändert); Ablauf der Frist; Inhalt der Löschhistorie; Wiederherstellen aus den Einstellungen mit Doppeltipp; ganzes Gericht; „Tag leeren“ mit Rückgängig (alle 11 in alter Reihenfolge) und erneut ohne (nur fünf, neueste zuerst); Fortbestand nach Neustart; Personentrennung; gleichzeitige Wiederherstellung auf zwei Geräten ohne Doppel und ohne Konflikt; verschlüsselte Sicherung; Ablehnung ungültiger Daten; Zeitraum.

WebKit: nicht gelaufen (siehe oben).

## 6. Gerätetest durch die Projektleitung

Testversion: Link in der Nachricht. Oben steht „V61 · TEST“, das Tagebuch liegt nur im Testordner.

1. Einen Eintrag wischen › Löschen. Unten erscheint „Gelöscht · Rückgängig“. Antippen: Eintrag ist wieder an seiner Stelle.
2. Nochmals löschen und 8 Sekunden warten. Einstellungen › „Zuletzt gelöscht“: Eintrag mit Datum, Mahlzeit, Menge. „Wiederherstellen“: Eintrag ist am alten Tag zurück, Liste leer.
3. Ein ganzes Gericht löschen und rückgängig machen.
4. Person wechseln: Die Liste zeigt nur die Einträge dieser Person.
5. Bisheriges kurz prüfen: Mahlzeit, Tag, Duplizieren, Bearbeiten.
