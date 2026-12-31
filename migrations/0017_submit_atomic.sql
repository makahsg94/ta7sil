-- 2026-12-31: تسليم ذرّي ومرة واحدة.
-- submit_claim: قفل الالتقاط (compare-and-set) — طلب تسليم واحد بس بيكسب.
-- notified_at: قفل إشعار النتيجة — إشعار واحد لكل محاولة.
ALTER TABLE attempts ADD COLUMN submit_claim TEXT;
ALTER TABLE attempts ADD COLUMN notified_at TEXT;
