/**
 * القاعدة الواحدة لـ«مين يظهر في المتصدرين»، مستخدمة في كل مكان بيعدّ الطلاب:
 * الحساب نشط + مش مخفي من المتصدرين + (طالب أو عنده محاولة مسلّمة).
 * أي استعلام تاني بيحسب «طلاب» لازم يستخدم نفس الشرط عشان الأرقام ما تتناقضش.
 */
export const LEADERBOARD_ELIGIBLE_SQL = `u.status = 'active' AND u.hide_from_leaderboard = 0 AND (
  u.role = 'student'
  /* الظهور مش مرتبط بالتصفير: أي حد سلّم امتحان قبل التصفير يفضل ظاهر بنقاط صفر.
     التصفير بيأثر على النقاط بس (شوف استعلام النقاط). */
  OR EXISTS (SELECT 1 FROM attempts ax WHERE ax.user_id = u.id AND ax.status <> 'in_progress')
)`
