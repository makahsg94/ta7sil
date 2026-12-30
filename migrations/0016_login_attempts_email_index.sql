-- أداء الدخول: فهرس لعدّاد المحاولات حسب المفتاح (email) والوقت.
-- استعلام overLimit في _lib/security.ts يعدّ على login_attempts بعمود email
-- (اللي بيخزّن مفتاح login:<username>) بدون فهرس، فكان يعمل SCAN كامل مع كبر الجدول.
-- فهرس الـIP الموجود idx_login_attempts (ip, created_at) يغطي عدّاد الـIP.
CREATE INDEX IF NOT EXISTS idx_login_attempts_email
  ON login_attempts(email, created_at);
