# GutEssen V73 · KI-Verbrauch zurücksetzen – Prüfbericht

01.01.2027 · Zweig `claude/project-thread-cx7asv`, App-Stand `580b69e` · Vorher produktiv: V72 (`449c522`)

## Ergebnis

**Freigegeben durch die Projektleitung am 01.01.2027 und veröffentlicht.** Worker-Version `9aa11126`.

## Was neu ist

Unter „Kosten“ steht „Zurücksetzen“. Nach einer Rückfrage zeigt „Bisher verbraucht“ wieder 0,00 $, „Erfasst seit“ bekommt das neue Datum und das Budget bis zur Grenze beginnt von vorn. Das gilt für beide iPhones. Die Grenze selbst und das Guthaben bei OpenAI ändern sich nicht.

- Die Taste erscheint nur, wenn es etwas zurückzusetzen gibt.
- Frühere Aufträge bleiben bei Cloudflare im Kostenbuch gespeichert.
- Während eines laufenden KI-Auftrags wird das Zurücksetzen abgelehnt, damit kein Betrag verloren geht.
- Sonst ist nichts geändert.

## Testläufe

WebKit und Chromium: **je 35 Testdateien bestanden.** Neu geprüft: Zurücksetzen und neue Grenze danach, Abbrechen, Doppeltipp, kein Internet, Verbindung weg, falscher Code, laufender Auftrag, leeres Kostenbuch, hell und dunkel. Echter Worker-Code, OpenAI nachgestellt.

Nicht von Claude geprüft: echtes iPhone und ein echtes Zurücksetzen bei Cloudflare.

## iPhone-Abnahme

Testversion: https://raw.githack.com/joesa1958/Naehrwerte/580b69e788c665f6b9c6478ab6208b5138e0ee42/pruefung/katalog-test/index.html

Oben steht „V73 · TEST“. Die KI ist nachgestellt, es entstehen keine Kosten, und der echte Verbrauch bleibt unberührt.

1. Ein Foto auswerten, falls in den Einstellungen noch 0,00 $ steht.
2. Einstellungen › Kosten › „Zurücksetzen“, dann „Abbrechen“: Der Betrag bleibt.
3. Noch einmal „Zurücksetzen“, dann „Ja, zurücksetzen“: 0,00 $, die Taste verschwindet.

## Veröffentlichung und Rückweg

Worker und App wie in KI_KOSTEN.md, zuerst der Worker. Rückweg: App aus `referenz-v72-449c522`, Worker-Version `e76d5047`. Nach einem Zurücksetzen zählt der ältere Worker wieder alle Aufträge zusammen.
