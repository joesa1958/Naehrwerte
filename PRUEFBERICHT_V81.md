# GutEssen V81 · Grundrezepte mit Varianten ausblenden – Prüfbericht

02.01.2027 · Vorher produktiv: V80 (`0bd2128`)

## Ergebnis

**Technische Prüfungen bestanden, veröffentlicht am 02.01.2027.** Die Produktivfreigabe lag mit dem Auftrag vom 02.01.2027 vor.

## Was neu ist

- Hat ein Rezept in GutKochen Varianten, zeigt GutEssen nur noch die einzelnen Varianten. Das gilt für die Liste „GutKochen“, die Suche darin und die gemeinsame Suche unter „Eintragen“.
- Auch ein noch offener alter Link zum Grundrezept führt nicht mehr zum Eintragen.
- Rezepte ohne Varianten bleiben wie bisher.
- Löschst du in GutKochen alle Varianten, erscheint das Grundrezept wieder mit seinen eigenen Werten.

## Woran GutEssen das Grundrezept erkennt

An zwei Merkmalen aus der Rezeptdatei, nicht am Namen und nicht an fehlenden Nährwerten:

1. Das Rezept hat Einträge in `varianten`.
2. Mindestens eine dieser Varianten liegt als fertiges Rezept in der Datei (`varVon` verweist auf das Grundrezept, Kennung `<Rezept>~<Variante>`).

Das zweite Merkmal ist eine Sicherung: Fehlen die fertigen Varianten einmal, bleibt das Grundrezept sichtbar, statt dass das Gericht ganz verschwindet.

## Geprüft

| Punkt | Ergebnis |
|---|---|
| Rezepte mit und ohne Varianten, Liste und beide Suchen | bestanden |
| Rezept mit „Var. C“ nur im Namen, Rezept ohne Nährwerte, leere Variantenliste: bleiben sichtbar | bestanden |
| Eine Variante gelöscht, danach alle gelöscht | bestanden |
| Acht Nährwerte und Portionen (0,5 · 1 · 1,5 · 2) | bestanden |
| Tagesbilanz mit allen acht Werten | bestanden |
| Bestehende Einträge unverändert, alter Eintrag des Grundrezepts weiter bearbeitbar | bestanden |
| GutEssen schreibt nie in die Rezeptdatei | bestanden |

Zusätzlich lief GutEssen V81 zusammen mit dem echten Programmcode von GutKochen V80 an einer nachgestellten Dropbox, einschließlich Löschen aller Varianten. Alle Testdaten sind künstlich.

**Testläufe:** WebKit und Chromium, je 41 Testdateien bestanden, davon neu `tests/33-rezeptvarianten.test.cjs` (18 Prüfungen). Gegenprobe: Mit V80 schlägt der neue Test wie erwartet fehl.

Nicht geprüft: echtes iPhone und die echte Rezeptdatei.

## Angepasste ältere Tests

Drei Testdateien schlugen schon mit V80 fehl, weil sie nach Änderungen aus V74 bis V79 nicht nachgezogen waren. Angepasst wurden nur die Tests, nicht die App:

- `openai-integration.cjs`: kennt jetzt die gerundete Anzeige aus V79.
- `6-release.test.cjs`: neue Beschriftung „Schätzen KI“ aus V77.
- `32-ki-einstellungen.test.cjs`: Taste „Speichern und prüfen“ beim Guthaben. Außerdem bleibt seit V77 „Foto mit KI schätzen“ auch bei ausgeschalteter KI sichtbar und führt dann zum Hinweis „ausgeschaltet“. In V73 war die Taste in diesem Fall ausgeblendet. Das wurde hier nicht geändert.

## Rückweg

V80 liegt im Zweig `referenz-v80-0bd2128`. Das Datenformat ist unverändert, es ist keine Datenumstellung nötig.
