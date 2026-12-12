# Arbeitsregeln für GutEssen (ChatGPT und Claude)

- Auf Deutsch antworten, duzen, einfache Worte. Keine persönlichen Daten oder Zugangsschlüssel in den öffentlichen Code.
- V52 wird im Zweig `openai-api` entwickelt. ChatGPT implementiert; Claude prüft im Rahmen der vereinbarten Arbeitsteilung. Keine parallelen Änderungen an `main`. Keine Veröffentlichung vor der Freigabe durch den Nutzer.
- Vor Änderungen stets aktuellen Stand lesen. Korrekturen im Entwicklungszweig koordinieren. Die bestehende V51 bleibt bis zur Freigabe auf `main`.
- Abnahmekriterien: Foto zerlegen, sämtliche acht Nährwerte einschließlich Wasser je Bestandteil; eindeutig passende Datenbankwerte priorisieren; Mengen, Name und Nährwerte einzeln korrigieren; löschen/ergänzen/auswählen; jeder Bestandteil als eigener Tagebucheintrag, korrekte Tagesbilanz einschließlich Zuckerregel. Packungsetikett lesen, bei unleserlichem Bild keine Felder überschreiben. Keine unbeabsichtigte Änderung an bestehenden Daten und Funktionen.
- Tests: `node tests/openai-integration.cjs`; zusätzlich bisherige Smoke-Tests und echte iPhone-Tests. Kein OpenAI-Schlüssel im Browser.
