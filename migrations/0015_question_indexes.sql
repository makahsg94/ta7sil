-- فهارس ناقصة كانت بتخلي قائمة بنك الأسئلة في لوحة التحكم تقرأ ~289 ألف صف في كل نداء:
-- الاستعلام بيعمل COUNT لكل سؤال على exam_questions و answers، والعمودين دول مكنش عليهم فهرس،
-- فكل سؤال كان بيعمل مسح كامل للجدولين. الفهرسين دول بيحولوا كل عدّ لبحث فوري.
CREATE INDEX IF NOT EXISTS idx_examq_question ON exam_questions(question_id);
CREATE INDEX IF NOT EXISTS idx_answers_question ON answers(question_id);
-- ترتيب بنك الأسئلة في لوحة التحكم بيعمل ORDER BY created_at DESC على كل الصفوف
-- قبل الـLIMIT، فالفهرس ده بيخلي الترتيب مقروء من الفهرس مباشرة.
CREATE INDEX IF NOT EXISTS idx_questions_created ON questions(created_at DESC);
