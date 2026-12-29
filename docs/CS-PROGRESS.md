# حاسب آلي — progress

Subject id: 0a3a37bf-2716-4bcc-91f1-49c8193cfba3

## Done
- 5 chapters seeded (docs/cs-chapter1..5.json), subject page + lecture pages live.
  ch1 f7b68c58-d103-4bbf-ae4b-e08dbdec5488
  ch2 4d2a00fd-c8a6-46a9-b5e8-80d046247cab
  ch3 b5d2509a-b789-4b11-bbcc-66c8438fb38e
  ch4 93a78a20-67d4-4d00-8831-b6cd78f6eb7b
  ch5 c5ce4adb-edae-451c-86cc-81901f214b7d
- BOARD_SUBJECT_IDS + STUDY_SUBJECT_IDS include the CS subject (src/lib/study.ts).

## Done (2nd run)
- Parsed the 5 MCQ sets: docs/cs-mcq.json (99 questions, answers from each file's own key). Parser: docs/seed_cs_bank.py (only touches ids prefixed cs-).
- Seeded 99 questions + 3 practice exams: cs-exam-01 (40q, lectures 1-2), cs-exam-02 (39q, 3-4), cs-exam-03 (20q, lecture 5).
- subjects.revision_json for CS written -> /revision renders map + definitions + exams.
- Verified: /study, /revision, /exams list and exam start.

## Remaining
1. (done) MCQ question bank from the 5 MCQ PDFs (/downloads/MCQ*.txt, Arabic/Latin text with answer key at file end).
   Structure: numbered question, English stem + Arabic translation, options A-D, then at the end
   "MCQ Answers" table (n X) and "True / False Answers" (n True/False).
   Build docs/cs-bank.json + seed via the existing pattern in docs/seed_bank.py (adapt SUBJECT + chapter map by position).
2. Study page content for CS (src/data/<subject>-study.json shape: subjectId, source, models, review[], tf[], mcq[], essays[]) + Study.tsx import map.
3. Summaries entry for CS — BLOCKED on his answer about summary shape/wording (same hold as إنجليزي).
4. Board narration mp3 for CS lectures — needs his voice files.


## إدارة أعمال (subject 0b46f5c8-0fb0-4169-a6b5-4674685b61f3)
Chapters seeded (docs/mg-chapter1..6.json):
1 65310ba5-eeb1-4808-9674-b1a70a079aca طبيعة المنظمات
2 dd031fd7-1448-487f-8f4e-d69be0945570 طبيعة الإدارة ومهام المدير
3 ca7cef79-74dc-4ea1-9b94-5590aa393fe3 التخطيط
4 324b23bd-a1d5-43a5-b4b0-1ca95f2c93df التنظيم
5 919547bf-87cb-4bde-8146-b4911df2c49e القيادة
6 0d5ec414-7816-4e6f-8963-58da3ff4bb09 الاتصال
- Question bank: docs/mg-bank2.json + docs/seed_mg_bank.py -> 91 MCQ (answers from the file's key) + 3 exams mg-exam-01..03.
- revision_json written. Gates include the subject.
- Narration section list: /workspace/board-mg-sections-speak.json (47 sections).

## Remaining (إدارة أعمال)
- T/F sets from both banks: statements split across lines, parse carefully (keys exist in بنك المراجعة النهائية: 90 items).
- «بنك أسئلة حتى التخطيط»: 49 T/F + 57 MCQ, NO answer key in the file -> needs his key.
- Chapters 7 (الرقابة) and 8 (صناعة القرار): PDFs not provided.
- Narration mp3 for the 47 sections: sent to main, awaiting clips.
- Summaries entry: blocked on his summary-shape answer.
