ALTER TABLE chapters ADD COLUMN quiz_json TEXT;
ALTER TABLE chapters ADD COLUMN glossary_json TEXT;

CREATE TABLE chapter_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  sections_done TEXT NOT NULL DEFAULT '[]',
  quiz_correct INTEGER NOT NULL DEFAULT 0,
  quiz_total INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, chapter_id)
);
CREATE INDEX idx_chapter_progress_user ON chapter_progress(user_id);
