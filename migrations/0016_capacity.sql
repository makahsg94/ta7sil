-- 2026-12-31: الجلسة بقت كوكي موقّع، والدفعات بقت مرقّمة.
-- users.sessions_valid_from: أي كوكي اتعمل قبل اللحظة دي بيترفض فورًا (خروج/منع).
-- attempts.answers_seq: آخر رقم دفعة اتطبّق، عشان إعادة المحاولة ما تكتبش مرتين.
ALTER TABLE users ADD COLUMN sessions_valid_from TEXT;
ALTER TABLE attempts ADD COLUMN answers_seq INTEGER NOT NULL DEFAULT 0;
