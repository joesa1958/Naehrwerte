# Nährwerte

Unser Ernährungstagebuch fürs iPhone – gebaut nach dem Vorbild von [Einkauf](https://github.com/joesa1958/Einkaufsliste) und [Rezepte](https://github.com/joesa1958/Rezepte).

- **Heute:** Kalorien als Ring, Eiweiß, Fett und Kohlenhydrate gegen das Tagesziel; Frühstück, Mittagessen, Abendessen, Zwischendurch; mit ‹ › durch die Tage blättern
- **Eintragen:** Suche im Bundeslebensmittelschlüssel schon beim Tippen, Markenprodukte über Open Food Facts (Suche oder **Strichcode per Kamera**), eigene Lebensmittel, „Nur Kalorien“ für unterwegs
- Menge in Gramm mit Portions-Knöpfen; die App merkt sich die letzte Menge je Lebensmittel
- **Favoriten** (Stern) und „Zuletzt gegessen“ stehen oben; „Wie gestern“ übernimmt eine ganze Mahlzeit vom Vortag
- **Verlauf:** Wochendiagramm, Durchschnitt, Gewicht
- **Jörg und Anne** haben je ein eigenes Tagebuch, eigene Ziele und eigenes Gewicht; jedes iPhone wählt einmal, wer es benutzt
- Stift oben rechts: Tagesziele und Meine Lebensmittel; Statuszeile unten: Dropbox und Einstellungen

## Wo liegt was?

| Was | Wo |
|---|---|
| Programm | dieses Repo – öffentlich, **enthält keine persönlichen Daten** |
| Webseite | https://joesa1958.github.io/Naehrwerte/ (GitHub Pages, Branch `main`, Ordner `/`) |
| Tagebuch, Ziele, eigene Lebensmittel, Gewicht | Dropbox: `Apps/Wohnmobil-Checkliste/naehrwerte.json` |
| Dropbox-Zugang | App **Wohnmobil-Checkliste** (gemeinsam mit den anderen Apps); Redirect URI `https://joesa1958.github.io/Naehrwerte/` |
| Lebensmittel-Datenbank | `bls.json` in diesem Repo (aus BLS 4.0) |
| Strichcode-Erkennung | `lib/zxing.min.js` (ZXing 0.21.3, Apache 2.0) – wird erst beim Scannen geladen |

Ohne Dropbox-Verbindung zeigt die Seite nur „Verbindung zur Dropbox herstellen“.

## Einrichten auf dem iPhone

1. In Safari https://joesa1958.github.io/Naehrwerte/ öffnen, Teilen → **Zum Home-Bildschirm**.
2. Über das neue Symbol öffnen, **Verbindung zur Dropbox herstellen**, mit dem gemeinsamen Konto anmelden, Code einfügen.
3. Wählen, wer das iPhone benutzt (Jörg oder Anne), dann unter dem Stift die Tagesziele eintragen.

## Datenquellen

- **Bundeslebensmittelschlüssel (BLS) 4.0**, Max Rubner-Institut, CC BY 4.0, DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). `bls.json` enthält davon nur Code, Name, kcal, Eiweiß, Fett, verfügbare Kohlenhydrate, Ballaststoffe, Zucker und Salz je 100 g (7.140 Lebensmittel). Die Spalten wurden aus der aufbereiteten Fassung im Projekt [macroforge](https://github.com/floyd1009/macroforge) (Skript `scripts/build-bls.py`, liest die offizielle XLSX) übernommen.
- **Open Food Facts** (openfoodfacts.org), Open Database License (ODbL): Abfrage live per Strichcode oder Suche; ein eingetragenes Produkt wird in „Meine Lebensmittel“ kopiert.

## Datenformat (für Claude)

`naehrwerte.json`: `{ "v": 1, "people": [{ "id", "name", "goals": { "kcal", "p", "f", "c" } }], "foods": { "<id>": food }, "log": { "<person>": { "<JJJJ-MM-TT>": [eintrag] } }, "weight": { "<person>": { "<JJJJ-MM-TT>": kg } } }`

- `food`: `{ id, name, brand, ean, n: [kcal, eiweiß, fett, kh] je 100 g/ml, unit: "g"|"ml", portions: [{ n, g }], src: "bls"|"off"|"eigen", fav, used, last, lastG, hidden }`
- `id`: `bls-<BLS-Code>`, `off-<Strichcode>` oder `f-<zufällig>`; `hidden` = aus „Meine Lebensmittel“ entfernt (alte Einträge verweisen weiter darauf)
- `eintrag`: `{ id, meal: "frueh"|"mittag"|"abend"|"snack", food, name, g, n }` – `n` wird beim Eintragen kopiert, spätere Änderungen am Lebensmittel ändern alte Tage nicht. Bei `g: null` (Schnelleintrag) ist `n` absolut.
- Personen: `joerg`, `anne`
- Nur zurückschreiben, wenn die Datei seit dem Lesen unverändert ist (Dropbox `rev`).

Neue Version: `APP_VERSION` in `app.js`, `version.json` und die `?v=`-Angaben in `index.html` erhöhen.
