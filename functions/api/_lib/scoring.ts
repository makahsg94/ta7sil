/**
 * قاعدة الدرجة المعتمدة: درجة الطالب في أي امتحان = المحاولة الأولى المسلّمة.
 * الإعادات بتتسجّل في السجل ولوحة النتائج، بس عمرها ما بترفع الدرجة المعتمدة
 * (ولا بتزوّد نقاط المتصدرين — شوف leaderboard.ts).
 */
export function firstAttemptsSql(userExpr = '?') {
  return `SELECT at.id, at.user_id, at.exam_id, at.percent, at.passed, at.submitted_at, at.started_at,
                 ROW_NUMBER() OVER (
                   PARTITION BY at.user_id, at.exam_id
                   ORDER BY COALESCE(at.submitted_at, at.started_at) ASC, at.id ASC
                 ) AS rn
            FROM attempts at
           WHERE at.status <> 'in_progress' AND at.user_id = ${userExpr}`
}

/** الدرجة المعتمدة لامتحان واحد داخل استعلام قائمة امتحانات (يحتاج bind لمعرّف الطالب). */
export const RECORD_PERCENT_SQL = `(
  SELECT a.percent FROM attempts a
   WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress'
   ORDER BY COALESCE(a.submitted_at, a.started_at) ASC, a.id ASC LIMIT 1
) AS record_percent`
