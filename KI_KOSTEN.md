# GutEssen · KI-Dienst, Kosten und Kostengrenze (ab V72)

## Aufbau

- Die App schickt Fotos an den Cloudflare-Worker `gutessen-api`, dieser an OpenAI (Modell unverändert `gpt-6.1-terra`). Der OpenAI-Schlüssel liegt nur als Secret im Worker.
- Auf dem iPhone liegen nur der Schalter (`kiAn`) und der Zugangscode (`gutessenToken`), nie in Dropbox und nie in einer Sicherung.
- **Der laufende Worker enthält zusätzlich den Dienst der Wohnmobil-App.** `gutessen-worker.js` nie allein hochladen, sondern mit `tools/worker-bauen.cjs` zusammensetzen.

## Kostenerfassung

- Tabelle `gutessen_kosten` in der vorhandenen Datenbank `app-api-usage`: eine Zeile je Auftrag mit Tokens und Kosten. Die Tabelle der Wohnmobil-App bleibt unberührt.
- Grundlage ist der Verbrauch, den OpenAI mit jeder Antwort meldet, mal Listenpreis (Stand 01.01.2027, je 1 Mio. Tokens: Eingabe 1,00 $, Zwischenspeicher gelesen 0,05 $, geschrieben 1,25 $, Ausgabe 5,00 $). Steuern und Umrechnung in Euro sind nicht enthalten. Ändert OpenAI die Preise, `PREIS` im Worker anpassen.
- Der Worker verlangt ausdrücklich den Standardtarif (`service_tier: default`), damit dieser Preis gilt.
- Gezählt wird ab der Freigabe von V72 (Entscheidung der Projektleitung 01.01.2027). Ältere Fotos wurden nie erfasst.
- Meldet OpenAI keinen Verbrauch (Abbruch, Serverfehler), erfindet der Dienst keinen Betrag. Die Reservierung von 0,05 $ zählt gegen die Grenze und steht in der App als „Ungeklärt, vorsorglich mitgezählt“.

## Zurücksetzen (ab V73)

- Taste „Zurücksetzen“ unter „Kosten“, mit Rückfrage. Sie fügt eine neue Startzeile in `gutessen_kosten` ein. Summe, Grenze und „Erfasst seit“ zählen ab dort, für beide iPhones.
- Alte Aufträge bleiben im Kostenbuch, gelöscht wird nichts.
- Läuft gerade ein Auftrag, lehnt der Dienst ab. Sonst ginge dessen Betrag verloren.
- Wer den Zugangscode hat, kann zurücksetzen und damit das Budget neu beginnen. Die äußerste Grenze bleibt das Guthaben bei OpenAI.

## Kostengrenze

- Worker-Variable `GESAMTLIMIT_USD`, zum Beispiel `15` oder `15,50`. Ändern: Cloudflare › `gutessen-api` › Settings › Variables and Secrets › Wert ändern › Deploy.
- Vor jedem Auftrag reserviert der Dienst 0,05 $. Passt das nicht mehr unter die Grenze, geht nichts an OpenAI. Das gilt auch bei gleichzeitigen Aufträgen. Die letzten Cent unter der Grenze bleiben deshalb ungenutzt.
- Die Grenze gilt für die Gesamtsumme. Es gibt kein Tages- oder Monatslimit.
- Fehlt die Grenze, ist sie ungültig oder die Datenbank nicht lesbar, nimmt der Dienst keinen Auftrag an.

## Veröffentlichung (nur nach Freigabe)

Für V72 am 01.01.2027 ausgeführt (Worker-Version `e76d5047`), für V73 am selben Tag (Worker-Version `9aa11126`, laufend). Für spätere Worker-Änderungen gelten die Schritte 1, 3 und 4; `GESAMTLIMIT_USD` dabei aus der laufenden Version übernehmen (`inherit`), nicht neu setzen.

1. Laufenden Worker erneut sichern und mit der Sicherung vergleichen.
2. `tools/gutessen-kosten.sql` in `app-api-usage` ausführen. Der Zeitpunkt steht danach als „Erfasst seit“ in der App.
3. Worker zusammensetzen und hochladen. Alle Secrets und die Datenbankbindung behalten, `GESAMTLIMIT_USD` = `15` ergänzen.
4. Prüfen: `/health` meldet Version 2 (ab V73: 3), `/kosten` ohne Code antwortet mit 401, `/womo-usage` ohne Code ebenfalls.
5. Rückweg-Zweig `referenz-v71-d2782a5` anlegen, App ohne `pruefung/` nach `main`.

Die Reihenfolge ist unkritisch: V71 arbeitet mit dem neuen Worker weiter. V72 zeigt mit dem alten Worker nur „Dienst nicht erreichbar“ bei den Kosten.

**Rückweg V73 auf V72:** App aus `referenz-v72-449c522`, Worker auf Version `e76d5047`. Nach einem Zurücksetzen zählt er wieder alle Aufträge zusammen.

**Rückweg auf V71:** App aus `referenz-v71-d2782a5`, Worker bei Cloudflare unter „Deployments“ auf Version `0c376165` zurückstellen. Die Kostentabelle bleibt stehen.
