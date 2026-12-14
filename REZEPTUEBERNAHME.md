# GutEssen 57.1 · Rezeptübernahme vom 14.12.2026

Ausgangspunkt ist die veröffentlichte Version 57 (07fadb7). Diese gezielte Korrektur übernimmt die Rezeptfunktion aus der V58-Entwicklung. Die weiteren Änderungen der V58 bleiben getrennt.

Bei vollständigen Portionsangaben für kcal, Eiweiß, Fett und Kohlenhydrate zeigt GutEssen die Werte aus der Rezepte-App. Die eingegebene Anzahl multipliziert alle bekannten Werte einschließlich Ballaststoffen. Komma und Punkt sind möglich. Der Eintrag ist eine Kopie. Unbekannte Zusatzwerte sind null und leisten keinen Beitrag zur Tagessumme. Bestehende Buchungen bleiben erhalten. Die Zutatenrechnung ist weiter anwählbar. Bei geänderten Zutaten oder Portionen mit abweichender nutritionBasis bleibt die Zutatenrechnung verfügbar. Abgesiebte Gerichte mit nutritionMethod gleich filtrate werden gesperrt.

Der erste Profilabgleich erfolgt vor dem Health-Abruf. Ein Start mit abweichenden Profil-IDs hatte bei V57 das Testgewicht nicht geladen.

## Prüfungen

- node tests/recipe-portions.cjs prüft die Umrechnung, fehlende Werte und abweichende Rezeptstände.
- node tests/portion-transfer.cjs mit Playwright und Chromium prüft 11 Fälle mit simuliertem Dropbox-Konto, darunter Eingabe, Speicherung, Neuladen und Filtratsperre.
- node tests/openai-integration.cjs prüft 20 Fälle mit simulierten Antworten.
- Die 37 allgemeinen Prüfungen aus dem V58-Testbestand liefen mit Chromium 131. Bei 22 korrigierten Rezepten wurden jeweils 0,5, 1 und 2 Portionen geprüft. Kein Schreibtest am privaten Tagebuch. Ein realer iPhone-Test steht aus.

Vor der späteren Freigabe von V58 die Kommaeingabe, die Profilprüfung, die Anzeige und die zusätzlichen Tests dieser Version beim Zusammenführen berücksichtigen.
