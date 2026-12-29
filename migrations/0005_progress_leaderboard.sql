ALTER TABLE users ADD COLUMN hide_from_leaderboard INTEGER NOT NULL DEFAULT 0;

CREATE TABLE progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  state TEXT NOT NULL DEFAULT 'done' CHECK (state IN ('opened','done')),
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, resource_id)
);
CREATE INDEX idx_progress_user ON progress(user_id);
