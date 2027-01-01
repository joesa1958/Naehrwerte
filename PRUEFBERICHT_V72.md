# GutEssen V72 · KI-Einstellungen und Kosten – Prüfbericht

01.01.2027 · Zweig `claude/project-thread-cx7asv`, App-Stand `ac31a98` · Vorher produktiv: V71 (`d2782a5`)

## Empfehlung

**Freigegeben.** Die Projektleitung hat V72 am 01.01.2027 freigegeben. Umgestellt wurden die Kostentabelle, der Worker (Version `e76d5047`, vorher `0c376165`) und die App. Ein echtes Kontrollfoto steht noch aus.

## Was sich ändert

- **Einstellungen › KI-Fotoauswertung** wie in der Rezepte-App: Schalter, maskierter Zugangscode, „Kopieren“, „Ändern“, „Entfernen“ (mit Rückfrage), Hinweis zum zweiten iPhone, Datenschutzhinweis für OpenAI. Maße aus der Rezepte-App übernommen, Farben von GutEssen.
- **Kosten:** bisher verbraucht, Gesamtgrenze, Balken, letzter Auftrag, Links zu Cloudflare und OpenAI.
- **Worker:** rechnet jeden Auftrag aus dem von OpenAI gemeldeten Verbrauch ab und lehnt Aufträge ab, die nicht mehr unter die Grenze passen. Einzelheiten: [KI_KOSTEN.md](KI_KOSTEN.md).

OpenAI, Modell, Zugangscodes und Worker-Adresse bleiben. Tagebuch, Berechnungen, Lebensmittel, Profile und Abgleich sind nicht angefasst.

## Entscheidungen

| Punkt | Umsetzung |
|---|---|
| Alte Kosten | Von der Projektleitung entschieden: Zählung ab Freigabe, mit „Erfasst seit …“ |
| Startgrenze | 15 $ wie in der Rezepte-App, jederzeit bei Cloudflare änderbar |
| Wohnmobil-App | Nutzt denselben Worker. Ihr Teil bleibt zeichengleich, GutEssen wird getrennt gezählt |
| Schalter | Ohne gespeicherte Wahl eingeschaltet, damit auf euren iPhones alles wie bisher weiterläuft |
| Ausgeschaltet | Foto-Tasten für die KI sind ausgeblendet, der Zugangscode bleibt gespeichert |
| Tarif | Der Worker verlangt jetzt ausdrücklich den Standardtarif, sonst wäre der Preis nicht sicher |

## Testläufe

WebKit und Chromium: **je 35 Testdateien bestanden**, darunter zwei neue. Protokolle in der Projektablage.

- **Kosten und Grenze (40 Prüfungen):** Berechnung, acht gleichzeitige Aufträge, Grenze geändert, fehlend oder ungültig, Monatswechsel, Ausfall der Datenbank, Abbruch, fehlende Verbrauchsangabe, falscher Code. Echter Worker-Code mit echtem SQLite.
- **Einstellungen (43 Prüfungen):** vorhandener Code bleibt, Kopieren, Ändern, Entfernen, neuer Code, Grenze erreicht, KI aus, kein Internet, Rückkehr ins Netz, drei Schriftgrößen, Tagebuch unverändert, kein Code in Dropbox.
- **Hell und dunkel:** Bildschirmfotos angesehen.

Während der Prüfung behoben: „Entfernen“ war grün statt rot. Eine überholte Kostenabfrage konnte einen neueren Stand verdecken.

Angepasste Tests: Versionsnummern in 11 und 30, Bezeichnung „Zugangscode“ in der Foto-Schnittstelle, Kostenbuch für Test 9. Kein Test wurde abgeschaltet.

## Nicht geprüft

- Echte Aufträge an OpenAI und der echte Cloudflare-Betrieb. Das geht erst nach der Freigabe, weil dafür der produktive Worker geändert werden muss. Danach folgt ein Kontrollfoto.
- Die Anzeige auf einem echten iPhone.
- Listenpreise stammen von der OpenAI-Preisseite (01.01.2027). Steuern sind nicht enthalten.

## iPhone-Abnahme

Testversion: https://raw.githack.com/joesa1958/Naehrwerte/ac31a98fa55d3b85f3112213c584842771305a78/pruefung/katalog-test/index.html

Oben steht „V72 · TEST“. Das Tagebuch liegt im Testordner. Die KI ist nachgestellt: kein Foto geht an OpenAI, es entstehen keine Kosten.

1. Einstellungen öffnen, Bereich „KI-Fotoauswertung“ mit der Rezepte-App vergleichen, hell und dunkel.
2. Auf Plus tippen, „Schätzen“, „Foto mit KI schätzen“, ein beliebiges Foto wählen. Danach zeigen die Einstellungen etwa 0,02 $.
3. Oben bei „Test-Kostengrenze“ auf „0,10 $“ tippen und weitere Fotos auswerten. Nach insgesamt drei Fotos kommt „Kostengrenze erreicht“. Mit „15 $“ geht es weiter.
4. Schalter ausschalten: „Foto mit KI schätzen“ verschwindet. Wieder einschalten.
5. „Kopieren“, dann „Ändern“, einfügen, „Speichern“.

Der Cloudflare-Link führt schon in der Testversion zum echten Worker. Dort bitte noch nichts ändern.
