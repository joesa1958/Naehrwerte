# GutEssen

Unser Ernährungstagebuch fürs iPhone – gebaut nach dem Vorbild von [Einkauf](https://github.com/joesa1958/Einkaufsliste) und [Rezepte](https://github.com/joesa1958/Rezepte). Der App-Name steht in `APP_NAME` (app.js), im `<title>` von `index.html` und in `manifest.webmanifest`.

- **Heute:** Soll-Ist-Balken für kcal (dick), Zucker, Ballaststoffe, Eiweiß, Fett, Salz, KH und Flüssigkeit in Ampelfarben; Tipp auf die Balken öffnet die **Analyse** (Nährwerttabellen-Reihenfolge, Zuckerquellen, kcal je Mahlzeit, Flüssigkeit)
- Mahlzeiten Frühstück, Mittag, Abend, dazu Früh, Vormittags, Nachmittags, Spät (nur sichtbar, wenn belegt); „Wie gestern“; Pause-Tag
- **Trinken:** Wasser/Tee/Kaffee mit einem Tipp (100–500 ml); Wasser aus Lebensmitteln zählt mit
- **Eintragen:** BLS-Suche beim Tippen, Open Food Facts (Suche oder Strichcode), eigene Lebensmittel, „Nur kcal“ als Schätzung; Favoriten, Zuletzt, Häufig mit Plus = letzte Menge
- **Menge:** Einheiten-Tasten (Portion, Stück, Scheibe … mit Grammzahl), −/+ in halben Schritten, Vorschau „Danach“
- **Ziele** automatisch: Mifflin-St Jeor × Aktivität minus Unterdeckung %, Eiweiß 1,6 g/kg, Fett 30 %, Zucker ≤ 50 g, Ballaststoffe ≥ 30 g, Salz ≤ 6 g, Flüssigkeit 35 ml/kg; einzeln überschreibbar
- **Apple Health:** ein Kurzbefehl schreibt aktive Energie und Gewicht nach `naehrwerte-health-<person>.json`; Aktivität wird angezeigt, ändert das Ziel aber nicht
- **Verlauf:** Woche, Bilanz, Tage im Soll, Durchschnitt, Prognose Zielgewicht
- Hell und Dunkel nach iPhone-Einstellung
- **Unsere Mahlzeiten** (z. B. „Müsli mit Obst“, gemeinsam für beide): aus einer eingetragenen Mahlzeit speichern oder aus Zutaten zusammenstellen, mit ½/1/1½/2× eintragen
- **Rezepte** aus der Rezepte-App (`rezepte.json`, nur lesen) übernehmen; Zuordnung Zutat → Lebensmittel wird gemerkt
- **Gericht-Schätzer** (Restaurant), **Foto-Schätzung** mit Claude (eigener API-Schlüssel, nur auf den Geräten und in der Dropbox)
- **Wischen** auf Einträgen: andere Mahlzeit, anderer Tag, löschen
- **Monatsbericht** zum Drucken/als PDF, **Kurzbefehle**-Anleitung (Apple Health, Trink-Erinnerung)

## Wo liegt was?

| Was | Wo |
|---|---|
| Programm | dieses Repo – öffentlich, **enthält keine persönlichen Daten** |
| Webseite | https://joesa1958.github.io/Naehrwerte/ (GitHub Pages, Branch `main`, Ordner `/`) |
| Tagebuch, Profil, eigene Lebensmittel | Dropbox: `Apps/Wohnmobil-Checkliste/naehrwerte.json` |
| Aktivität/Gewicht aus Apple Health | Dropbox: `Apps/Wohnmobil-Checkliste/naehrwerte-health-joerg.json` bzw. `-anne.json` |
| Dropbox-Zugang | App **Wohnmobil-Checkliste** (gemeinsam mit den anderen Apps); Redirect URI `https://joesa1958.github.io/Naehrwerte/` |
| Lebensmittel-Datenbank | `bls.json` in diesem Repo (aus BLS 4.0) |
| Strichcode-Erkennung | `lib/zxing.min.js` (ZXing 0.21.3, Apache 2.0) – wird erst beim Scannen geladen |

Ohne Dropbox-Verbindung zeigt die Seite nur „Verbindung zur Dropbox herstellen“.

## Einrichten auf dem iPhone

1. In Safari https://joesa1958.github.io/Naehrwerte/ öffnen, Teilen → **Zum Home-Bildschirm**.
2. Über das neue Symbol öffnen, **Verbindung zur Dropbox herstellen**, mit dem gemeinsamen Konto anmelden, Code einfügen.
3. Wählen, wer das iPhone benutzt (Jörg oder Anne), dann unter dem Stift das Profil (Geschlecht, Jahrgang, Größe, Gewicht, Aktivität) eintragen.

## Datenquellen

- **Bundeslebensmittelschlüssel (BLS) 4.0**, Max Rubner-Institut, CC BY 4.0, DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). `bls.json` enthält davon nur Code, Name, kcal, Eiweiß, Fett, verfügbare Kohlenhydrate, Zucker, Ballaststoffe, Salz und Wasser je 100 g (7.140 Lebensmittel). Die Spalten wurden aus der aufbereiteten Fassung im Projekt [macroforge](https://github.com/floyd1009/macroforge) (Skript `scripts/build-bls.py`, liest die offizielle XLSX) übernommen.
- **Open Food Facts** (openfoodfacts.org), Open Database License (ODbL): Abfrage live per Strichcode oder Suche; ein eingetragenes Produkt wird in „Unsere Lebensmittel“ kopiert.

## Datenformat (für Claude)

`naehrwerte.json`: `{ "v": 2, "people": [{ "id", "name", "profile": { sex, born, cm, kg, pal, deficit, targetKg }, "custom": { kcal, p, f, c, sugar, fiber, salt, fluid } }], "foods": { "<id>": food }, "log": { "<person>": { "<JJJJ-MM-TT>": [eintrag] } }, "weight": { "<person>": { "<Tag>": kg } }, "pause": { "<person>": { "<Tag>": true } } }`

- `n` (8 Werte) = `[kcal, eiweiß, fett, kh, zucker, ballaststoffe, salz, wasser]` je 100 g/ml
- `food`: `{ id, name, brand, ean, n, unit: "g"|"ml", portions: [{ n, g }], src: "bls"|"off"|"eigen", fav, used, last, lastG, lastU, byMeal, hidden }`; `id`: `bls-<Code>`, `off-<Strichcode>`, `f-<zufällig>`, Getränke `d-wasser|d-tee|d-kaffee`
- `eintrag`: `{ id, meal, food, name, g, u, q, unit, n, est }` – `meal`: `zeitig|frueh|vormittag|mittag|nachmittag|abend|spaet` (alt `snack` = nachmittag); `u`/`q` = Einheit und Anzahl; `n` wird beim Eintragen kopiert. Bei `g: null` (Schnelleintrag/Schätzung, `est: true`) ist `n` absolut.
- v1-Dateien werden beim Laden automatisch umgestellt (n auf 8 Werte, `goals` entfällt).
- Health-Datei: `{ "date", "activeKcal", "weightKg", "weightDate" }`
- `combos`: `{ "alle": { "<id>": { id, name, items: [{ food, name, g, u, q, unit, n }], src, used, last, byMeal } } }` (gemeinsam für alle; ältere Daten je Person werden beim Laden zusammengeführt); Einträge aus einer Mahlzeit tragen `grp` und `grpName`
- `ingMap`: `{ "<Zutat normalisiert>": "<food-id>" }` (Rezept-Import)
- Weitere Dateien im App-Ordner: `naehrwerte-status-<person>.json` (Tagesstand für die Trink-Erinnerung, schreibt die App), `naehrwerte-claude.json` (`{ key }`, Claude-API-Schlüssel), `naehrwerte-health-<person>.json` (schreibt der Kurzbefehl)
- Personen: `joerg`, `anne`. Nur zurückschreiben, wenn die Datei seit dem Lesen unverändert ist (Dropbox `rev`).

Neue Version: `APP_VERSION` in `app.js`, `version.json` und die `?v=`-Angaben in `index.html` erhöhen.
