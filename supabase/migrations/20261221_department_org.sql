-- الهيكل التنظيمي للقسم: من يقوم بأي عمل.
CREATE TABLE IF NOT EXISTS public.department_org (
  employee_name text PRIMARY KEY,
  job_title text NOT NULL DEFAULT '',
  responsibilities text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.department_org TO anon, authenticated;

INSERT INTO public.department_org (employee_name, job_title, responsibilities)
VALUES
  ('صفاء عبد الوهاب', 'مسؤول مرتبات', 'مفردات المرتبات والإجازات والتبليغات'),
  ('ياسمين عبد الوهاب', 'مسؤول فواتير', 'الفواتير والمستندات المالية'),
  ('حورية فؤاد', 'مسؤول إجازات', 'إجازات أعضاء هيئة التدريس والموظفين'),
  ('أماني صلاح', 'مسؤول مطالبات', 'المطالبات والتسويات والأقساط'),
  ('عبد الله السعيد', 'مسؤول زمالة', 'الزمالة والبعثات والدراسات'),
  ('جهاد عاطف', 'مسؤول أرشيف', 'الأرشيف والمستندات وحفظ الملفات')
ON CONFLICT (employee_name) DO NOTHING;
