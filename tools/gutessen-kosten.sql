-- GutEssen V72 · Kostenbuch in der vorhandenen D1-Datenbank „app-api-usage“ (Binding API_USAGE_DB).
-- Eine Zeile je KI-Auftrag, Beträge in Millionstel US-Dollar. Die Tabelle api_usage der Wohnmobil-App bleibt unberührt.
-- Einmal bei der Freigabe ausführen. Ein zweites Ausführen ändert nichts: kein Zurücksetzen.
CREATE TABLE IF NOT EXISTS gutessen_kosten (
  id TEXT PRIMARY KEY,
  zeit INTEGER NOT NULL,
  art TEXT NOT NULL,
  stand TEXT NOT NULL,
  reserviert INTEGER NOT NULL,
  kosten INTEGER,
  ein INTEGER, gelesen INTEGER, geschrieben INTEGER, aus INTEGER
);
INSERT OR IGNORE INTO gutessen_kosten (id,zeit,art,stand,reserviert,kosten) VALUES ('start',CAST(strftime('%s','now') AS INTEGER)*1000,'start','start',0,0);
