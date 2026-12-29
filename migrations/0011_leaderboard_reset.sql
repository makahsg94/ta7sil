-- تصفير الترتيب: تاريخ البداية الجديدة لحساب معيّن في المتصدرين (السجلات القديمة تفضل في الداتا)
ALTER TABLE users ADD COLUMN leaderboard_reset_at TEXT;
