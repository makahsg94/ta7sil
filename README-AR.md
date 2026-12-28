# تحصيل — TAHSIL

منصة دراسية للطلاب: مواد ومحاضرات وملخصات وبنك أسئلة وامتحانات تدريبية، مع متابعة تقدّم، ولوحة تحكم منفصلة للمشرفين بصلاحيات محدّدة لكل مشرف.

- الواجهة: React + Vite + TypeScript (عربي RTL).
- الخدمات الخلفية: Cloudflare Pages Functions (TypeScript) على Workers runtime.
- قاعدة البيانات: Cloudflare D1 (SQLite).

## تشغيل المشروع محليًا

```bash
npm install
npm run dev            # واجهة التطوير على http://localhost:5173
```

لتشغيل الـ API محليًا (Functions + D1 محلي):

```bash
npx wrangler d1 create tahsil-db          # أول مرة فقط، ويحدّث database_id في wrangler.toml
npx wrangler d1 execute tahsil-db --local --file=migrations/0001_init.sql
# كرر الأمر مع بقية ملفات migrations بالترتيب 0002 … 0009
npx wrangler pages dev dist --d1=DB        # بعد npm run build
```

أول مرة تفتح الموقع ستظهر شاشة `/setup` لإنشاء حساب المالك (super_admin). بعد كده كل الحسابات بتتضاف من لوحة التحكم أو من صفحة التسجيل (اسم مستخدم + كلمة مرور فقط، بدون بريد إلكتروني).

## النشر

```bash
npm run build
npx wrangler pages project create tahsil --production-branch main
npx wrangler pages deploy dist --project-name=tahsil --branch=main
```

قاعدة البيانات على السحابة:

```bash
npx wrangler d1 create tahsil-db
npx wrangler d1 execute tahsil-db --remote --file=migrations/0001_init.sql
# … ثم بقية الملفات بالترتيب
```

مهم: اربط الـ D1 بالمشروع من لوحة Cloudflare (Pages → Settings → Functions → D1 database bindings) باسم **`DB`**، أو من `wrangler.toml` كما هو موجود.

## المتغيّرات والأسرار

التطبيق **لا يحتاج أي مفتاح داخل الكود**. المطلوب فقط أدوات Cloudflare على جهازك:

| الاسم | الاستخدام | مكان الضبط |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | توكن API للنشر وإدارة D1 | متغيّر بيئة على جهازك أو `wrangler login` (لا يوضع في المستودع) |
| `CLOUDFLARE_ACCOUNT_ID` | معرّف حساب Cloudflare | نفس الطريقة |
| ربط `DB` | قاعدة بيانات D1 | إعدادات مشروع Pages أو `wrangler.toml` |

ملاحظات أمان:
- الملفان `.cf-token` و `.cf-account` **غير موجودين في هذه الحزمة** (كانا على جهاز التطوير فقط). لا تضع قيمهما في المستودع.
- كلمات مرور المستخدمين مخزّنة كـ PBKDF2-SHA256 (20,000 دورة) مع salt عشوائي لكل مستخدم، والجلسات في كوكي HttpOnly مع تحقق CSRF على كل طلب كتابة.
- لا توجد أي مفاتيح أو كلمات مرور داخل الكود أو ملفات الإعداد.

## بنية المجلدات

```
index.html               نقطة تحميل الواجهة
src/
  main.tsx               بدء التطبيق وتطبيق الثيم المحفوظ
  App.tsx                المسارات وحُرّاس الوصول (طالب / مشرف)
  components/            الهيكل العام (AppShell, AdminShell) والعناصر المشتركة (ui.tsx)
  pages/                 صفحات الطالب (الرئيسية، المواد، المحاضرة، الامتحان، المراجعة، التحليلات…)
  pages/admin/           لوحة التحكم: المحتوى، بنك الأسئلة، الامتحانات، الطلاب، النتائج، الإعلانات، المشرفون، سجل العمليات
  lib/                   api.ts (عميل الـ API)، session.tsx (الحساب والصلاحيات)، theme.ts (الوضع الليلي)، format.ts
  styles/                base.css (التصميم العام والمتغيّرات) و app.css (المكوّنات + الثيم الليلي)
functions/
  _middleware.ts         ترويسات أمان + توحيد الاستجابة
  api/[[path]].ts        كل مسارات الـ API (توجيه + تحقق + استعلامات D1)
  api/_lib/              auth (تجزئة كلمات المرور والجلسات)، http (أخطاء وكوكيز)، permissions (صلاحيات المشرفين)، supervisors، csrf
migrations/              سكربتات إنشاء قاعدة البيانات 0001 → 0009 بالترتيب
public/                  الملفات الثابتة (_headers, _routes.json, الخطوط، الأيقونات)
docs/                    سكربتات إدخال المحتوى (Python) وملفات JSON للمحاضرات وبنك الأسئلة — اختيارية، للرجوع
wrangler.toml            إعداد Pages وربط D1
```

## ملاحظات على المحتوى

- كل محاضرة على المنصة مكتوبة كشرح منظّم، وفي نهايتها سطر «المصدر: محاضرة N» + قسم «ما لم تفصّله المحاضرة» لما يكون فيه جزء مش مغطى.
- الامتحانات الرسمية وأوراق الحلول لا تُخترع؛ الامتحانات على المنصة موسومة بأنها **تدريبية**، وبنك الأسئلة الرسمي يُنقل بإجاباته كما ورد.
- ملفات المحاضرات الأصلية (PDF) ليست جزءًا من المنصة ولا تُعرض للطالب.
