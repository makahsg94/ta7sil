-- صورة الملف الشخصي: صورة صغيرة (مصغّرة في المتصفح) محفوظة في D1 وتُقدّم من /api/photos/:id
CREATE TABLE IF NOT EXISTS user_photos (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  bytes BLOB NOT NULL,
  byte_size INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
