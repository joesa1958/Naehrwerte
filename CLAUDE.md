# Arbeitsregeln für GutEssen (ChatGPT und Claude)

- Auf Deutsch antworten, duzen, einfache Worte. Keine persönlichen Daten oder Zugangsschlüssel in den öffentlichen Code.
- Produktiv ist V59 auf main (Freigabe 19.12.2026, direkter Wechsel von V57.3). Vor Änderungen zuerst PROJEKTSTATUS.md, PRUEFBERICHT_V59.md und FREIGABEPRUEFUNG.md lesen. Nur synthetische Testdaten verwenden. Keine parallelen Änderungen an main, an produktiven Dateien oder am produktiven Worker.
- Rückweg V57.3 in referenz-v57.3-22312f4, V58 in referenz-v58-936b4ee, V57 in referenz-v57-07fadb7 erhalten. Neue Entwicklung nur in eigenem Zweig. Keine Veröffentlichung und kein Zusammenführen ohne gesonderte Freigabe. V51 und V52 sind historische Versionsangaben.
- Abnahmekriterien: Foto zerlegen, sämtliche acht Nährwerte einschließlich Wasser je Bestandteil; eindeutig passende Datenbankwerte priorisieren; Mengen, Name und Nährwerte einzeln korrigieren; löschen/ergänzen/auswählen; jeder Bestandteil als eigener Tagebucheintrag, korrekte Tagesbilanz einschließlich Zuckerregel. Packungsetikett lesen, bei unleserlichem Bild keine Felder überschreiben. Keine unbeabsichtigte Änderung an bestehenden Daten und Funktionen.
- Tests: `node tests/run.cjs`; zusätzlich bisherige Smoke-Tests und echte iPhone-Tests. Kein OpenAI-Schlüssel im Browser.
