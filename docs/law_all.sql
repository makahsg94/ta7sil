-- القانون: ٤ امتحانات مختلطة (اختياري + صح/خطأ + سؤال مقالي واحد في كل امتحان).
-- المحتوى والمفاتيح زي ما هي — ده إعادة توزيع بس.

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-e-01', s.id, NULL, NULL, 'short_answer', 'اذكر خصائص القانون الأربعة، واشرح كل خاصية كما وردت في الملخص.', 'medium', '١. قانون عام (المساواة): يطبق على الجميع، وتتحقق المساواة بثلاث خطوات: أن يُكتب، وأن يُطبق، وأن يُنفَّذ.
٢. قانون ملزم (إجباري): مخالفته تستوجب عقاب، والعقاب ثلاثة أنواع: عمل (وظيفي)، ومال (غرامة)، وجسدي (حبس).
٣. قانون مجتمع: قبل كتابته يجب سؤال المجتمع ودراسته.
٤. قانون سلوك: لا يهتم إلا بالتصرف الخارجي فقط، ولا يحاسب على النوايا.', 'ورقة ملخص القانون — س١ خصائص القانون', NULL, 'published', '2026-12-28T03:40:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-e-02', s.id, NULL, NULL, 'short_answer', 'اشرح أنواع القانون: المكتوب (التشريع) وغير المكتوب (العرف)، مع الترتيب الإلزامي بينهما.', 'medium', 'الترتيب إلزامي: يبدأ بالمكتوب ثم غير المكتوب (العرف).
أ) المكتوب (التشريع):
١. الدستور: القائد، ينظم ويوجه القانون العادي (حقوق، أخلاق، مساواة).
٢. القانون العادي: ينظم حياة الإنسان (٢٠٠٠٠ قانون)، يكتبه مجلس النواب.
٣. القانون المساعد: يشرح القانون العادي، يصدره رئيس الوزراء.
ب) غير المكتوب (العرف): ملزم في المحكمة وليس عرف شائع.
- شروطه: قديم، لا يخالف القانون، يتبعه الكثير، مستمر (لا نية لإلغائه).
- أنواعه: عام، خاص، مهني (عمل).', 'ورقة ملخص القانون — س٢ أنواع القانون', NULL, 'published', '2026-12-28T03:40:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-e-03', s.id, NULL, NULL, 'short_answer', 'اذكر شروط الحق الأربعة، مع بيان السن في الحق المالي والحق الشخصي وأمثلة المرض العقلي.', 'medium', '١. السن: الحق المالي عند ٢١ سنة، والحق الشخصي من الميلاد.
٢. عدم مخالفة القانون.
٣. عدم الإضرار بالغير.
٤. عدم وجود مرض عقلي (مرتبط بالمالي فقط، ويُعامل كـ ٧ سنوات)، وأمثلته: المجنون، السفيه، المسجون، الغائب (يُبحث عنه سنة ثم يُحكم بوفاته، وإذا عاد يُبطل زواج زوجته وترجع أمواله).', 'ورقة ملخص القانون — س٣ شروط الحق', NULL, 'published', '2026-12-28T03:40:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-e-04', s.id, NULL, NULL, 'short_answer', 'اشرح أنواع الحق وعلاقته بالقانون.', 'medium', '١. مالي: مرتبط بمال الشخص وعقود (بيع)، يشترط ٢١ سنة، ويجوز التنازل عنه. (استثناء: عمل عند ١٥، زواج عند ١٨)
٢. شخصي: مرتبط بالشخص (اسم، نسب، ميلاد، وفاة)، ولا يجوز التنازل عنه.
- علاقة الحق بالقانون: يعطي ← يحمي ← ينظم ← يُنشأ.
- رابط خاص: حق الميراث يربط المالي بالشخصي.', 'ورقة ملخص القانون — س٤ أنواع الحق', NULL, 'published', '2026-12-28T03:40:00Z'
FROM subjects s WHERE s.name = 'قانون';

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-00-1', s.id, NULL, NULL, 'mcq', 'القانون كما ورد في المحاضرة هو مجموع القواعد التي تنظّم:', 'medium', 'المحاضرة تعرّف القانون بأنه مجموع قواعد تنظم سلوك الفرد داخل المجتمع.', 'محاضرة 0 — نشأة القانون وملامحه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-1-o1', 'q-00-1', 0, 'سلوك الفرد داخل المجتمع', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-1-o2', 'q-00-1', 1, 'علاقات الدول ببعضها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-1-o3', 'q-00-1', 2, 'المعاملات التجارية فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-00-2', s.id, NULL, NULL, 'mcq', 'أي وصف مما يلي ليس من خصائص القاعدة القانونية كما وردت؟', 'medium', 'المحاضرة تنص على أن القاعدة القانونية ملزمة ومكفولة بجزاء، لا اختيارية.', 'محاضرة 0 — نشأة القانون وملامحه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-2-o1', 'q-00-2', 0, 'قاعدة عامة ومجردة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-2-o2', 'q-00-2', 1, 'قاعدة ملزمة مكفولة بجزاء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-2-o3', 'q-00-2', 2, 'قاعدة اختيارية غير ملزمة', 1);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-00-3', s.id, NULL, NULL, 'mcq', 'من الجهة التي تُطبّق القانون؟', 'medium', 'الإصدار لمجلس النواب، والتطبيق للقاضي، والتنفيذ للحكومة.', 'محاضرة 0 — نشأة القانون وملامحه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-3-o1', 'q-00-3', 0, 'القاضي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-3-o2', 'q-00-3', 1, 'مجلس النواب', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-3-o3', 'q-00-3', 2, 'الحكومة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-00-5', s.id, NULL, NULL, 'mcq', 'من وظائف القانون وغاياته كما وردت:', 'medium', 'المحاضرة تذكر أربع وظائف: الآداب والعدل، الصالح العام، الأمان والاستقرار، ومنع الفوضى.', 'محاضرة 0 — نشأة القانون وملامحه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-5-o1', 'q-00-5', 0, 'المحافظة على الآداب العامة وتحقيق العدل', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-5-o2', 'q-00-5', 1, 'تحقيق الأمان والاستقرار القانوني', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-5-o3', 'q-00-5', 2, 'كل ما سبق', 1);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-00-6', s.id, NULL, NULL, 'mcq', 'الجهة المسؤولة عن إصدار القانون هي:', 'medium', 'إصدار القانون لمجلس النواب، وتنفيذه للحكومة.', 'محاضرة 0 — نشأة القانون وملامحه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-6-o1', 'q-00-6', 0, 'مجلس النواب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-6-o2', 'q-00-6', 1, 'القاضي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-00-6-o3', 'q-00-6', 2, 'الحكومة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-1', s.id, NULL, NULL, 'mcq', 'الحق كما عرّفته المحاضرة:', 'medium', 'التعريف في المحاضرة: ميزة يعطيها القانون لشخص واحد تمكّنه من السيطرة على شيء معين، والقول بأن الدولة هي المانحة غير دقيق.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-1-o1', 'q-01-1', 0, 'ميزة يعطيها القانون لشخص تمكّنه من السيطرة على شيء معين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-1-o2', 'q-01-1', 1, 'ميزة تمنحها الدولة لأفرادها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-1-o3', 'q-01-1', 2, 'اتفاق بين شخصين', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-2', s.id, NULL, NULL, 'mcq', 'علاقة القانون بالحق حسب المحاضرة أنه:', 'medium', 'المحاضرة: القانون سبب وجود الحق، ويحميه من التعدي، وينظّمه ويرتّبه.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-2-o1', 'q-01-2', 0, 'ينشئ الحق ويحميه وينظّمه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-2-o2', 'q-01-2', 1, 'يحمي الحق فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-2-o3', 'q-01-2', 2, 'لا علاقة له بالحق', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-3', s.id, NULL, NULL, 'mcq', 'أي مما يلي يُعد حقًا شخصيًا؟', 'medium', 'أمثلة الحق الشخصي في المحاضرة: الاسم، الجنسية، النسب، الميراث، الحقوق السياسية.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-3-o1', 'q-01-3', 0, 'الحق في الاسم', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-3-o2', 'q-01-3', 1, 'حق البيع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-3-o3', 'q-01-3', 2, 'حق الشراء', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-4', s.id, NULL, NULL, 'mcq', 'متى «يتم» الحق المالي كما ورد في المحاضرة؟', 'medium', 'المحاضرة: يتم الحق المالي إذا تركه صاحبه 15 عامًا دون استخدام، كمن يترك شقة خالية 15 سنة.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-4-o1', 'q-01-4', 0, 'إذا تركه صاحبه 15 عامًا دون استخدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-4-o2', 'q-01-4', 1, 'إذا بلغ صاحبه 21 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-4-o3', 'q-01-4', 2, 'إذا تنازل عنه صاحبه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-6', s.id, NULL, NULL, 'mcq', 'سن الحق المالي الأساسي كما ورد في المحاضرة:', 'medium', 'الأصل 21 عامًا، مع استثناءات: عقد العمل 15 وعقد الزواج 18.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-6-o1', 'q-01-6', 0, '15 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-6-o2', 'q-01-6', 1, '21 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-6-o3', 'q-01-6', 2, '18 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-7', s.id, NULL, NULL, 'mcq', 'الحق الشخصي ينتهي:', 'medium', 'الحق الشخصي ينشأ بالميلاد وينتهي بالوفاة، ولا يجوز التنازل عنه.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-7-o1', 'q-01-7', 0, 'بوفاة صاحبه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-7-o2', 'q-01-7', 1, 'بزوال المال', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-7-o3', 'q-01-7', 2, 'بالتنازل عنه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-01-8', s.id, NULL, NULL, 'mcq', 'عقد العمل يكون من سن:', 'medium', 'المحاضرة تذكر عقد العمل من 15 عامًا، وعقد الزواج من 18.', 'محاضرة 1 — الحق: تعريفه وأنواعه', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-8-o1', 'q-01-8', 0, '15 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-8-o2', 'q-01-8', 1, '18 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-01-8-o3', 'q-01-8', 2, '21 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-1', s.id, NULL, NULL, 'mcq', 'السن المطلوب لممارسة الحق المالي في الأصل كما ورد في المحاضرة:', 'medium', 'المحاضرة تجعل الأصل في الحق المالي 21 عامًا، وتستثني حق العمل وحق الزواج.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-1-o1', 'q-03-1', 0, '21 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-1-o2', 'q-03-1', 1, '15 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-1-o3', 'q-03-1', 2, '18 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-2', s.id, NULL, NULL, 'mcq', 'أي مما يلي ذكره المحاضرة مثالًا على ممارسة حق تخالف القانون؟', 'medium', 'من أمثلة المحاضرة: الزواج من خمس فتيات، التجارة في المخدرات، وتجارة الأعضاء البشرية.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-2-o1', 'q-03-2', 0, 'تجارة الأعضاء البشرية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-2-o2', 'q-03-2', 1, 'الزواج من الزوجة الثانية بعد إعلان الأولى', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-2-o3', 'q-03-2', 2, 'عقد العمل في سن 15', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-3', s.id, NULL, NULL, 'mcq', 'حسب المحاضرة، الزواج من الزوجة الثانية:', 'medium', 'الزواج حق، لكن ممارسته لا يجوز أن تضر الآخرين، ولهذا لا يكون إلا بعد إعلان الزوجة الأولى.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-3-o1', 'q-03-3', 0, 'لا يجوز إلا بعد إعلان الزوجة الأولى', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-3-o2', 'q-03-3', 1, 'يجوز دون أي قيد لأنه حق', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-3-o3', 'q-03-3', 2, 'ممنوع دائمًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-4', s.id, NULL, NULL, 'mcq', 'المدة التي إذا تجاوزها فقد الشخص ولم يتم رجوعه تحكم المحكمة بوفاته:', 'medium', 'المحاضرة تحددها بأكثر من سنة، وبعدها تحكم المحكمة بوفاته ويُوزّع ماله على الورثة.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-4-o1', 'q-03-4', 0, 'أكثر من سنة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-4-o2', 'q-03-4', 1, 'أكثر من 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-4-o3', 'q-03-4', 2, 'أكثر من 21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-5', s.id, NULL, NULL, 'mcq', 'ممن ذكرهن المحاضرة في الذين لا يمارسون حقوقهم المالية بسبب عارض عقلي:', 'medium', 'المحاضرة تذكر أربع حالات: المجنون، السفيه، المفقود، المسجون، ولا يمارسون حقوقهم المالية إلا بعد زوال السبب أو المرض.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-5-o1', 'q-03-5', 0, 'المجنون والسفيه والمفقود والمسجون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-5-o2', 'q-03-5', 1, 'القاصر فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-5-o3', 'q-03-5', 2, 'المسافر فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-6', s.id, NULL, NULL, 'mcq', 'السن المطلوب لممارسة الحق الشخصي:', 'medium', 'الحق الشخصي يُمارس بالبلوغ، أما الحق المالي فالأصل فيه 21 عامًا.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-6-o1', 'q-03-6', 0, 'البلوغ', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-6-o2', 'q-03-6', 1, '21 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-6-o3', 'q-03-6', 2, '18 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-7', s.id, NULL, NULL, 'mcq', 'إذا عاد المفقود بعد الحكم بوفاته وكانت زوجته قد تزوجت غيره:', 'medium', 'المحاضرة: تحكم المحكمة ببطلان الزواج الثاني، أما إن لم تكن تزوجت فتعود إليه بعقد زواج جديد.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-7-o1', 'q-03-7', 0, 'تحكم المحكمة ببطلان الزواج الثاني', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-7-o2', 'q-03-7', 1, 'يبقى الزواج الثاني نافذًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-7-o3', 'q-03-7', 2, 'تعود إليه الزوجة بعقد جديد مع بقاء الزواج الثاني', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-03-8', s.id, NULL, NULL, 'mcq', '«ممارسة أي حق بحرية تامة» حسب المحاضرة:', 'medium', 'المحاضرة تنص على أنه لا يجوز ممارسة أي حق بحرية تامة إذا كان يؤدي إلى الإضرار بالآخرين.', 'محاضرة 3 — شروط ممارسة الحق', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-8-o1', 'q-03-8', 0, 'غير جائزة إن أدت إلى الإضرار بالآخرين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-8-o2', 'q-03-8', 1, 'جائزة دائمًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-03-8-o3', 'q-03-8', 2, 'جائزة في الحقوق المالية فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-1', s.id, NULL, NULL, 'mcq', 'متى يمنح القانون الحماية للإنسان؟', 'medium', 'المحاضرة: يمنح القانون الحماية للإنسان بمجرد الميلاد، أما في حالة الوفاة فلا يعطيه أي حماية.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-1-o1', 'q-04-1', 0, 'بمجرد الميلاد', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-1-o2', 'q-04-1', 1, 'عند البلوغ', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-1-o3', 'q-04-1', 2, 'عند بلوغ 21 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-2', s.id, NULL, NULL, 'mcq', 'حماية القانون للحمل المستكن قبل الميلاد تكون:', 'medium', 'المحاضرة تحددها بالميراث فقط، وبشرط أن يولد حيًا.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-2-o1', 'q-04-2', 0, 'في الميراث فقط وبشرط أن يولد حيًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-2-o2', 'q-04-2', 1, 'في الميراث وفي الحقوق المالية كلها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-2-o3', 'q-04-2', 2, 'لا حماية له على الإطلاق', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-3', s.id, NULL, NULL, 'mcq', 'ميلاد الشركة يكون:', 'medium', 'المحاضرة: ميلاد الشركة يكون بتسجيلها في سجلات الدولة، ويكون لها سجل تجاري.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-3-o1', 'q-04-3', 0, 'بتسجيلها في سجلات الدولة ويكون لها سجل تجاري', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-3-o2', 'q-04-3', 1, 'باتفاق الشركاء فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-3-o3', 'q-04-3', 2, 'ببدء نشاطها التجاري', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-4', s.id, NULL, NULL, 'mcq', 'الحق في الاسم والحق في الجنسية بالنسبة للشركة هما:', 'medium', 'المحاضرة تعطي الشركة حقًا شخصيًا مثل الاسم والجنسية، وحقًا ماليًا مثل البيع والشراء والإيجار.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-4-o1', 'q-04-4', 0, 'حق شخصي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-4-o2', 'q-04-4', 1, 'حق مالي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-4-o3', 'q-04-4', 2, 'ليسا من حقوق الشركة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-5', s.id, NULL, NULL, 'mcq', 'حسب المحاضرة، القانون يمنح الحماية والأمان لـ:', 'medium', 'المحاضرة تنص على أن القانون يمنح الحماية والأمان لشخصين فقط: الإنسان والشركات.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-5-o1', 'q-04-5', 0, 'شخصين فقط: الإنسان والشركات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-5-o2', 'q-04-5', 1, 'كل من له حق مالي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-5-o3', 'q-04-5', 2, 'الأشخاص الطبيعيين فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-6', s.id, NULL, NULL, 'mcq', 'من حالات وفاة الشركة كما وردت في المحاضرة:', 'medium', 'المحاضرة تذكر ثلاثة أسباب: انتهاء الشركة، إفلاسها، أو اتفاق أصحابها على عدم استمرارها.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-6-o1', 'q-04-6', 0, 'انتهاؤها أو إفلاسها أو اتفاق أصحابها على عدم استمرارها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-6-o2', 'q-04-6', 1, 'تغيير نشاطها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-6-o3', 'q-04-6', 2, 'تغيير مقرها', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-7', s.id, NULL, NULL, 'mcq', 'الشخص الطبيعي حسب المحاضرة هو:', 'medium', 'المحاضرة: أي إنسان وُلد حيًا، سواء كان صغيرًا أو كبيرًا أو عاقلًا أو مجنونًا أو مسجونًا.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-7-o1', 'q-04-7', 0, 'أي إنسان وُلد حيًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-7-o2', 'q-04-7', 1, 'الإنسان العاقل البالغ فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-7-o3', 'q-04-7', 2, 'الإنسان غير المسجون فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-04-8', s.id, NULL, NULL, 'mcq', 'المقصود بالحماية في المحاضرة:', 'medium', 'المحاضرة تحدد معنى الحماية: الحفاظ على الحقوق الشخصية والمالية، وعدم السماح لأي شخص بالتعدي عليهم.', 'محاضرة 4 — أنواع الأشخاص في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-8-o1', 'q-04-8', 0, 'الحفاظ على الحقوق الشخصية والمالية وعدم السماح بالتعدي عليها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-8-o2', 'q-04-8', 1, 'منح الشخص أهلية كاملة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-04-8-o3', 'q-04-8', 2, 'إعفاء الشخص من المسؤولية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-1', s.id, NULL, NULL, 'mcq', 'الحق الشخصي للإنسان أو للشركة يكون:', 'medium', 'المحاضرة: يكون الحق الشخصي للإنسان أو للشركة بالميلاد.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-1-o1', 'q-05-1', 0, 'بالميلاد', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-1-o2', 'q-05-1', 1, 'عند بلوغ 21 عامًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-1-o3', 'q-05-1', 2, 'عند بلوغ 18 عامًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-2', s.id, NULL, NULL, 'mcq', 'إذا خالف العقد شرط السن، فإن العقد:', 'medium', 'المحاضرة: في حالة مخالفة شرط السن يكون العقد باطلًا وغير صحيح.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-2-o1', 'q-05-2', 0, 'باطل وغير صحيح', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-2-o2', 'q-05-2', 1, 'صحيح مع تعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-2-o3', 'q-05-2', 2, 'صحيح إذا وافق الطرفان', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-3', s.id, NULL, NULL, 'mcq', 'الشخص من 7 حتى 18 سنة في حالة ارتكاب جريمة:', 'medium', 'المحاضرة تعامل من 7 حتى 18 معاملة الأحداث، أي الإيداع في مكان تأهيلي.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-3-o1', 'q-05-3', 0, 'يُودع في مكان تأهيلي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-3-o2', 'q-05-3', 1, 'لا عقاب عليه على الإطلاق', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-3-o3', 'q-05-3', 2, 'يحاسب عقابًا كاملًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-4', s.id, NULL, NULL, 'mcq', 'العقاب في حالة التعدي على الحق المالي:', 'medium', 'المحاضرة: العقاب هو التعويض، أي سداد مبلغ مالي يحدده القاضي.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-4-o1', 'q-05-4', 0, 'التعويض، أي سداد مبلغ مالي يحدده القاضي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-4-o2', 'q-05-4', 1, 'السجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-4-o3', 'q-05-4', 2, 'الإعدام', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-5', s.id, NULL, NULL, 'mcq', 'الشخص الأكبر من 18 سنة إذا ارتكب جريمة قتل، فعقابه حسب المحاضرة:', 'medium', 'المحاضرة: من أكبر من 18 يحاسب عقابًا كاملًا، فإن قتل فالإعدام، وإن ضرب فالسجن.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-5-o1', 'q-05-5', 0, 'الإعدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-5-o2', 'q-05-5', 1, 'السجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-5-o3', 'q-05-5', 2, 'التعويض', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-6', s.id, NULL, NULL, 'mcq', 'الشخص الأقل من 7 سنوات في حالة ارتكاب جريمة:', 'medium', 'المحاضرة تنص على أنه لا عقاب ولا سجن لمن هو أقل من 7 سنوات.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-6-o1', 'q-05-6', 0, 'لا عقاب ولا سجن', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-6-o2', 'q-05-6', 1, 'يُودع في مكان تأهيلي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-6-o3', 'q-05-6', 2, 'يحاسب عقابًا كاملًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-7', s.id, NULL, NULL, 'mcq', 'الحق المالي حسب المحاضرة هو أي حق:', 'medium', 'المحاضرة تعرّفه بأنه أي حق ينتج عنه مال أو يكون مكتوبًا في عقد بين طرفين.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-7-o1', 'q-05-7', 0, 'ينتج عنه مال أو يكون مكتوبًا في عقد بين طرفين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-7-o2', 'q-05-7', 1, 'يتعلق بالاسم والجنسية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-7-o3', 'q-05-7', 2, 'ينشأ بالميلاد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-05-8', s.id, NULL, NULL, 'mcq', 'خلاصة المحاضرة أن التعدي على الحق الشخصي عقابه:', 'medium', 'الخلاصة: التعدي على الحق الشخصي عقابه السجن أو الحبس أو الإعدام، والتعدي على الحق المالي عقابه التعويض فقط.', 'محاضرة 5 — السن في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-8-o1', 'q-05-8', 0, 'السجن أو الحبس أو الإعدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-8-o2', 'q-05-8', 1, 'التعويض فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-05-8-o3', 'q-05-8', 2, 'لا عقاب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-1', s.id, NULL, NULL, 'mcq', 'في حالة الاستيلاء على الشقة، تكون الحماية عن طريق:', 'medium', 'المحاضرة: يتم الرجوع للنيابة العامة كطريق سهل للحصول على الشقة.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-1-o1', 'q-06-1', 0, 'النيابة العامة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-1-o2', 'q-06-1', 1, 'القاضي المدني', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-1-o3', 'q-06-1', 2, 'القاضي الجنائي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-2', s.id, NULL, NULL, 'mcq', 'في حالة مخالفة العقد، يحكم القاضي المدني:', 'medium', 'المحاضرة: يحكم القاضي المدني بحسب شرط العقد بالتعويض فقط، أي سداد مبلغ مالي يحدده القاضي.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-2-o1', 'q-06-2', 0, 'بالتعويض فقط، أي سداد مبلغ مالي يحدده', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-2-o2', 'q-06-2', 1, 'بالحبس', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-2-o3', 'q-06-2', 2, 'بالإعدام', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-3', s.id, NULL, NULL, 'mcq', 'عقاب التعدي على الحق الشخصي للفرد يقوم به:', 'medium', 'المحاضرة: في التعدي على الجسد يكون العقاب محاسبة الشخص المتعدي، ويقوم به القاضي الجنائي.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-3-o1', 'q-06-3', 0, 'القاضي الجنائي، وعقابه السجن أو الحبس أو الإعدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-3-o2', 'q-06-3', 1, 'القاضي المدني، وعقابه التعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-3-o3', 'q-06-3', 2, 'النيابة العامة فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-4', s.id, NULL, NULL, 'mcq', 'من هو أكبر من 18 سنة وارتكب جريمة ضرب، فعقابه:', 'medium', 'المحاضرة: من أكبر من 18 يحاسب عقابًا كاملًا، فإن قتل فالإعدام، وإن ضرب فالسجن.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-4-o1', 'q-06-4', 0, 'السجن', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-4-o2', 'q-06-4', 1, 'الإعدام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-4-o3', 'q-06-4', 2, 'لا عقاب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-5', s.id, NULL, NULL, 'mcq', 'عدد أنواع الحماية الأساسية في القانون حسب المحاضرة:', 'medium', 'المحاضرة تحدد ثلاثة أنواع أساسية للحماية، بحسب نوع الحق ونوع التعدي.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-5-o1', 'q-06-5', 0, 'ثلاثة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-5-o2', 'q-06-5', 1, 'اثنان', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-5-o3', 'q-06-5', 2, 'أربعة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-6', s.id, NULL, NULL, 'mcq', 'في حالة مخالفة شرط العقد يكون العقد:', 'medium', 'المحاضرة: في حالة مخالفة العقد يكون العقد باطلًا وغير صحيح، ويحكم القاضي المدني بالتعويض.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-6-o1', 'q-06-6', 0, 'باطلًا وغير صحيح', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-6-o2', 'q-06-6', 1, 'صحيحًا مع تعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-6-o3', 'q-06-6', 2, 'صحيحًا إذا رضي الطرفان', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-7', s.id, NULL, NULL, 'mcq', 'من هو من 7 حتى 18 سنة وارتكب جريمة:', 'medium', 'المحاضرة تعامل هذه الفئة معاملة الأحداث، أي الإيداع في مكان تأهيلي.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-7-o1', 'q-06-7', 0, 'يُودع في مكان تأهيلي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-7-o2', 'q-06-7', 1, 'لا عقاب ولا سجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-7-o3', 'q-06-7', 2, 'يحاسب عقابًا كاملًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-06-8', s.id, NULL, NULL, 'mcq', 'أي قاضٍ يحكم بالتعويض عند مخالفة العقد؟', 'medium', 'المحاضرة تنسب التعويض في مخالفة العقد إلى القاضي المدني، والقاضي الجنائي للعقاب على الجسد.', 'محاضرة 6 — أنواع الحماية في القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-8-o1', 'q-06-8', 0, 'القاضي المدني', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-8-o2', 'q-06-8', 1, 'القاضي الجنائي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-06-8-o3', 'q-06-8', 2, 'قاضي الأحوال الشخصية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-1', s.id, NULL, NULL, 'mcq', 'القانون في هذه المحاضرة هو مجموعة قواعد قانونية تنظّم سلوك الفرد في المجتمع:', 'medium', 'التعريف في المحاضرة: قواعد تنظّم سلوك الفرد في المجتمع، يصاحبها توقيع جزاء أو عقاب.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-1-o1', 'q-08-1', 0, 'يصاحبها توقيع جزاء أو عقاب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-1-o2', 'q-08-1', 1, 'دون أي جزاء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-1-o3', 'q-08-1', 2, 'تختص بالأفكار والنوايا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-2', s.id, NULL, NULL, 'mcq', 'بداية الفعل دون إتمام يُحكم عليها:', 'medium', 'المحاضرة: يُحكم عليه بنصف العقوبة، لأن السلوك هنا يعتبر شروعًا في الجريمة.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-2-o1', 'q-08-2', 0, 'بنصف العقوبة، لأن السلوك يُعتبر شروعًا في الجريمة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-2-o2', 'q-08-2', 1, 'بالعقوبة كاملة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-2-o3', 'q-08-2', 2, 'بلا عقوبة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-3', s.id, NULL, NULL, 'mcq', 'الأمان في وظائف القانون وصفته:', 'medium', 'المحاضرة تصف الأمان بأنه شيء معنوي، بينما حماية الأفراد والممتلكات شيء مادي.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-3-o1', 'q-08-3', 0, 'شيء معنوي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-3-o2', 'q-08-3', 1, 'شيء مادي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-3-o3', 'q-08-3', 2, 'ليس من وظائف القانون', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-4', s.id, NULL, NULL, 'mcq', 'أنواع الجزاء التي تذكرها المحاضرة:', 'medium', 'المحاضرة تذكر ثلاثة أنواع: جزاء (جسم)، جزاء (مال)، جزاء (تنظيم العمل).', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-4-o1', 'q-08-4', 0, 'جزاء جسم، وجزاء مال، وجزاء تنظيم العمل', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-4-o2', 'q-08-4', 1, 'جزاء مدني وجزاء جنائي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-4-o3', 'q-08-4', 2, 'الغرامة فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-5', s.id, NULL, NULL, 'mcq', 'النية دون فعل:', 'medium', 'المحاضرة: نية دون فعل لا عقوبة عليها، وبداية الفعل دون إتمام نصف العقوبة، وإتمام الفعل العقوبة كاملة.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-5-o1', 'q-08-5', 0, 'لا عقوبة عليها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-5-o2', 'q-08-5', 1, 'عقوبتها نصف العقوبة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-5-o3', 'q-08-5', 2, 'عقوبتها كاملة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-6', s.id, NULL, NULL, 'mcq', 'من صفات القانون حسب المحاضرة أنه يتغير حسب اختلاف:', 'medium', 'المحاضرة: يتغير بمعنى أنه يتغير حسب اختلاف الزمان والمكان والمجتمع.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-6-o1', 'q-08-6', 0, 'الزمان والمكان والمجتمع', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-6-o2', 'q-08-6', 1, 'الأشخاص فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-6-o3', 'q-08-6', 2, 'المحكمة فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-7', s.id, NULL, NULL, 'mcq', 'من وظائف القانون الخمس:', 'medium', 'الوظائف الخمس: العدالة، الاستقرار، الأمان، عدم الفوضى، حماية الأفراد والممتلكات.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-7-o1', 'q-08-7', 0, 'العدالة والاستقرار وعدم الفوضى', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-7-o2', 'q-08-7', 1, 'جمع الضرائب فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-7-o3', 'q-08-7', 2, 'تنظيم الأسواق فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-08-8', s.id, NULL, NULL, 'mcq', 'حماية الأفراد والممتلكات في وظائف القانون:', 'medium', 'المحاضرة تفرّق بين الأمان المعنوي وحماية الأفراد والممتلكات المادية.', 'محاضرة 8 — تعريف القانون ووظيفته وصفاته', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-8-o1', 'q-08-8', 0, 'شيء مادي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-8-o2', 'q-08-8', 1, 'شيء معنوي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-08-8-o3', 'q-08-8', 2, 'ليست من الوظائف', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-1', s.id, NULL, NULL, 'mcq', 'الفرق الأساسي بين قواعد القانون وقواعد الأخلاق في المحاضرة:', 'medium', 'المحاضرة: قواعد القانون يصاحبها جزاء على المخالف، وقواعد الأخلاق تنظّم المجتمع دون عقاب.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-1-o1', 'q-09-1', 0, 'القانون يصاحبه جزاء، والأخلاق دون عقاب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-1-o2', 'q-09-1', 1, 'الأخلاق تصاحبها عقوبات أشد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-1-o3', 'q-09-1', 2, 'لا فرق بينهما', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-2', s.id, NULL, NULL, 'mcq', 'مصدر القانون حسب المقارنة في المحاضرة:', 'medium', 'المحاضرة تجعل مصدر الأخلاق الدين، ومصدر القانون مجلس النواب (الدولة).', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-2-o1', 'q-09-2', 0, 'مجلس النواب، أي الدولة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-2-o2', 'q-09-2', 1, 'الدين', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-2-o3', 'q-09-2', 2, 'الطبيعة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-3', s.id, NULL, NULL, 'mcq', 'القاعدة القانونية حسب المحاضرة قاعدة:', 'medium', 'المحاضرة: القاعدة القانونية تقويمية أي مهمتها تقويم سلوك الفرد، والقاعدة الطبيعية تقريرية.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-3-o1', 'q-09-3', 0, 'تقويمية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-3-o2', 'q-09-3', 1, 'تقريرية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-3-o3', 'q-09-3', 2, 'طبيعية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-4', s.id, NULL, NULL, 'mcq', 'قابلية التغير في قواعد الطبيعة:', 'medium', 'المحاضرة: قواعد الطبيعة لا تتغير وثابتة من بداية الكون، أما قواعد القانون فمتغيرة حسب المجتمع وتطوراته.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-4-o1', 'q-09-4', 0, 'لا تتغير، وهي ثابتة من بداية الكون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-4-o2', 'q-09-4', 1, 'تتغير حسب المجتمع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-4-o3', 'q-09-4', 2, 'تتغير حسب الزمان فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-5', s.id, NULL, NULL, 'mcq', 'النية في القانون حسب أوجه المقارنة في المحاضرة:', 'medium', 'المحاضرة: النية في الأخلاق هي الأساس، وفي القانون لا أثر لها.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-5-o1', 'q-09-5', 0, 'لا أثر لها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-5-o2', 'q-09-5', 1, 'هي الأساس', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-5-o3', 'q-09-5', 2, 'يترتب عليها نصف العقوبة دائمًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-6', s.id, NULL, NULL, 'mcq', 'قواعد الطبيعة نشأتها:', 'medium', 'المحاضرة: قواعد الطبيعة من صنع الطبيعة أي خلق الله عز وجل، وقواعد القانون من صنع الإنسان.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-6-o1', 'q-09-6', 0, 'الله عز وجل', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-6-o2', 'q-09-6', 1, 'الإنسان', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-6-o3', 'q-09-6', 2, 'الدولة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-7', s.id, NULL, NULL, 'mcq', '«القاعدة القانونية هي قاعدة تقريرية»:', 'medium', 'المحاضرة تحدد أن القاعدة القانونية تقويمية، وأن كونها تقريرية خطأ.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-7-o1', 'q-09-7', 0, 'خطأ', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-7-o2', 'q-09-7', 1, 'صح', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-7-o3', 'q-09-7', 2, 'صح في الحقوق المالية فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-09-8', s.id, NULL, NULL, 'mcq', 'من أوجه المقارنة بين القانون والأخلاق في المحاضرة:', 'medium', 'أوجه المقارنة الأربعة: المصدر، النية، إمكانية التغير، الجزاء.', 'محاضرة 9 — الفرق بين القانون والأخلاق وقواعد الطبيعة', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-8-o1', 'q-09-8', 0, 'المصدر والنية وإمكانية التغير والجزاء', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-8-o2', 'q-09-8', 1, 'اللغة والبلد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-09-8-o3', 'q-09-8', 2, 'عدد المواد فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-1', s.id, NULL, NULL, 'mcq', 'القاعدة القانونية تهتم بالنوايا:', 'medium', 'المحاضرة: القاعدة القانونية لا تهتم بالنوايا وحدها، لكنها تهتم بها إذا تم التعبير عنها في صورة سلوك.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-1-o1', 'q-10-1', 0, 'إذا تم التعبير عنها في صورة سلوك', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-1-o2', 'q-10-1', 1, 'دون أي قيد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-1-o3', 'q-10-1', 2, 'لا تهتم بها مطلقًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-2', s.id, NULL, NULL, 'mcq', 'العلاقة بين القانون والمجتمع حسب المحاضرة:', 'medium', 'المحاضرة: هناك ارتباط بين القانون والمجتمع، فلا مجتمع بلا قانون ولا قانون بلا مجتمع.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-2-o1', 'q-10-2', 0, 'فلا مجتمع بلا قانون ولا قانون بلا مجتمع', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-2-o2', 'q-10-2', 1, 'المجتمع سابق والقانون لاحق دائمًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-2-o3', 'q-10-2', 2, 'لا علاقة بينهما', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-3', s.id, NULL, NULL, 'mcq', 'صفة «مجردة» تتحقق في مرحلة:', 'medium', 'المحاضرة: المجردة تقوم على اعتبارات موضوعية وتكون في مرحلة الإنشاء، والعامة تكون في مرحلة التطبيق.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-3-o1', 'q-10-3', 0, 'إنشاء القانون ووضعه من مجلس النواب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-3-o2', 'q-10-3', 1, 'تطبيق القانون وتقديم المتهم للمحاكمة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-3-o3', 'q-10-3', 2, 'تنفيذ الحكم', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-4', s.id, NULL, NULL, 'mcq', 'أنواع الجزاء في المحاضرة:', 'medium', 'المحاضرة تذكر ثلاثة أنواع: جنائي (جسم)، مدني (مال)، إداري (تنظيم العمل).', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-4-o1', 'q-10-4', 0, 'جنائي (جسم) ومدني (مال) وإداري (تنظيم العمل)', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-4-o2', 'q-10-4', 1, 'جنائي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-4-o3', 'q-10-4', 2, 'مدني وإداري دون جنائي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-5', s.id, NULL, NULL, 'mcq', '«القاعدة القانونية لا تهتم بالنوايا وحدها»:', 'medium', 'المحاضرة تعتبر العبارة صحيحة، وتضيف أن الاهتمام بالنوايا يكون إذا تم التعبير عنها في صورة سلوك.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-5-o1', 'q-10-5', 0, 'صح، لأنها تهتم بالنوايا إذا ظهرت في صورة سلوك', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-5-o2', 'q-10-5', 1, 'خطأ، لأنها لا تهتم بالنوايا أبدًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-5-o3', 'q-10-5', 2, 'خطأ، لأنها تهتم بالنوايا دائمًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-6', s.id, NULL, NULL, 'mcq', 'القاعدة القانونية قاعدة تقويمية، أي أن وظيفتها:', 'medium', 'المحاضرة: هي قاعدة تقويمية، ووظيفتها تقويم أو إصلاح سلوك الأفراد.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-6-o1', 'q-10-6', 0, 'تقويم سلوك الأفراد أو إصلاحه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-6-o2', 'q-10-6', 1, 'تقرير ما خلقه الله', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-6-o3', 'q-10-6', 2, 'تنظيم العمل الإداري فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-7', s.id, NULL, NULL, 'mcq', 'القاعدة الملزمة تعني:', 'medium', 'المحاضرة: يقصد بالقاعدة الملزمة أنها إجبارية، وأن يتم تطبيق الجزاء على من يخالفها.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-7-o1', 'q-10-7', 0, 'أنها قاعدة إجبارية ويتم تطبيق الجزاء على من يخالفها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-7-o2', 'q-10-7', 1, 'أنها قاعدة اختيارية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-7-o3', 'q-10-7', 2, 'أنها قاعدة أخلاقية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-10-8', s.id, NULL, NULL, 'mcq', 'صفة «عامة» في القاعدة القانونية تتحقق في مرحلة:', 'medium', 'المحاضرة: العامة تطبق على الجميع دون استثناء وتكون في مرحلة تطبيق القانون.', 'محاضرة 10 — خصائص القاعدة القانونية', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-8-o1', 'q-10-8', 0, 'تطبيق القانون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-8-o2', 'q-10-8', 1, 'إنشاء القانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-10-8-o3', 'q-10-8', 2, 'وضع الجزاء', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-1', s.id, NULL, NULL, 'mcq', 'الدستور حسب المحاضرة:', 'medium', 'المحاضرة: الدستور هو القانون الأعلى، ومهمته تنظيم القوانين، ومصدره الشعب.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-1-o1', 'q-11-1', 0, 'القانون الأعلى ومهمته تنظيم القوانين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-1-o2', 'q-11-1', 1, 'قانون مهمته شرح القانون وتكملته', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-1-o3', 'q-11-1', 2, 'قانون يصدره رئيس الدولة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-2', s.id, NULL, NULL, 'mcq', 'القانون العادي ديمقراطية غير مباشرة، ومعناها:', 'medium', 'المحاضرة: الديمقراطية غير المباشرة تعني اختيار الشعب لمجلس النواب ليضع القانون نيابة عنه.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-2-o1', 'q-11-2', 0, 'يقوم الشعب باختيار مجلس النواب ليقوم بوضع القانون نيابة عنه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-2-o2', 'q-11-2', 1, 'يقوم الشعب بوضع القانون بنفسه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-2-o3', 'q-11-2', 2, 'يضعه رئيس الدولة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-3', s.id, NULL, NULL, 'mcq', 'إذا نُشر القانون بعد 14 يومًا من تاريخ الإصدار:', 'medium', 'المحاضرة: النشر يجب أن يكون في الجريدة الرسمية خلال أسبوعين من تاريخ الإصدار، وإلا اعتُبر القانون باطلًا.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-3-o1', 'q-11-3', 0, 'يُعتبر باطلًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-3-o2', 'q-11-3', 1, 'يُعتبر نافذًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-3-o3', 'q-11-3', 2, 'يُعاد إلى مجلس النواب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-4', s.id, NULL, NULL, 'mcq', 'إذا اعترض رئيس الدولة على قانون يصدره مجلس النواب، فيتعين توافر موافقة:', 'medium', 'المحاضرة: يُرجع القانون لمجلس النواب لإعادة مناقشته، ويتعين توافر موافقة ثلثي أعضاء مجلس النواب.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-4-o1', 'q-11-4', 0, 'ثلثي أعضاء مجلس النواب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-4-o2', 'q-11-4', 1, 'نصف الأعضاء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-4-o3', 'q-11-4', 2, 'رئيس الدولة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-5', s.id, NULL, NULL, 'mcq', 'القانون المكتوب حسب المحاضرة:', 'medium', 'المحاضرة تعرّفه بأنه قواعد مكتوبة تصدر من سلطة مختصة، وأنواعه ثلاثة.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-5-o1', 'q-11-5', 0, 'قواعد مكتوبة تصدر من سلطة مختصة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-5-o2', 'q-11-5', 1, 'قواعد عرفية غير مكتوبة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-5-o3', 'q-11-5', 2, 'قواعد أخلاقية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-6', s.id, NULL, NULL, 'mcq', 'مهمة القانون المساعد:', 'medium', 'المحاضرة: القانون المساعد مهمته شرح القانون وتكملته، ومصدره رئيس الدولة أو الوزراء.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-6-o1', 'q-11-6', 0, 'شرح القانون وتكملته', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-6-o2', 'q-11-6', 1, 'تنظيم القوانين', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-6-o3', 'q-11-6', 2, 'تنظيم حياة الإنسان', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-7', s.id, NULL, NULL, 'mcq', 'متى يطبق القانون؟', 'medium', 'المحاضرة: يطبق القانون في اليوم التالي لنشره في الجريدة الرسمية.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-7-o1', 'q-11-7', 0, 'في اليوم التالي لنشره في الجريدة الرسمية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-7-o2', 'q-11-7', 1, 'من تاريخ التوقيع عليه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-7-o3', 'q-11-7', 2, 'بعد شهر من نشره', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-11-8', s.id, NULL, NULL, 'mcq', 'شرط نفاذ الدستور:', 'medium', 'المحاضرة: شروط نفاذ الدستور (القانون الأساسي أو الأعلى) هي موافقة الشعب عليه.', 'محاضرة 11 — القانون المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-8-o1', 'q-11-8', 0, 'موافقة الشعب عليه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-8-o2', 'q-11-8', 1, 'توقيع رئيس الدولة فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-11-8-o3', 'q-11-8', 2, 'نشره في الجريدة الرسمية فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-1', s.id, NULL, NULL, 'mcq', 'تصدر موافقة مجلس النواب على مقترح القانون بـ:', 'medium', 'المحاضرة: تصدر الموافقة بالأغلبية المطلقة للحاضرين من الأعضاء، أي أكثر من النصف (51%).', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-1-o1', 'q-12-1', 0, 'الأغلبية المطلقة للحاضرين، أي أكثر من النصف (51%)', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-1-o2', 'q-12-1', 1, 'ثلثي الأعضاء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-1-o3', 'q-12-1', 2, 'إجماع الأعضاء', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-2', s.id, NULL, NULL, 'mcq', 'من يحق له اقتراح القوانين حسب المحاضرة؟', 'medium', 'المحاضرة: يجوز لكل من رئيس الجمهورية والحكومة وكل عضو في مجلس النواب حق اقتراح القوانين.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-2-o1', 'q-12-2', 0, 'رئيس الجمهورية والحكومة وكل عضو في مجلس النواب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-2-o2', 'q-12-2', 1, 'رئيس الجمهورية فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-2-o3', 'q-12-2', 2, 'الوزراء فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-3', s.id, NULL, NULL, 'mcq', 'الخطوة الرابعة في وضع القانون العادي:', 'medium', 'المحاضرة: الخطوة الرابعة أن يُعرض القانون على رئيس الدولة للموافقة عليه وإصداره.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-3-o1', 'q-12-3', 0, 'عرض القانون على رئيس الدولة للموافقة عليه وإصداره', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-3-o2', 'q-12-3', 1, 'نشره في الجريدة الرسمية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-3-o3', 'q-12-3', 2, 'التصويت في مجلس النواب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-4', s.id, NULL, NULL, 'mcq', 'إذا اعترض رئيس الدولة وأُعيد القانون لمجلس النواب، فيتعين توافر موافقة:', 'medium', 'المحاضرة: يتعين توافر موافقة ثلثي أعضاء مجلس النواب (2/3).', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-4-o1', 'q-12-4', 0, 'ثلثي أعضاء مجلس النواب (2/3)', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-4-o2', 'q-12-4', 1, 'الأغلبية المطلقة للحاضرين', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-4-o3', 'q-12-4', 2, 'نصف الأعضاء', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-5', s.id, NULL, NULL, 'mcq', 'عند تساوي آراء المجلس في الاقتراح:', 'medium', 'المحاضرة: عند تساوي آراء المجلس يعتبر الاقتراح مرفوضًا.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-5-o1', 'q-12-5', 0, 'يُعتبر الاقتراح مرفوضًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-5-o2', 'q-12-5', 1, 'يُعتبر الاقتراح موافقًا عليه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-5-o3', 'q-12-5', 2, 'يُعاد التصويت', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-6', s.id, NULL, NULL, 'mcq', 'القانون المؤقت الذي يضعه رئيس الدولة يكون:', 'medium', 'المحاضرة: وضع قانون مؤقت استثنائي في حالة الضرورة وغياب مجلس النواب.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-6-o1', 'q-12-6', 0, 'في حالة الضرورة وغياب مجلس النواب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-6-o2', 'q-12-6', 1, 'في أي وقت', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-6-o3', 'q-12-6', 2, 'بعد موافقة ثلثي المجلس', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-7', s.id, NULL, NULL, 'mcq', 'من أدوار رئيس الدولة في التشريع حسب المحاضرة:', 'medium', 'الأدوار الأربعة: وضع القانون المساعد، وضع قانون مؤقت، تنفيذ القانون، الموافقة على القانون.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-7-o1', 'q-12-7', 0, 'وضع القانون المساعد وتنفيذ القانون والموافقة عليه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-7-o2', 'q-12-7', 1, 'إلغاء القوانين العادية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-7-o3', 'q-12-7', 2, 'تعيين أعضاء مجلس النواب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-12-8', s.id, NULL, NULL, 'mcq', 'لمجلس النواب في الاقتراح حق:', 'medium', 'المحاضرة: لمجلس النواب حق التعديل والتجزئة في الاقتراح.', 'محاضرة 12 — دور رئيس الدولة وخطوات وضع القانون', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-8-o1', 'q-12-8', 0, 'التعديل والتجزئة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-8-o2', 'q-12-8', 1, 'الرفض فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-12-8-o3', 'q-12-8', 2, 'لا شيء غير الموافقة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-1', s.id, NULL, NULL, 'mcq', 'من شروط اعتبار العرف قانونًا:', 'medium', 'شروط المحاضرة الأربعة: يتبعه عدد كبير من الناس، قديم، مستمر وثابت، لا يخالف النظام العام للدولة.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-1-o1', 'q-13-1', 0, 'أن يتبعه عدد كبير من الناس وأن يكون قديمًا ومستمرًا وثابتًا ولا يخالف النظام العام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-1-o2', 'q-13-1', 1, 'أن يصدر من السلطة المختصة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-1-o3', 'q-13-1', 2, 'أن يكون مكتوبًا في الجريدة الرسمية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-2', s.id, NULL, NULL, 'mcq', 'الركن المعنوي في العرف إثباته:', 'medium', 'المحاضرة: الركن المادي سهل الإثبات، والركن المعنوي صعب الإثبات.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-2-o1', 'q-13-2', 0, 'صعب', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-2-o2', 'q-13-2', 1, 'سهل', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-2-o3', 'q-13-2', 2, 'لا يحتاج إثباتًا', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-3', s.id, NULL, NULL, 'mcq', 'نشأة العرف حسب المقارنة:', 'medium', 'المحاضرة: القانون المكتوب يصدر من السلطة المختصة، والعرف ينشأ تلقائيًا بحسب الحاجة إليه.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-3-o1', 'q-13-3', 0, 'ينشأ تلقائيًا بحسب الحاجة إليه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-3-o2', 'q-13-3', 1, 'يصدر من السلطة المختصة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-3-o3', 'q-13-3', 2, 'يصدر من مجلس النواب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-4', s.id, NULL, NULL, 'mcq', 'العرف الذي يحكم علاقة الدولة والأفراد:', 'medium', 'المحاضرة: العرف العام يحكم علاقة الدولة والأفراد وهو من صنع سلطات الدولة، والعرف الخاص يحكم علاقات الأفراد.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-4-o1', 'q-13-4', 0, 'العرف العام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-4-o2', 'q-13-4', 1, 'العرف الخاص', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-4-o3', 'q-13-4', 2, 'العرف المهني', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-5', s.id, NULL, NULL, 'mcq', 'عدد أركان العرف:', 'medium', 'المحاضرة تنص على أن للعرف ركنين فقط: مادي ومعنوي، وأن القول بثلاثة أركان خطأ.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-5-o1', 'q-13-5', 0, 'ركنان: مادي ومعنوي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-5-o2', 'q-13-5', 1, 'ثلاثة أركان', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-5-o3', 'q-13-5', 2, 'أربعة أركان', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-6', s.id, NULL, NULL, 'mcq', 'مخالفة العرف:', 'medium', 'المحاضرة: العرف لا يترتب على مخالفته توقيع الجزاء، لأن العرف قائم على اعتقاد الأفراد أن هناك جزاء في حين أنه ليس هناك جزاء.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-6-o1', 'q-13-6', 0, 'لا يترتب عليها توقيع الجزاء، لأن الجزاء في العرف اعتقاد لا واقع', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-6-o2', 'q-13-6', 1, 'تستوجب تطبيق الجزاء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-6-o3', 'q-13-6', 2, 'ليست مخالفة لقاعدة قانونية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-7', s.id, NULL, NULL, 'mcq', 'موقع العرف بالنسبة للقاضي:', 'medium', 'المحاضرة: العرف هو المصدر الثاني للقاضي، وهو أسبق في الظهور من القانون.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-7-o1', 'q-13-7', 0, 'المصدر الثاني للقاضي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-7-o2', 'q-13-7', 1, 'المصدر الأول للقاضي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-7-o3', 'q-13-7', 2, 'ليس مصدرًا للقاضي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'q-13-8', s.id, NULL, NULL, 'mcq', 'العرف بالنسبة للقانون في الظهور:', 'medium', 'المحاضرة: العرف أسبق في الظهور من القانون.', 'محاضرة 13 — العرف: القانون غير المكتوب', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-8-o1', 'q-13-8', 0, 'أسبق في الظهور من القانون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-8-o2', 'q-13-8', 1, 'لاحق للقانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('q-13-8-o3', 'q-13-8', 2, 'ظهر مع القانون في وقت واحد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-01', s.id, NULL, NULL, 'mcq', 'ممارسة أي حق تشترط توافر شرط السن، والسن يختلف بحسب:', 'medium', 'شرط السن يختلف بحسب نوع الحق، سواء حق شخصي أو حق مالي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-01-o1', 'law-m-01', 0, 'نوع الحق: شخصي أو مالي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-01-o2', 'law-m-01', 1, 'نوع الجريمة المرتكبة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-01-o3', 'law-m-01', 2, 'عدد أفراد الأسرة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-01-o4', 'law-m-01', 3, 'مكان إقامة الشخص', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-02', s.id, NULL, NULL, 'mcq', 'حق العمل يكون للشخص الذي يبلغ:', 'medium', 'حق العمل عند 15 سنة، أما الزواج فعند 18 سنة، والحق المالي يشترط 21 سنة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-02-o1', 'law-m-02', 0, '15 سنة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-02-o2', 'law-m-02', 1, '18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-02-o3', 'law-m-02', 2, '21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-02-o4', 'law-m-02', 3, '7 سنوات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-03', s.id, NULL, NULL, 'mcq', 'حق الزواج يكون للشخص الذي يبلغ:', 'medium', 'حق الزواج عند 18 سنة، وحق العمل عند 15 سنة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-03-o1', 'law-m-03', 0, '18 سنة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-03-o2', 'law-m-03', 1, '15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-03-o3', 'law-m-03', 2, '21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-03-o4', 'law-m-03', 3, '7 سنوات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-04', s.id, NULL, NULL, 'mcq', 'يشترط في الحق ألا يخالف:', 'medium', 'من شروط الحق ألا يخالف القانون.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-04-o1', 'law-m-04', 0, 'القانون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-04-o2', 'law-m-04', 1, 'العرف فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-04-o3', 'law-m-04', 2, 'رأي الأغلبية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-04-o4', 'law-m-04', 3, 'اتفاق الأطراف', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-05', s.id, NULL, NULL, 'mcq', 'أي مما يلي مثال على حق لا يجوز ممارسته لأنه يخالف القانون؟', 'medium', 'الزواج من 5 فتيات والتجارة في المخدرات وتجارة الأعضاء أمثلة على ممارسة حق يخالف القانون.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-05-o1', 'law-m-05', 0, 'الزواج من 5 فتيات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-05-o2', 'law-m-05', 1, 'الزواج عند 18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-05-o3', 'law-m-05', 2, 'حق العمل عند 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-05-o4', 'law-m-05', 3, 'حق المالك في بيع شقته', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-06', s.id, NULL, NULL, 'mcq', 'لا يجوز ممارسة الحق بحرية تامة إذا كان يؤدي إلى:', 'medium', 'ممارسة الحق ليست حرية كاملة؛ تُمنع إذا أدت إلى الإضرار بالآخرين أو الغير.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-06-o1', 'law-m-06', 0, 'الإضرار بالآخرين أو الغير', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-06-o2', 'law-m-06', 1, 'زيادة مال صاحب الحق', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-06-o3', 'law-m-06', 2, 'إبرام عقد بيع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-06-o4', 'law-m-06', 3, 'تسجيل شركة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-07', s.id, NULL, NULL, 'mcq', 'أي العبارات التالية صحيحة عن حرية الحقوق؟', 'medium', 'ليس هناك حرية كاملة للحقوق؛ ممارسة الحق مقيدة بشروط منها عدم الإضرار بالغير.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-07-o1', 'law-m-07', 0, 'ليس هناك حرية كاملة للحقوق', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-07-o2', 'law-m-07', 1, 'حرية الحقوق كاملة وغير مقيدة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-07-o3', 'law-m-07', 2, 'حرية الحقوق مقيدة بالسن فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-07-o4', 'law-m-07', 3, 'حرية الحقوق مقيدة بالعقد فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-08', s.id, NULL, NULL, 'mcq', 'لا يجوز الزواج من الزوجة الثانية إلا بعد:', 'medium', 'الزواج حق، لكن الزواج من الثانية لا يجوز إلا بعد إعلان الزوجة الأولى.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-08-o1', 'law-m-08', 0, 'إعلان الزوجة الأولى', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-08-o2', 'law-m-08', 1, 'موافقة الزوجة الثانية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-08-o3', 'law-m-08', 2, 'بلوغ 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-08-o4', 'law-m-08', 3, 'تسجيل الشركة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-09', s.id, NULL, NULL, 'mcq', 'المرض العقلي يجعل الإنسان في حكم طفل أقل من:', 'medium', 'المرض العقلي يمنع ممارسة الحقوق المالية، ويعامل صاحبه كطفل أقل من 7 سنوات.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-09-o1', 'law-m-09', 0, '7 سنوات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-09-o2', 'law-m-09', 1, '15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-09-o3', 'law-m-09', 2, '18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-09-o4', 'law-m-09', 3, '21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-10', s.id, NULL, NULL, 'mcq', 'لا يجوز للمجنون ممارسة أي حق كالبيع أو الشراء أو الزواج أو الشركة إلا بعد:', 'medium', 'المجنون لا يمارس الحقوق إلا بعد زوال سبب المرض.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-10-o1', 'law-m-10', 0, 'زوال السبب والمرض', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-10-o2', 'law-m-10', 1, 'بلوغ 18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-10-o3', 'law-m-10', 2, 'موافقة الولي مع بقاء المرض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-10-o4', 'law-m-10', 3, 'تسجيل الحكم في المحكمة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-11', s.id, NULL, NULL, 'mcq', 'الشخص المفقود إذا ظل مفقودًا أكثر من سنة ولم يُرجع عنه، تحكم المحكمة بـ:', 'medium', 'المفقود يُبحث عنه سنة، ثم تحكم المحكمة بوفاته.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-11-o1', 'law-m-11', 0, 'وفاته', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-11-o2', 'law-m-11', 1, 'كونه حيًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-11-o3', 'law-m-11', 2, 'بطلان زواجه فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-11-o4', 'law-m-11', 3, 'الحجز على أمواله', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-12', s.id, NULL, NULL, 'mcq', 'في حالة عودة المفقود، تحكم المحكمة بـ:', 'medium', 'إذا عاد المفقود تحكم المحكمة بكونه حيًا.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-12-o1', 'law-m-12', 0, 'كونه حيًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-12-o2', 'law-m-12', 1, 'بطلان زواجه الأول', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-12-o3', 'law-m-12', 2, 'المصادرة على أمواله', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-12-o4', 'law-m-12', 3, 'إعادة البحث عنه سنة أخرى', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-13', s.id, NULL, NULL, 'mcq', 'في حالة عودة المفقود، تعود إليه أمواله من:', 'medium', 'إذا عاد المفقود تعود إليه أمواله من الورثة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-13-o1', 'law-m-13', 0, 'الورثة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-13-o2', 'law-m-13', 1, 'الشركة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-13-o3', 'law-m-13', 2, 'النيابة العامة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-13-o4', 'law-m-13', 3, 'المحكمة المدنية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-14', s.id, NULL, NULL, 'mcq', 'في حالة عودة المفقود، تعود إليه زوجته:', 'medium', 'زوجة المفقود تعود إليه بنفس عقد الزواج إذا لم تتزوج غيره.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-14-o1', 'law-m-14', 0, 'بنفس عقد الزواج', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-14-o2', 'law-m-14', 1, 'بعقد زواج جديد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-14-o3', 'law-m-14', 2, 'بعد انقضاء سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-14-o4', 'law-m-14', 3, 'بعد حكم من القاضي الجنائي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-15', s.id, NULL, NULL, 'mcq', 'إذا عاد المفقود وكانت زوجته تزوجت غيره، فما حكم المحكمة في الزواج الثاني؟', 'medium', 'إذا تزوجت الزوجة غيره ثم عاد المفقود، تحكم المحكمة ببطلان الزواج الثاني.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-15-o1', 'law-m-15', 0, 'بطلانه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-15-o2', 'law-m-15', 1, 'صحته مع التعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-15-o3', 'law-m-15', 2, 'وقف الزواج سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-15-o4', 'law-m-15', 3, 'لا حكم فيه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-16', s.id, NULL, NULL, 'mcq', 'الحق هو ميزة يعطيها القانون لشخص، وتمكّنه من:', 'medium', 'الحق ميزة يمنحها القانون لشخص تمكّنه من السيطرة على شيء معين.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-16-o1', 'law-m-16', 0, 'السيطرة على شيء معين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-16-o2', 'law-m-16', 1, 'إلغاء القانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-16-o3', 'law-m-16', 2, 'إصدار الأحكام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-16-o4', 'law-m-16', 3, 'تعيين القضاة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-17', s.id, NULL, NULL, 'mcq', 'يمنح القانون للطفل الحق في:', 'medium', 'من حقوق الطفل: الاسم والجنسية والنسب والميراث.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-17-o1', 'law-m-17', 0, 'الاسم والجنسية والنسب والميراث', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-17-o2', 'law-m-17', 1, 'البيع والشراء والشركة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-17-o3', 'law-m-17', 2, 'التوقيع على العقود', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-17-o4', 'law-m-17', 3, 'إدارة الشركات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-18', s.id, NULL, NULL, 'mcq', 'يمنح القانون للمالك حق:', 'medium', 'المالك له حق بيع الشقة وتأجيرها والتنازل عنها.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-18-o1', 'law-m-18', 0, 'بيع الشقة وتأجيرها والتنازل عنها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-18-o2', 'law-m-18', 1, 'إلغاء عقد البيع بعد 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-18-o3', 'law-m-18', 2, 'منع الورثة من الميراث', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-18-o4', 'law-m-18', 3, 'تغيير القانون', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-19', s.id, NULL, NULL, 'mcq', 'أي العبارات التالية صحيحة عن مصدر الحق؟', 'medium', 'الحق ليس ميزة يمنحها كبار الدولة؛ القانون هو الذي يمنح الحق للأفراد.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-19-o1', 'law-m-19', 0, 'الحق ميزة يمنحها القانون للأفراد', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-19-o2', 'law-m-19', 1, 'الحق ميزة يمنحها كبار الدولة لأفرادها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-19-o3', 'law-m-19', 2, 'الحق ميزة يأخذها الفرد بنفسه دون قانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-19-o4', 'law-m-19', 3, 'الحق ميزة يمنحها العرف وحده دون قانون', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-20', s.id, NULL, NULL, 'mcq', 'الحق ميزة يمنحها:', 'medium', 'الحق ميزة يمنحها القانون للأفراد، وليس ميزة يمنحها كبار الدولة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-20-o1', 'law-m-20', 0, 'القانون للأفراد', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-20-o2', 'law-m-20', 1, 'الأفراد لأنفسهم', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-20-o3', 'law-m-20', 2, 'كبار الدولة للأفراد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-20-o4', 'law-m-20', 3, 'العرف دون قانون', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-21', s.id, NULL, NULL, 'mcq', 'أي العبارات التالية صحيحة عن علاقة القانون بالحق؟', 'medium', 'القانون يرتبط بالحق، ولا حق بلا قانون.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-21-o1', 'law-m-21', 0, 'لا حق بلا قانون، والقانون يرتبط بالحق', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-21-o2', 'law-m-21', 1, 'يوجد حق بلا قانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-21-o3', 'law-m-21', 2, 'الحق أسبق من القانون دائمًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-21-o4', 'law-m-21', 3, 'لا علاقة بين القانون والحق', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-22', s.id, NULL, NULL, 'mcq', 'السبب في وجود الحق أو نشأته هو:', 'medium', 'القانون هو السبب في وجود الحق أو نشأته.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-22-o1', 'law-m-22', 0, 'القانون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-22-o2', 'law-m-22', 1, 'العرف وحده', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-22-o3', 'law-m-22', 2, 'اتفاق الأفراد وحدهم', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-22-o4', 'law-m-22', 3, 'الحكم القضائي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-23', s.id, NULL, NULL, 'mcq', 'الذي يحمي الحق من التعدي عليه هو:', 'medium', 'القانون يحمي الحق من التعدي عليه.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-23-o1', 'law-m-23', 0, 'القانون', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-23-o2', 'law-m-23', 1, 'صاحب الحق وحده', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-23-o3', 'law-m-23', 2, 'العرف', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-23-o4', 'law-m-23', 3, 'المحكمة وحدها', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-24', s.id, NULL, NULL, 'mcq', 'ما دور القانون في الحق؟', 'medium', 'القانون يعطي الحق ويحميه وينظمه ويرتبه.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-24-o1', 'law-m-24', 0, 'ينشئه ويحميه وينظمه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-24-o2', 'law-m-24', 1, 'ينشئه فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-24-o3', 'law-m-24', 2, 'يحميه فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-24-o4', 'law-m-24', 3, 'ينظمه فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-25', s.id, NULL, NULL, 'mcq', 'تنقسم الحقوق إلى:', 'medium', 'الحقوق تنقسم إلى حق شخصي وحق مالي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-25-o1', 'law-m-25', 0, 'حق شخصي وحق مالي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-25-o2', 'law-m-25', 1, 'حق مدني وحق جنائي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-25-o3', 'law-m-25', 2, 'حق عام وحق خاص', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-25-o4', 'law-m-25', 3, 'حق مالي وحق تجاري', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-26', s.id, NULL, NULL, 'mcq', 'الحق الشخصي هو:', 'medium', 'الحق الشخصي لصيق بالشخص نفسه ويرتبط به.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-26-o1', 'law-m-26', 0, 'حق لصيق بالشخص نفسه ويرتبط به', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-26-o2', 'law-m-26', 1, 'حق مرتبط بمال الشخص', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-26-o3', 'law-m-26', 2, 'حق مرتبط بالشركة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-26-o4', 'law-m-26', 3, 'حق يجوز التنازل عنه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-27', s.id, NULL, NULL, 'mcq', 'أي مما يلي من الحقوق الشخصية؟', 'medium', 'من الحقوق الشخصية: الاسم والجنسية والنسب والميراث والحقوق السياسية.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-27-o1', 'law-m-27', 0, 'الاسم والجنسية والنسب والميراث والحقوق السياسية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-27-o2', 'law-m-27', 1, 'البيع والشراء والشركة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-27-o3', 'law-m-27', 2, 'الإيجار والتعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-27-o4', 'law-m-27', 3, 'التسجيل التجاري', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-28', s.id, NULL, NULL, 'mcq', 'ينشأ الحق الشخصي وينتهي بـ:', 'medium', 'الحق الشخصي ينشأ بميلاد الإنسان وينتهي بوفاته.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-28-o1', 'law-m-28', 0, 'ميلاد الإنسان ووفاته', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-28-o2', 'law-m-28', 1, 'بلوغ 21 سنة والتنازل عنه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-28-o3', 'law-m-28', 2, 'تسجيل الشركة وإفلاسها', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-28-o4', 'law-m-28', 3, 'التعاقد والتنازل', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-29', s.id, NULL, NULL, 'mcq', 'الحق الشخصي يكون لأي شخص:', 'medium', 'الحق الشخصي يكون لأي شخص بمجرد ميلاده.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-29-o1', 'law-m-29', 0, 'بمجرد ميلاده', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-29-o2', 'law-m-29', 1, 'عند بلوغ 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-29-o3', 'law-m-29', 2, 'عند بلوغ 18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-29-o4', 'law-m-29', 3, 'عند بلوغ 21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-30', s.id, NULL, NULL, 'mcq', 'الحق الشخصي:', 'medium', 'الحق الشخصي لا ينتهي بتركه أو عدم استخدامه، وإنما بالوفاة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-30-o1', 'law-m-30', 0, 'لا ينتهي إذا تركه الشخص أو لم يستخدمه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-30-o2', 'law-m-30', 1, 'ينتهي إذا لم يستخدمه سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-30-o3', 'law-m-30', 2, 'ينتهي إذا تركه 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-30-o4', 'law-m-30', 3, 'ينتهي بالتنازل عنه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-31', s.id, NULL, NULL, 'mcq', 'الحق الشخصي يحصل عليه الشخص:', 'medium', 'الحق الشخصي مجاني ويحصل عليه الشخص لمجرد كونه إنسانًا.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-31-o1', 'law-m-31', 0, 'مجانًا لمجرد كونه إنسانًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-31-o2', 'law-m-31', 1, 'مقابل مال', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-31-o3', 'law-m-31', 2, 'بعقد مكتوب', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-31-o4', 'law-m-31', 3, 'بعد تسجيله في سجلات الدولة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-32', s.id, NULL, NULL, 'mcq', 'ينتهي الحق الشخصي بـ:', 'medium', 'ينتهي الحق الشخصي بالوفاة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-32-o1', 'law-m-32', 0, 'الوفاة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-32-o2', 'law-m-32', 1, 'التنازل عنه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-32-o3', 'law-m-32', 2, 'تركه 15 سنة دون استخدام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-32-o4', 'law-m-32', 3, 'بلوغ 21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-33', s.id, NULL, NULL, 'mcq', 'حق الاسم:', 'medium', 'لا يجوز التنازل عن الحق الشخصي كحق الاسم، ومن يتنازل عنه يتعرض للعقاب.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-33-o1', 'law-m-33', 0, 'لا يجوز التنازل عنه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-33-o2', 'law-m-33', 1, 'يجوز التنازل عنه بعد 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-33-o3', 'law-m-33', 2, 'يجوز التنازل عنه بعقد مكتوب', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-33-o4', 'law-m-33', 3, 'يجوز التنازل عنه مقابل مال', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-35', s.id, NULL, NULL, 'mcq', 'حقوق الأسرة والحقوق السياسية:', 'medium', 'حقوق الأسرة والحقوق السياسية حقوق شخصية، فلا يجوز التنازل عنها.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-35-o1', 'law-m-35', 0, 'لا يجوز التنازل عنها لأنها حقوق شخصية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-35-o2', 'law-m-35', 1, 'يجوز التنازل عنها لأنها حقوق مالية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-35-o3', 'law-m-35', 2, 'يجوز التنازل عنها بعد 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-35-o4', 'law-m-35', 3, 'يجوز التنازل عنها بعقد مكتوب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-36', s.id, NULL, NULL, 'mcq', 'الحق المالي هو:', 'medium', 'الحق المالي مرتبط بمال الشخص أو بعقد أو ورقة توقع بين الأشخاص.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-36-o1', 'law-m-36', 0, 'حق لصيق بمال الشخص أو يقوم على عقد أو ورقة توقع بين الأشخاص', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-36-o2', 'law-m-36', 1, 'حق لصيق بالشخص نفسه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-36-o3', 'law-m-36', 2, 'حق لا يجوز التنازل عنه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-36-o4', 'law-m-36', 3, 'حق ينشأ بميلاد الإنسان', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-37', s.id, NULL, NULL, 'mcq', 'انتقال حق الشقة من البائع إلى المشتري مثال على:', 'medium', 'الحق المالي ينتقل من شخص إلى آخر، كحق الشقة من البائع إلى المشتري.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-37-o1', 'law-m-37', 0, 'الحق المالي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-37-o2', 'law-m-37', 1, 'الحق الشخصي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-37-o3', 'law-m-37', 2, 'حق الأسرة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-37-o4', 'law-m-37', 3, 'الحقوق السياسية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-38', s.id, NULL, NULL, 'mcq', 'أي مما يلي من الحقوق المالية؟', 'medium', 'البيع والشراء والشركة من الحقوق المالية.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-38-o1', 'law-m-38', 0, 'البيع والشراء والشركة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-38-o2', 'law-m-38', 1, 'الاسم والنسب', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-38-o3', 'law-m-38', 2, 'الجنسية والحقوق السياسية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-38-o4', 'law-m-38', 3, 'حق الأسرة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-39', s.id, NULL, NULL, 'mcq', 'ينتهي الحق المالي إذا:', 'medium', 'ينتهي الحق المالي إذا زال المال من الشخص أو تنازل عنه.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-39-o1', 'law-m-39', 0, 'زال المال من الشخص أو تنازل عنه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-39-o2', 'law-m-39', 1, 'بلغ صاحبه 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-39-o3', 'law-m-39', 2, 'وُلد لصاحبه طفل', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-39-o4', 'law-m-39', 3, 'تزوج صاحبه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-40', s.id, NULL, NULL, 'mcq', 'يجوز للشخص التنازل عن الحق المالي إذا بلغ:', 'medium', 'التنازل عن الحق المالي يجوز عند بلوغ 21 سنة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-40-o1', 'law-m-40', 0, '21 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-40-o2', 'law-m-40', 1, '15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-40-o3', 'law-m-40', 2, '18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-40-o4', 'law-m-40', 3, '7 سنوات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-41', s.id, NULL, NULL, 'mcq', 'ينتهي الحق المالي إذا تركه صاحبه دون استخدام مدة:', 'medium', 'ينتهي الحق المالي إذا تركه صاحبه 15 عامًا دون استخدام، كترك الشقة 15 سنة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-41-o1', 'law-m-41', 0, '15 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-41-o2', 'law-m-41', 1, '7 سنوات', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-41-o3', 'law-m-41', 2, '21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-41-o4', 'law-m-41', 3, 'سنة واحدة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-42', s.id, NULL, NULL, 'mcq', 'الحق المالي يحصل عليه الشخص الذي:', 'medium', 'الحق المالي للشخص الذي يملك المال.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-42-o1', 'law-m-42', 0, 'يملك المال، كأن يملك شقة أو مالًا للشراء', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-42-o2', 'law-m-42', 1, 'بلغ 15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-42-o3', 'law-m-42', 2, 'وُلد حيًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-42-o4', 'law-m-42', 3, 'سجّل شركة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-43', s.id, NULL, NULL, 'mcq', 'أنواع الأشخاص في القانون هما:', 'medium', 'أنواع الأشخاص في القانون: الإنسان والشركات.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-43-o1', 'law-m-43', 0, 'الإنسان والشركات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-43-o2', 'law-m-43', 1, 'الإنسان والحكومة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-43-o3', 'law-m-43', 2, 'الشركات والنيابة العامة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-43-o4', 'law-m-43', 3, 'الإنسان والمحكمة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-44', s.id, NULL, NULL, 'mcq', 'يمنح القانون الحماية والأمان لـ:', 'medium', 'القانون يمنح الحماية والأمان للإنسان والشركات.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-44-o1', 'law-m-44', 0, 'الإنسان والشركات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-44-o2', 'law-m-44', 1, 'الإنسان فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-44-o3', 'law-m-44', 2, 'الشركات فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-44-o4', 'law-m-44', 3, 'من يملك مالًا فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-45', s.id, NULL, NULL, 'mcq', 'يقصد بالحماية القانونية:', 'medium', 'الحماية القانونية هي الحفاظ على الحقوق الشخصية والمالية وعدم السماح بالتعدي عليها.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-45-o1', 'law-m-45', 0, 'الحفاظ على الحقوق الشخصية والمالية وعدم السماح بالتعدي عليها', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-45-o2', 'law-m-45', 1, 'معاقبة من يخالف العقد فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-45-o3', 'law-m-45', 2, 'حماية الأموال دون الحقوق الشخصية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-45-o4', 'law-m-45', 3, 'حماية الحقوق الشخصية دون المالية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-46', s.id, NULL, NULL, 'mcq', 'الإنسان يسميه القانون:', 'medium', 'الإنسان هو الشخص الطبيعي، أي إنسان وُلد حيًا، صغيرًا أو كبيرًا، عاقلًا أو مجنونًا أو مسجونًا.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-46-o1', 'law-m-46', 0, 'الشخص الطبيعي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-46-o2', 'law-m-46', 1, 'الشخص الاعتباري', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-46-o3', 'law-m-46', 2, 'المؤسسة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-46-o4', 'law-m-46', 3, 'الشركة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-47', s.id, NULL, NULL, 'mcq', 'يمنح القانون الحماية القانونية للإنسان:', 'medium', 'الحماية القانونية للإنسان تبدأ بمجرد الميلاد.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-47-o1', 'law-m-47', 0, 'بمجرد الميلاد', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-47-o2', 'law-m-47', 1, 'عند بلوغ 18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-47-o3', 'law-m-47', 2, 'عند بلوغ 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-47-o4', 'law-m-47', 3, 'عند تسجيله في السجلات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-48', s.id, NULL, NULL, 'mcq', 'في حالة وفاة الإنسان:', 'medium', 'بوفاة الإنسان لا يعطيه القانون أي حماية.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-48-o1', 'law-m-48', 0, 'لا يعطيه القانون أي حماية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-48-o2', 'law-m-48', 1, 'تبقى له الحماية سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-48-o3', 'law-m-48', 2, 'تبقى له الحماية حتى 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-48-o4', 'law-m-48', 3, 'يعطيه القانون حماية الورثة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-49', s.id, NULL, NULL, 'mcq', 'الحمل المستكن يعطيه القانون الحماية:', 'medium', 'الحمل المستكن له حماية في الميراث فقط قبل الميلاد، بشرط أن يولد حيًا.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-49-o1', 'law-m-49', 0, 'في الميراث فقط قبل الميلاد، بشرط أن يولد حيًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-49-o2', 'law-m-49', 1, 'في الميراث والاسم قبل الميلاد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-49-o3', 'law-m-49', 2, 'بعد الميلاد فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-49-o4', 'law-m-49', 3, 'لا حماية له قبل الميلاد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-50', s.id, NULL, NULL, 'mcq', 'الشركة أو المؤسسة هي:', 'medium', 'الشركة أو المؤسسة أي كيان به مجموعة من الأشخاص والأموال.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-50-o1', 'law-m-50', 0, 'أي كيان به مجموعة من الأشخاص والأموال', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-50-o2', 'law-m-50', 1, 'أي إنسان يمارس التجارة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-50-o3', 'law-m-50', 2, 'أي عقد بين طرفين', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-50-o4', 'law-m-50', 3, 'أي سجل تجاري', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-51', s.id, NULL, NULL, 'mcq', 'يمنح القانون الحماية القانونية للشركة:', 'medium', 'حماية الشركة تبدأ بمجرد تسجيلها في سجلات الدولة ويكون لها سجل تجاري.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-51-o1', 'law-m-51', 0, 'بمجرد تسجيلها في سجلات الدولة ويكون لها سجل تجاري', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-51-o2', 'law-m-51', 1, 'بمجرد تكوينها دون تسجيل', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-51-o3', 'law-m-51', 2, 'عند بلوغ صاحبها 21 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-51-o4', 'law-m-51', 3, 'بعد أول عقد تبرمه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-52', s.id, NULL, NULL, 'mcq', 'في حالة انتهاء الشركة أو إفلاسها أو اتفاق أصحابها على عدم الاستمرار:', 'medium', 'بانتهاء الشركة أو إفلاسها لا يعطيها القانون أي حماية.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-52-o1', 'law-m-52', 0, 'لا يعطيها القانون أي حماية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-52-o2', 'law-m-52', 1, 'تبقى لها الحماية سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-52-o3', 'law-m-52', 2, 'تبقى لها الحماية حتى التسوية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-52-o4', 'law-m-52', 3, 'تبقى لها حماية الاسم', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-53', s.id, NULL, NULL, 'mcq', 'الشركة مثل الإنسان لها:', 'medium', 'الشركة كالإنسان لها نوعان من الحقوق: شخصي ومالي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-53-o1', 'law-m-53', 0, 'نوعان من الحقوق: شخصي ومالي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-53-o2', 'law-m-53', 1, 'حق مالي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-53-o3', 'law-m-53', 2, 'حق شخصي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-53-o4', 'law-m-53', 3, 'حق واحد فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-54', s.id, NULL, NULL, 'mcq', 'من أمثلة الحق الشخصي للشركة:', 'medium', 'للشركة حق شخصي مثل الحق في الاسم والحق في الجنسية.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-54-o1', 'law-m-54', 0, 'الاسم والجنسية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-54-o2', 'law-m-54', 1, 'البيع والشراء', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-54-o3', 'law-m-54', 2, 'الإيجار', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-54-o4', 'law-m-54', 3, 'التعويض', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-55', s.id, NULL, NULL, 'mcq', 'من أمثلة الحق المالي للشركة:', 'medium', 'للشركة حق مالي مثل البيع والشراء والإيجار.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-55-o1', 'law-m-55', 0, 'البيع والشراء والإيجار', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-55-o2', 'law-m-55', 1, 'الاسم والجنسية', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-55-o3', 'law-m-55', 2, 'النسب', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-55-o4', 'law-m-55', 3, 'الميلاد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-56', s.id, NULL, NULL, 'mcq', 'الحق الشخصي أي حق يكون لشخص الإنسان، ومن أمثلته:', 'medium', 'الحق الشخصي يكون لشخص الإنسان، مثل الحق في الاسم.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-56-o1', 'law-m-56', 0, 'الحق في الاسم', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-56-o2', 'law-m-56', 1, 'الحق في البيع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-56-o3', 'law-m-56', 2, 'حق الإيجار', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-56-o4', 'law-m-56', 3, 'حق التعويض', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-57', s.id, NULL, NULL, 'mcq', 'الحق المالي هو أي حق:', 'medium', 'الحق المالي هو ما ينتج عنه مال أو يكون مكتوبًا في عقد بين طرفين.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-57-o1', 'law-m-57', 0, 'ينتج عنه مال أو يكون مكتوبًا في عقد بين طرفين', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-57-o2', 'law-m-57', 1, 'يكون لشخص الإنسان نفسه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-57-o3', 'law-m-57', 2, 'ينشأ بميلاد الإنسان', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-57-o4', 'law-m-57', 3, 'لا يجوز التنازل عنه', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-58', s.id, NULL, NULL, 'mcq', 'لا يجوز ممارسة أي حق مالي وكتابة العقد إلا إذا بلغ الشخص:', 'medium', 'الحق المالي وكتابة العقود تشترط بلوغ 21 سنة.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-58-o1', 'law-m-58', 0, '21 عامًا', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-58-o2', 'law-m-58', 1, '15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-58-o3', 'law-m-58', 2, '18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-58-o4', 'law-m-58', 3, '7 سنوات', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-59', s.id, NULL, NULL, 'mcq', 'في حالة مخالفة شرط السن يكون العقد:', 'medium', 'مخالفة شرط السن تجعل العقد باطلًا وغير صحيح.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-59-o1', 'law-m-59', 0, 'باطلًا وغير صحيح', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-59-o2', 'law-m-59', 1, 'صحيحًا مع التعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-59-o3', 'law-m-59', 2, 'موقوفًا سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-59-o4', 'law-m-59', 3, 'صحيحًا بعد بلوغ 21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-60', s.id, NULL, NULL, 'mcq', 'في حالة التعدي على الجسد، كالضرب أو القتل أو السب:', 'medium', 'التعدي على الجسد (ضرب، قتل، سب) يعاقب عليه بالسجن أو الحبس.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-60-o1', 'law-m-60', 0, 'يتم محاسبة الشخص وعقابه بالسجن أو الحبس', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-60-o2', 'law-m-60', 1, 'يكون العقاب تعويضًا ماليًا فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-60-o3', 'law-m-60', 2, 'يكون العقاب إلغاء العقد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-60-o4', 'law-m-60', 3, 'لا عقاب على الجسد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-61', s.id, NULL, NULL, 'mcq', 'لا عقاب ولا سجن للشخص أقل من:', 'medium', 'لا عقاب ولا سجن لمن هو أقل من 7 سنوات.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-61-o1', 'law-m-61', 0, '7 سنوات', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-61-o2', 'law-m-61', 1, '15 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-61-o3', 'law-m-61', 2, '18 سنة', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-61-o4', 'law-m-61', 3, '21 سنة', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-62', s.id, NULL, NULL, 'mcq', 'يكون عقاب الطفل من 7 حتى 18 سنة عن طريق:', 'medium', 'الطفل من 7 إلى 18 سنة يعاقب بالإيداع في مكان تأهيلي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-62-o1', 'law-m-62', 0, 'إيداعه في مكان تأهيلي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-62-o2', 'law-m-62', 1, 'الحبس في السجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-62-o3', 'law-m-62', 2, 'الإعدام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-62-o4', 'law-m-62', 3, 'الغرامة المالية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-63', s.id, NULL, NULL, 'mcq', 'الشخص الذي يبلغ أكثر من 18 سنة:', 'medium', 'من تجاوز 18 سنة يحاسب عقابًا كاملًا.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-63-o1', 'law-m-63', 0, 'يحاسب عقابًا كاملًا، فإذا قتل يُعدَم وإذا ضرب يُسجَن', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-63-o2', 'law-m-63', 1, 'يُودع في مكان تأهيلي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-63-o3', 'law-m-63', 2, 'لا عقاب عليه', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-63-o4', 'law-m-63', 3, 'يعاقب بالتعويض فقط', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-64', s.id, NULL, NULL, 'mcq', 'في حالة التعدي على الحق المالي يكون العقاب:', 'medium', 'التعدي على الحق المالي عقابه التعويض، أي مبلغ مالي يحدده القاضي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-64-o1', 'law-m-64', 0, 'التعويض، أي سداد مبلغ مالي يحدده القاضي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-64-o2', 'law-m-64', 1, 'السجن أو الحبس', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-64-o3', 'law-m-64', 2, 'الإعدام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-64-o4', 'law-m-64', 3, 'الإيداع في مكان تأهيلي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-65', s.id, NULL, NULL, 'mcq', 'في حالة التعدي على الحق الشخصي يكون العقاب:', 'medium', 'التعدي على الحق الشخصي عقابه السجن أو الحبس أو الإعدام.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-65-o1', 'law-m-65', 0, 'السجن أو الحبس أو الإعدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-65-o2', 'law-m-65', 1, 'التعويض المالي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-65-o3', 'law-m-65', 2, 'إلغاء العقد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-65-o4', 'law-m-65', 3, 'غرامة إدارية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-66', s.id, NULL, NULL, 'mcq', 'عقاب التعدي على الحق المالي هو:', 'medium', 'عقاب التعدي على الحق المالي هو التعويض فقط.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-66-o1', 'law-m-66', 0, 'التعويض فقط', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-66-o2', 'law-m-66', 1, 'التعويض والسجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-66-o3', 'law-m-66', 2, 'السجن فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-66-o4', 'law-m-66', 3, 'الإعدام', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-67', s.id, NULL, NULL, 'mcq', 'أنواع الحماية في القانون بحسب نوع الحق ونوع التعدي:', 'medium', 'للحماية في القانون ثلاثة أنواع أساسية بحسب نوع الحق ونوع التعدي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-67-o1', 'law-m-67', 0, 'ثلاثة أنواع أساسية', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-67-o2', 'law-m-67', 1, 'نوعان', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-67-o3', 'law-m-67', 2, 'أربعة أنواع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-67-o4', 'law-m-67', 3, 'نوع واحد', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-68', s.id, NULL, NULL, 'mcq', 'في حالة الاستيلاء على الشقة أو شقة الزوجة يتم الرجوع إلى:', 'medium', 'الاستيلاء على الشقة يُرجع فيه إلى النيابة العامة كطريق سهل للحصول عليها.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-68-o1', 'law-m-68', 0, 'النيابة العامة، كطريق سهل للحصول على الشقة', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-68-o2', 'law-m-68', 1, 'القاضي الجنائي', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-68-o3', 'law-m-68', 2, 'القاضي المدني', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-68-o4', 'law-m-68', 3, 'المحكمة الإدارية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-69', s.id, NULL, NULL, 'mcq', 'في حالة مخالفة العقد أو مخالفة الحق المالي يكون العقد:', 'medium', 'مخالفة العقد أو الحق المالي تجعل العقد باطلًا وغير صحيح.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-69-o1', 'law-m-69', 0, 'باطلًا وغير صحيح', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-69-o2', 'law-m-69', 1, 'صحيحًا مع التعويض', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-69-o3', 'law-m-69', 2, 'موقوفًا', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-69-o4', 'law-m-69', 3, 'صحيحًا بعد التصحيح', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-70', s.id, NULL, NULL, 'mcq', 'يحكم القاضي المدني بحسب شرط العقد بـ:', 'medium', 'القاضي المدني يحكم بالتعويض فقط بحسب شرط العقد.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-70-o1', 'law-m-70', 0, 'التعويض فقط، أي سداد مبلغ مالي يحدده القاضي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-70-o2', 'law-m-70', 1, 'السجن', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-70-o3', 'law-m-70', 2, 'الإعدام', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-70-o4', 'law-m-70', 3, 'الإيداع التأهيلي', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-71', s.id, NULL, NULL, 'mcq', 'في حالة التعدي على الحق الشخصي أو على الجسد يكون العقاب:', 'medium', 'التعدي على الحق الشخصي أو الجسد يستوجب محاسبة الشخص المتعدي.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-71-o1', 'law-m-71', 0, 'محاسبة الشخص المتعدي', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-71-o2', 'law-m-71', 1, 'إلغاء العقد فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-71-o3', 'law-m-71', 2, 'تعويض مالي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-71-o4', 'law-m-71', 3, 'لا عقاب', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-72', s.id, NULL, NULL, 'mcq', 'القاضي الجنائي يحكم بـ:', 'medium', 'القاضي الجنائي يحكم بالسجن أو الحبس أو الإعدام.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-72-o1', 'law-m-72', 0, 'السجن أو الحبس أو الإعدام', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-72-o2', 'law-m-72', 1, 'التعويض المالي فقط', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-72-o3', 'law-m-72', 2, 'إلغاء العقد', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-72-o4', 'law-m-72', 3, 'الغرامة الإدارية', 0);

INSERT OR IGNORE INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at)
SELECT 'law-m-73', s.id, NULL, NULL, 'mcq', 'أي العبارات التالية صحيحة عن علاقة القانون بالمجتمع؟', 'medium', 'لا يوجد قانون إلا داخل مجتمع، ولا وجود لمجتمع دون قانون يحكمه.', 'بنك الأسئلة الرسمي — نسخة اختيار من متعدد', NULL, 'published', '2026-12-28T04:00:00Z'
FROM subjects s WHERE s.name = 'قانون';
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-73-o1', 'law-m-73', 0, 'لا يوجد قانون إلا داخل مجتمع، ولا وجود لمجتمع دون قانون يحكمه', 1);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-73-o2', 'law-m-73', 1, 'يوجد قانون خارج المجتمع', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-73-o3', 'law-m-73', 2, 'المجتمع يقوم دون قانون', 0);
INSERT OR IGNORE INTO question_options (id, question_id, position, text, is_correct) VALUES ('law-m-73-o4', 'law-m-73', 3, 'القانون علاقة بين الدول فقط', 0);

-- امتحان ٠٤ (جديد) + إعادة توزيع كل امتحانات القانون
INSERT OR IGNORE INTO exams (id, subject_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, status, created_at)
SELECT 'exam-practice-04', s.id, 'امتحان تدريبي 04 — مبادئ القانون', 'امتحان مختلط: اختيار من متعدد + صح/خطأ + سؤال مقالي واحد. عدد الأسئلة 61.', 'practice', 45, 60, 1, 1, 'published', '2026-12-28T04:30:00Z'
FROM subjects s WHERE s.name = 'قانون';

DELETE FROM exam_questions WHERE exam_id IN ('exam-practice-01','exam-practice-02','exam-practice-03','exam-practice-04','exam-practice-m01','exam-practice-m02','exam-practice-m03');
DELETE FROM exams WHERE id IN ('exam-practice-m01','exam-practice-m02','exam-practice-m03');

INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-0', 'exam-practice-01', 'q-00-1', 0, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-1', 'exam-practice-01', 'q-00-2', 1, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-2', 'exam-practice-01', 'q-00-3', 2, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-3', 'exam-practice-01', 'q-00-5', 3, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-4', 'exam-practice-01', 'q-00-6', 4, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-5', 'exam-practice-01', 'q-01-1', 5, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-6', 'exam-practice-01', 'q-01-2', 6, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-7', 'exam-practice-01', 'q-01-3', 7, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-8', 'exam-practice-01', 'q-01-4', 8, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-9', 'exam-practice-01', 'q-01-6', 9, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-10', 'exam-practice-01', 'q-01-7', 10, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-11', 'exam-practice-01', 'q-01-8', 11, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-12', 'exam-practice-01', 'q-03-1', 12, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-13', 'exam-practice-01', 'q-03-2', 13, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-14', 'exam-practice-01', 'q-03-3', 14, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-15', 'exam-practice-01', 'q-03-4', 15, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-16', 'exam-practice-01', 'q-03-5', 16, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-17', 'exam-practice-01', 'q-03-6', 17, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-18', 'exam-practice-01', 'q-03-7', 18, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-19', 'exam-practice-01', 'q-03-8', 19, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-20', 'exam-practice-01', 'q-04-1', 20, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-21', 'exam-practice-01', 'q-04-2', 21, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-22', 'exam-practice-01', 'q-04-3', 22, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-23', 'exam-practice-01', 'q-04-4', 23, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-24', 'exam-practice-01', 'q-04-5', 24, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-25', 'exam-practice-01', 'q-04-6', 25, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-26', 'exam-practice-01', 'q-04-7', 26, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-27', 'exam-practice-01', 'q-04-8', 27, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-28', 'exam-practice-01', 'q-05-1', 28, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-29', 'exam-practice-01', 'q-05-2', 29, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-30', 'exam-practice-01', 'q-05-3', 30, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-31', 'exam-practice-01', 'q-05-4', 31, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-32', 'exam-practice-01', 'q-05-5', 32, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-33', 'exam-practice-01', 'q-05-6', 33, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-34', 'exam-practice-01', 'q-05-7', 34, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-35', 'exam-practice-01', 'q-05-8', 35, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-36', 'exam-practice-01', 'q-06-1', 36, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-37', 'exam-practice-01', 'q-06-2', 37, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-38', 'exam-practice-01', 'q-06-3', 38, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-39', 'exam-practice-01', 'q-06-4', 39, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-mcq-40', 'exam-practice-01', 'q-06-5', 40, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-41', 'exam-practice-01', 'part1-01', 41, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-42', 'exam-practice-01', 'part1-02', 42, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-43', 'exam-practice-01', 'part1-03', 43, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-44', 'exam-practice-01', 'part1-04', 44, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-45', 'exam-practice-01', 'part1-05', 45, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-46', 'exam-practice-01', 'part1-06', 46, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-47', 'exam-practice-01', 'part1-07', 47, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-48', 'exam-practice-01', 'part1-08', 48, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-49', 'exam-practice-01', 'part1-09', 49, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-50', 'exam-practice-01', 'part1-10', 50, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-51', 'exam-practice-01', 'part1-11', 51, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-52', 'exam-practice-01', 'part1-12', 52, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-53', 'exam-practice-01', 'part1-13', 53, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-54', 'exam-practice-01', 'part1-14', 54, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-55', 'exam-practice-01', 'part1-15', 55, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-56', 'exam-practice-01', 'part1-16', 56, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-57', 'exam-practice-01', 'part1-17', 57, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-58', 'exam-practice-01', 'part1-18', 58, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-tf-59', 'exam-practice-01', 'part1-19', 59, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-01-essay', 'exam-practice-01', 'law-e-01', 60, 1);

UPDATE exams SET description = 'امتحان مختلط: 41 اختيار من متعدد + 19 صح/خطأ + سؤال مقالي واحد. عدد الأسئلة 61. الحل والشرح متاح بعد التسليم، والسؤال المقالي بيتصحح يدويًا.'
WHERE id = 'exam-practice-01';

INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-0', 'exam-practice-02', 'q-06-6', 0, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-1', 'exam-practice-02', 'q-06-7', 1, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-2', 'exam-practice-02', 'q-06-8', 2, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-3', 'exam-practice-02', 'q-08-1', 3, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-4', 'exam-practice-02', 'q-08-2', 4, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-5', 'exam-practice-02', 'q-08-3', 5, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-6', 'exam-practice-02', 'q-08-4', 6, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-7', 'exam-practice-02', 'q-08-5', 7, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-8', 'exam-practice-02', 'q-08-6', 8, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-9', 'exam-practice-02', 'q-08-7', 9, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-10', 'exam-practice-02', 'q-08-8', 10, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-11', 'exam-practice-02', 'q-09-1', 11, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-12', 'exam-practice-02', 'q-09-2', 12, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-13', 'exam-practice-02', 'q-09-3', 13, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-14', 'exam-practice-02', 'q-09-4', 14, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-15', 'exam-practice-02', 'q-09-5', 15, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-16', 'exam-practice-02', 'q-09-6', 16, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-17', 'exam-practice-02', 'q-09-7', 17, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-18', 'exam-practice-02', 'q-09-8', 18, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-19', 'exam-practice-02', 'q-10-1', 19, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-20', 'exam-practice-02', 'q-10-2', 20, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-21', 'exam-practice-02', 'q-10-3', 21, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-22', 'exam-practice-02', 'q-10-4', 22, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-23', 'exam-practice-02', 'q-10-5', 23, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-24', 'exam-practice-02', 'q-10-6', 24, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-25', 'exam-practice-02', 'q-10-7', 25, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-26', 'exam-practice-02', 'q-10-8', 26, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-27', 'exam-practice-02', 'q-11-1', 27, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-28', 'exam-practice-02', 'q-11-2', 28, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-29', 'exam-practice-02', 'q-11-3', 29, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-30', 'exam-practice-02', 'q-11-4', 30, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-31', 'exam-practice-02', 'q-11-5', 31, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-32', 'exam-practice-02', 'q-11-6', 32, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-33', 'exam-practice-02', 'q-11-7', 33, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-34', 'exam-practice-02', 'q-11-8', 34, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-35', 'exam-practice-02', 'q-12-1', 35, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-36', 'exam-practice-02', 'q-12-2', 36, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-37', 'exam-practice-02', 'q-12-3', 37, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-38', 'exam-practice-02', 'q-12-4', 38, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-39', 'exam-practice-02', 'q-12-5', 39, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-mcq-40', 'exam-practice-02', 'q-12-6', 40, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-41', 'exam-practice-02', 'part1-20', 41, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-42', 'exam-practice-02', 'part1-21', 42, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-43', 'exam-practice-02', 'part1-22', 43, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-44', 'exam-practice-02', 'part1-23', 44, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-45', 'exam-practice-02', 'part1-24', 45, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-46', 'exam-practice-02', 'part1-25', 46, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-47', 'exam-practice-02', 'part1-26', 47, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-48', 'exam-practice-02', 'part1-27', 48, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-49', 'exam-practice-02', 'part1-28', 49, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-50', 'exam-practice-02', 'part1-29', 50, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-51', 'exam-practice-02', 'part1-30', 51, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-52', 'exam-practice-02', 'part1-31', 52, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-53', 'exam-practice-02', 'part1-32', 53, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-54', 'exam-practice-02', 'part1-33', 54, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-55', 'exam-practice-02', 'part1-34', 55, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-56', 'exam-practice-02', 'part1-35', 56, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-57', 'exam-practice-02', 'part1-36', 57, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-58', 'exam-practice-02', 'part1-37', 58, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-tf-59', 'exam-practice-02', 'part1-38', 59, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-02-essay', 'exam-practice-02', 'law-e-02', 60, 1);

UPDATE exams SET description = 'امتحان مختلط: 41 اختيار من متعدد + 19 صح/خطأ + سؤال مقالي واحد. عدد الأسئلة 61. الحل والشرح متاح بعد التسليم، والسؤال المقالي بيتصحح يدويًا.'
WHERE id = 'exam-practice-02';

INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-0', 'exam-practice-03', 'q-12-7', 0, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-1', 'exam-practice-03', 'q-12-8', 1, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-2', 'exam-practice-03', 'q-13-1', 2, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-3', 'exam-practice-03', 'q-13-2', 3, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-4', 'exam-practice-03', 'q-13-3', 4, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-5', 'exam-practice-03', 'q-13-4', 5, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-6', 'exam-practice-03', 'q-13-5', 6, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-7', 'exam-practice-03', 'q-13-6', 7, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-8', 'exam-practice-03', 'q-13-7', 8, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-9', 'exam-practice-03', 'q-13-8', 9, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-10', 'exam-practice-03', 'law-m-01', 10, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-11', 'exam-practice-03', 'law-m-02', 11, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-12', 'exam-practice-03', 'law-m-03', 12, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-13', 'exam-practice-03', 'law-m-04', 13, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-14', 'exam-practice-03', 'law-m-05', 14, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-15', 'exam-practice-03', 'law-m-06', 15, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-16', 'exam-practice-03', 'law-m-07', 16, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-17', 'exam-practice-03', 'law-m-08', 17, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-18', 'exam-practice-03', 'law-m-09', 18, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-19', 'exam-practice-03', 'law-m-10', 19, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-20', 'exam-practice-03', 'law-m-11', 20, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-21', 'exam-practice-03', 'law-m-12', 21, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-22', 'exam-practice-03', 'law-m-13', 22, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-23', 'exam-practice-03', 'law-m-14', 23, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-24', 'exam-practice-03', 'law-m-15', 24, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-25', 'exam-practice-03', 'law-m-16', 25, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-26', 'exam-practice-03', 'law-m-17', 26, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-27', 'exam-practice-03', 'law-m-18', 27, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-28', 'exam-practice-03', 'law-m-19', 28, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-29', 'exam-practice-03', 'law-m-20', 29, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-30', 'exam-practice-03', 'law-m-21', 30, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-31', 'exam-practice-03', 'law-m-22', 31, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-32', 'exam-practice-03', 'law-m-23', 32, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-33', 'exam-practice-03', 'law-m-24', 33, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-34', 'exam-practice-03', 'law-m-25', 34, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-35', 'exam-practice-03', 'law-m-26', 35, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-36', 'exam-practice-03', 'law-m-27', 36, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-37', 'exam-practice-03', 'law-m-28', 37, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-38', 'exam-practice-03', 'law-m-29', 38, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-39', 'exam-practice-03', 'law-m-30', 39, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-mcq-40', 'exam-practice-03', 'law-m-31', 40, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-41', 'exam-practice-03', 'part1-39', 41, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-42', 'exam-practice-03', 'part1-40', 42, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-43', 'exam-practice-03', 'part1-41', 43, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-44', 'exam-practice-03', 'part1-42', 44, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-45', 'exam-practice-03', 'part1-43', 45, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-46', 'exam-practice-03', 'part1-44', 46, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-47', 'exam-practice-03', 'part1-45', 47, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-48', 'exam-practice-03', 'part1-46', 48, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-49', 'exam-practice-03', 'part1-47', 49, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-50', 'exam-practice-03', 'part1-48', 50, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-51', 'exam-practice-03', 'part1-49', 51, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-52', 'exam-practice-03', 'part1-50', 52, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-53', 'exam-practice-03', 'part1-51', 53, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-54', 'exam-practice-03', 'part1-52', 54, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-55', 'exam-practice-03', 'part1-53', 55, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-56', 'exam-practice-03', 'part1-54', 56, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-57', 'exam-practice-03', 'part1-55', 57, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-58', 'exam-practice-03', 'part2-01', 58, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-tf-59', 'exam-practice-03', 'part2-02', 59, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-03-essay', 'exam-practice-03', 'law-e-03', 60, 1);

UPDATE exams SET description = 'امتحان مختلط: 41 اختيار من متعدد + 19 صح/خطأ + سؤال مقالي واحد. عدد الأسئلة 61. الحل والشرح متاح بعد التسليم، والسؤال المقالي بيتصحح يدويًا.'
WHERE id = 'exam-practice-03';

INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-0', 'exam-practice-04', 'law-m-32', 0, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-1', 'exam-practice-04', 'law-m-33', 1, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-2', 'exam-practice-04', 'law-m-35', 2, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-3', 'exam-practice-04', 'law-m-36', 3, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-4', 'exam-practice-04', 'law-m-37', 4, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-5', 'exam-practice-04', 'law-m-38', 5, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-6', 'exam-practice-04', 'law-m-39', 6, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-7', 'exam-practice-04', 'law-m-40', 7, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-8', 'exam-practice-04', 'law-m-41', 8, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-9', 'exam-practice-04', 'law-m-42', 9, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-10', 'exam-practice-04', 'law-m-43', 10, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-11', 'exam-practice-04', 'law-m-44', 11, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-12', 'exam-practice-04', 'law-m-45', 12, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-13', 'exam-practice-04', 'law-m-46', 13, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-14', 'exam-practice-04', 'law-m-47', 14, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-15', 'exam-practice-04', 'law-m-48', 15, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-16', 'exam-practice-04', 'law-m-49', 16, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-17', 'exam-practice-04', 'law-m-50', 17, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-18', 'exam-practice-04', 'law-m-51', 18, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-19', 'exam-practice-04', 'law-m-52', 19, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-20', 'exam-practice-04', 'law-m-53', 20, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-21', 'exam-practice-04', 'law-m-54', 21, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-22', 'exam-practice-04', 'law-m-55', 22, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-23', 'exam-practice-04', 'law-m-56', 23, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-24', 'exam-practice-04', 'law-m-57', 24, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-25', 'exam-practice-04', 'law-m-58', 25, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-26', 'exam-practice-04', 'law-m-59', 26, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-27', 'exam-practice-04', 'law-m-60', 27, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-28', 'exam-practice-04', 'law-m-61', 28, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-29', 'exam-practice-04', 'law-m-62', 29, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-30', 'exam-practice-04', 'law-m-63', 30, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-31', 'exam-practice-04', 'law-m-64', 31, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-32', 'exam-practice-04', 'law-m-65', 32, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-33', 'exam-practice-04', 'law-m-66', 33, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-34', 'exam-practice-04', 'law-m-67', 34, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-35', 'exam-practice-04', 'law-m-68', 35, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-36', 'exam-practice-04', 'law-m-69', 36, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-37', 'exam-practice-04', 'law-m-70', 37, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-38', 'exam-practice-04', 'law-m-71', 38, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-39', 'exam-practice-04', 'law-m-72', 39, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-mcq-40', 'exam-practice-04', 'law-m-73', 40, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-41', 'exam-practice-04', 'part2-03', 41, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-42', 'exam-practice-04', 'part2-04', 42, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-43', 'exam-practice-04', 'part2-05', 43, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-44', 'exam-practice-04', 'part2-06', 44, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-45', 'exam-practice-04', 'part2-07', 45, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-46', 'exam-practice-04', 'part2-08', 46, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-47', 'exam-practice-04', 'part2-09', 47, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-48', 'exam-practice-04', 'part2-10', 48, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-49', 'exam-practice-04', 'part2-11', 49, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-50', 'exam-practice-04', 'part2-12', 50, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-51', 'exam-practice-04', 'part2-13', 51, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-52', 'exam-practice-04', 'part2-14', 52, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-53', 'exam-practice-04', 'part2-15', 53, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-54', 'exam-practice-04', 'part2-16', 54, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-55', 'exam-practice-04', 'part2-17', 55, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-56', 'exam-practice-04', 'part2-18', 56, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-57', 'exam-practice-04', 'part2-19', 57, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-58', 'exam-practice-04', 'q-00-4', 58, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-tf-59', 'exam-practice-04', 'q-01-5', 59, 1);
INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ('exam-practice-04-essay', 'exam-practice-04', 'law-e-04', 60, 1);

UPDATE exams SET description = 'امتحان مختلط: 41 اختيار من متعدد + 19 صح/خطأ + سؤال مقالي واحد. عدد الأسئلة 61. الحل والشرح متاح بعد التسليم، والسؤال المقالي بيتصحح يدويًا.'
WHERE id = 'exam-practice-04';
