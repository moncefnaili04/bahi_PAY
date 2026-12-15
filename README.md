# BAHI PAY — Production & Payroll Tracker

منصة عربية RTL ثابتة لتسجيل إنتاج العمال وحساب الأجور والمصروف/السلفة، مع تقارير وطباعة PDF.
الواجهة تعمل بنفس التصميم سواء في الوضع المحلي (JSON) أو وضع Supabase المشترك.

## التشغيل المحلي (بدون Supabase)
- افتح `index.html` مباشرة في المتصفح.
- بوابة دخول واحدة: المدير `admin` / `1234`، والعامل باسم المستخدم وكلمة المرور التي منحه إياها المدير.
- من الإعدادات يمكن ربط ملف JSON ليُحدَّث تلقائياً بعد كل تعديل، مع تصدير/استيراد يدوي.
- البيانات تُحفظ محلياً في `localStorage` (المفتاح `production_payroll_v2`) ونسخة احتياطية داخلية في IndexedDB.

## الربط بـ Supabase (بيانات مشتركة بين المدير والعمال على كل الأجهزة)
الfrontend يستعمل **Publishable/Anon Key فقط**. لا يوجد `service_role` في أي ملف واجهة.

### 1) ملف الإعدادات
عدّل `js/supabase-config.js`:
```js
window.SUPABASE_URL = window.SUPABASE_URL || 'https://YOUR_PROJECT.supabase.co';
window.SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || 'YOUR_SUPABASE_PUBLISHABLE_KEY';
window.SUPABASE_AUTH_EMAIL_DOMAIN = window.SUPABASE_AUTH_EMAIL_DOMAIN || 'bahipay.local';
```
ضع رابط المشروع والمفتاح Publishable في السطرين الأولين، ثم ارفع الملف إلى GitHub Pages.

### 2) قاعدة البيانات
في Supabase SQL Editor نفّذ `supabase/schema.sql` كاملاً. ينشئ الجداول وسياسات RLS ودوال المساعدة.

### 3) حساب المدير
1. Authentication → Users → Add user:
   - Email: `admin@bahipay.local`
   - Password: كلمة مرور المدير (يفضّل قوية؛ الواجهة تطلب اسم المستخدم `admin` فقط).
   - ضع علامة تأكيد البريد (Email confirmed) أو استخدم Add user مع تأكيد فوري.
2. في SQL Editor نفّذ:
```sql
select public.bootstrap_admin(
  (select id from auth.users where email = 'admin@bahipay.local'),
  'admin'
);
```

### 4) دالة إنشاء حسابات العمال (Edge Function)
انشر المجلد `supabase/functions/admin-worker-accounts` كدالة باسم `admin-worker-accounts`:
```bash
supabase functions deploy admin-worker-accounts
```
أو الصق محتوى `index.ts` في Dashboard → Edge Functions → New function بالاسم نفسه.
المفتاح السري يقرأه Supabase تلقائياً من بيئة الدالة (`SUPABASE_SECRET_KEYS` أو `SUPABASE_SERVICE_ROLE_KEY` في المشاريع القديمة) ولا يظهر في أي ملف واجهة.

الدالة تتحقق من أن الطابع الحالي للمدير، ثم تنشئ/تعدّل/تحذف حساب Auth + سجل العامل + الـ profile بأمان. إذا غيّرت اسم مستخدم عامل، يُحدَّث بريد Auth أيضاً، ويُمنع التعارض مع حساب آخر.

### 5) نقل البيانات الموجودة
بعد تسجيل دخول المدير في المنصة:
- الإعدادات → **رفع البيانات المحلية إلى Supabase**، أو استيراد ملف `bahi-pay-data.json`.
- قبل أي مزامنة، يحتفظ التطبيق بالبيانات المحلية الأصلية في مفتاح منفصل (`bahi_pay_migration_source`) حتى لا تُكتب فوقها بيانات Supabase قبل الضغط على زر النقل.
- سيتم إنشاء حسابات العمال تلقائياً باسم المستخدم الموجود وكلمة المرور المخزنة سابقاً (أو `1234` إن لم توجد).
- النسخة المحلية لا تُحذف؛ تعمل كنسخة احتياطية فقط بعد نجاح الرفع.
- ملف `bahi-pay-data.json` الحالي يحتوي على عامل واحد (`mohamed`). إذا أردت خمسة عمال، أضف الأربعة المتبقين من واجهة المدير قبل/بعد النقل، أو زوّدني بأسمائهم وأسماء المستخدمين وكلمات المرور.

### 6) النشر على GitHub Pages
ارفع نفس الملفات كما هي. يجب فتح المنصة من رابط مشترك واحد على كل الأجهزة؛ تصبح البيانات كلها من Supabase.

## الصلاحيات بعد الربط
- المدير: كل العمليات (عمال، خدمات/أنواع/أصناف/أسعار، سجل العمل، المدفوعات، التقارير، الإعدادات، التصدير/الاستيراد).
- العامل: تسجيل/تعديل/حذف تسجيلاته فقط، وإضافة «مصروف/سلفة» لنفسه فقط، وكشف حسابه وطباعته.
- كلمة مرور المدير تُدار من Supabase Auth. حقل «رمز المدير الجديد» في الإعدادات يظهر تنبيهاً بذلك في وضع Supabase.

## هيكل الملفات
- `index.html` — هيكل الواجهة.
- `styles.css` + `css/base.css` + `css/components.css` + `css/layout.css` + `css/print.css` — التصميم والطباعة.
- `js/storage.js` — الحالة، الحسابات، الدخول، التخزين المحلي/JSON، ومزامنة Supabase.
- `js/worker.js` — واجهة العامل.
- `js/admin.js` — واجهة المدير.
- `js/main.js` — ربط الأحداث والتشغيل.
- `js/supabase-config.js` — إعدادات المشروع (تعبأ أنت).
- `js/supabase.js` — إنشاء عميل Supabase.
- `js/api.js` — طبقة البيانات/المصادقة بين التطبيق وSupabase.
- `supabase/schema.sql` — الجداول وRLS.
- `supabase/functions/admin-worker-accounts/index.ts` — إدارة حسابات العمال server-side.

## ملاحظات
- `المتبقي = المستحق - المدفوع - المصروف/السلفة`.
- «الصنف» يقابله داخلياً `sizes`.
- بعد أي تعديل على الملفات اعمل تحديث قوي: `Ctrl + F5`.
