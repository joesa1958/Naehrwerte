# GutEssen · Projektstatus am 14. Dezember 2026

**V57 ist der nachgewiesene Webstand.** Die Qualitätsprüfung ist abgeschlossen. Eine Reparatur oder Veröffentlichung ist nicht freigegeben. Dieser Dokumentationszweig ändert keine Programmdatei.

## Welcher Stand gilt?

| Quelle | Stand | Einordnung |
|---|---|---|
| Übergabe vom 11.12. | V51, 6a6840b vom 09.12. | Historische Grundlage für Anforderungen, Entscheidungen und Testdaten |
| GitHub main | [07fadb7](https://github.com/joesa1958/Naehrwerte/commit/07fadb7feb9323802d5af34b95900bacab510f97) vom 13.12. | APP_VERSION, HTML-Verweise und version.json auf 57 |
| [Öffentliche Web-App](https://joesa1958.github.io/Naehrwerte/) | V57 | Anmeldeseite geladen, Skript- und CSS-Verweise sowie [Versionsdatei](https://joesa1958.github.io/Naehrwerte/version.json) geprüft |
| Manifest | Icon-Verweise v56 | Kein Beleg für abweichende Programmlogik |
| README und CLAUDE.md | teils V51/V52 | Frühere Entwicklungsabsprachen erhalten. Der tatsächliche Stand auf main ist weiter. Health liest TXT zuerst, JSON als Rückfall. |
| Cloudflare Worker | Quelltext in gutessen-worker.js | Live-Version, Konfiguration und erfolgreiche reale Fotoanalyse nicht nachgewiesen |

Seit der Übergabe hat sich insbesondere der Fotozugang geändert. Der untersuchte Code verwendet einen separaten Worker. Hinzu kamen die Quellenansicht der Nährwerte, die überarbeitete Analyse und zuletzt die gemeinsame Suche über mehrere Quellen. Die frühere Schlüsseldatei gehört nicht zur aktiven V57-Fotoanbindung.

## Bestand und Grenzen

- **Anwendung** — Statische Web-App mit Hash-Navigation, HTML, CSS und JavaScript. Keine Build-Pipeline im geprüften Baum. Start über Browser oder Home-Bildschirm. Versionsabfrage beim Start und bei Rückkehr. Kein garantierter Kaltstart ohne Internet.
- **Bedienung** — Tagesansicht, Mahlzeiten, Getränke, Schätzungen, Foto, Gruppen, Rezepte, Favoriten, Verlauf, Quellenanalyse, Monatsbericht und Zeitraumprotokoll. Wischmenü, gemeinsame Mahlzeiten und die vereinbarten Erinnerungszeiten 13 und 18 Uhr sind bewusste Projektentscheidungen.
- **Daten** — Gemeinsames JSON-Schema v2. Profile, Tage, Gewicht und Pausen je Person. Lebensmittel, Favoriten, Mahlzeiten und Zutatenzuordnungen gemeinsam. Einträge tragen eigene Nährwertkopien. Die Wahl der Person ist keine separate Anmeldung.
- **Quellen** — BLS 4.0 mit 7.140 Datensätzen und einem lokalen Zusatz, Open Food Facts per Text oder Barcode, eigene Produkte, Schätztabellen und Rezeptdatei im Lesezugriff. ZXing lokal. GutEssen Data ist weder erforderlich noch als produktive Quelle eingebunden.
- **Speicherung** — Lokaler Grundstand plus ausstehende Aktionen. Abgleich per Dropbox mit Revisionsvergleich, Wiederholungen und vollständigem JSON-Upload. JSON-Export vorhanden. Rücksicherung und Wiederanmeldung mit offenen Änderungen sind nicht ausreichend abgesichert.
- **Health** — Kurzbefehl → Dropbox → Web-App für Gewicht und aktive Energie. Separater Status für Trinkhinweise. Keine direkte HealthKit-Verbindung und kein Export von Ernährungseinträgen an Apple Health.
- **Qualität** — 20/20 Repository-Prüfungen und 37/37 angepasste Übergabeprüfungen erfolgreich. Zusätzliche Fälle zeigen neun P1-, zwölf P2-, sechs P3- und drei P4-Themen. Kein belegter Schaden in realen Daten. Gerätebetrieb, externe Dienste und Wiederherstellung bleiben teilweise offen.

## Bis zur Reparatur

Möglichst nur ein Fenster nutzen. Vor Profil- oder Gerätewechsel den Abgleich abwarten. Bei offenen Änderungen vor dem Trennen einen geschützten Export anlegen. Geschätzte Gerichte nicht unverändert erneut speichern. Lange Protokolle in Abschnitte von höchstens 400 Tagen aufteilen. Bei fraglichen Einheiten, besonders bei festen Lebensmitteln in ml, die Zuordnung prüfen.

## Nächster Schritt

Nach gesonderter Freigabe mit Sicherung und Regressionstests beginnen. Zuerst lokale Daten, Profilbindung und Abgleich absichern, danach Einträge und Auswertungen korrigieren. Die vorhandene Oberfläche soll erhalten bleiben. Eine neue Veröffentlichung setzt eine eigene Abnahme voraus.

[Prüfbericht mit Nachweisen](QUALITAETSPRUEFUNG.md) · [Entwicklungsstufen](REPARATURPLAN.md)
