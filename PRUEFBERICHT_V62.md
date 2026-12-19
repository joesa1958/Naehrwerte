# GutEssen V62 · Entwicklungs- und Prüfbericht „Wie gestern“ mit Auswahl

19.12.2026 · Zweig `claude/project-thread-fi7q1b` · Ausgang: V61 produktiv auf main `a2ded46` · Rückweg V61: main `a2ded46`

## Freigabe

Am 19.12.2026 hat die Projektleitung V62 nach erfolgreichem Gerätetest freigegeben. V62 steht ohne `pruefung/` auf main. Der Rückweg-Zweig `referenz-v61-a2ded46` ist angelegt. Persönliche Daten und Einträge liegen unverändert in der Dropbox; V62 braucht keine Datenumstellung.

## Ergebnis und Empfehlung

**Freigabe von V62 empfohlen, sobald der kurze Gerätetest der Projektleitung (Abschnitt 5) ohne Befund ist.** Alle 23 automatischen Prüfgruppen sind unter Chromium grün, davon die neue Gruppe „Wie gestern“ mit 25 Prüfungen. WebKit lässt sich im Entwicklungscontainer weiterhin nicht installieren; der iPhone-Test (Safari) ersetzt diesen Nachweis. Datenformat unverändert: Übernommene Einträge sind gewöhnliche neue Einträge, V61 und V60 lesen sie.

## 1. Umsetzung

Die bisherige Taste „Wie gestern: …“ bleibt, wo sie war (leere Mahlzeit, Vortag hatte in dieser Mahlzeit Einträge). Ein Tipp übernimmt nicht mehr sofort, sondern öffnet direkt in der Mahlzeit die Auswahl „Von gestern übernehmen“. Mit zwei Tipps (öffnen, übernehmen) ist alles übernommen.

| Anforderung | Umsetzung |
|---|---|
| Alle Lebensmittel der Mahlzeit des Vortages | Ja, jedes einzeln, auch Bestandteile von Gerichten (mit Gerichtsname). |
| Name, Menge, Mengeneinheit, Kalorien | Ja, z. B. „Roggenmischbrot · 2 Scheibe · 90 g · 196“. |
| Standardmäßig alle ausgewählt | Ja. |
| Einzeln an-/abwählen | Häkchen; Tipp auf die ganze Zeile schaltet ebenfalls. |
| „Alle auswählen“ / „Alle abwählen“ | Oben in der Auswahl. |
| Anzahl und kcal-Summe laufend | „2 von 3 ausgewählt · 214 kcal“, ändert sich sofort. |
| Bestätigung oder Abbruch | „2 übernehmen“ und „Abbrechen“. Ohne Auswahl ist „Übernehmen“ gesperrt. Vor der Bestätigung wird nichts gespeichert. |
| Vollständige Übernahme | Alle Felder des Eintrags (acht Nährwerte, Einheit, Mengeneinheit, Anzahl inkl. ½-Schritte, Quelle, Schätz-/Foto-/Gerichtsangaben). Feld für Feld getestet. |
| Eigenständige neue Einträge | Jeder mit eigener neuer Kennung. |
| Schutz vor Mehrfachübernahme | Kennungen stehen beim Öffnen fest; doppeltes Tippen ergibt keine Doppel (getestet). Doppeltipp-Sperre wie bisher. Danach ist die Mahlzeit belegt und die Taste verschwindet. |
| Vortag unverändert | Getestet; auch die andere Person bleibt unverändert. |

Personenwechsel oder Seitenwechsel schließt die Auswahl ohne zu speichern. Bild: [Auswahl](/mnt/project-files/v62/v62-wie-gestern.png)

## 2. Geänderte Dateien

`app.js` (Auswahl, Bestätigung), `style.css`, `index.html`/`version.json` (Version 62), `tests/22-wie-gestern.test.cjs` (neu), `tests/11-switch.test.cjs` (Serverversion 62), `tests/katalog-geraetetest.cjs` (Banner „V62 · TEST“). `journal.js`, `nutrition.js`, `fooddb.js`, `katalog.js`, Worker unverändert.

## 3. Automatische Tests (19.12.)

`BROWSER=chromium node tests/run.cjs`: **23 Gruppen, alle bestanden** (Protokoll `TESTLAUF-V62-chromium.txt`), darunter Wiederherstellen 43 und Duplizieren 56 unverändert, **Wie gestern 25 (neu)**. Danach wurde nur die Beschriftung der Übernehmen-Taste gekürzt und Gruppe 22 erneut bestanden.

## 4. Umstellung und Rückweg

**Umstellung** (erst nach ausdrücklicher Freigabe): V62 ohne `pruefung/` nach main, Rückweg-Zweig `referenz-v61-a2ded46` anlegen. Keine Datenumstellung.
**Rückweg zu V61:** main auf `a2ded46` zurücksetzen (neuer Commit). Übernommene Einträge bleiben normale Einträge.

## 5. Gerätetest durch die Projektleitung

Testversion: Link in der Nachricht, oben „V62 · TEST“, Tagebuch nur im Testordner.

1. Am Vortag in einer Mahlzeit zwei, drei Einträge anlegen. Heute in derselben, leeren Mahlzeit „Wie gestern“ antippen: Liste mit Name, Menge, kcal, alle angehakt.
2. Einen abwählen: Anzahl und kcal ändern sich. „Alle abwählen“, „Alle auswählen“ probieren.
3. „Abbrechen“: nichts eingetragen. Erneut öffnen, einen abwählen, „übernehmen“: genau die gewählten stehen heute, gestern unverändert.
4. Kurz prüfen: Löschen mit Rückgängig, Duplizieren.
