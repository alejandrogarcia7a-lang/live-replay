-- Un live = un video + un producto + su configuración (JSON en "data")
CREATE TABLE IF NOT EXISTS lives (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  data        TEXT NOT NULL,
  published   INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

-- Lo que pasa en la página: view, watch (segundos vistos), buy, like, question, banner, sound
CREATE TABLE IF NOT EXISTS events (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  live_id  TEXT NOT NULL,
  type     TEXT NOT NULL,
  session  TEXT NOT NULL,
  value    REAL,
  text     TEXT,
  ts       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_live_type ON events (live_id, type);
CREATE INDEX IF NOT EXISTS events_live_ts ON events (live_id, ts);
