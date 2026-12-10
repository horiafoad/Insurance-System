-- ترقيم مسلسل لكل مطالبة داخل شيتها/حالتها (خالي الطرف، جاري السداد، ...)
-- الرقم يبدأ من 1 لكل مجموعة ويُحسب حسب تاريخ الإنشاء.
-- تم تطبيقه على البيانات الحالية: خالي الطرف 1..120، جاري السداد 1..16،
-- لم يسدد 1..48، بدون وجه حق 1..98، إضافة يدوية 1..5.

WITH normalized AS (
  SELECT
    id,
    CASE
      WHEN btrim(sheet_name) = 'خالى الطرف' THEN 'خالي الطرف'
      WHEN btrim(sheet_name) = 'جارى السداد' THEN 'جاري السداد'
      WHEN btrim(COALESCE(sheet_name, '')) = '' THEN 'إضافة يدوية'
      ELSE btrim(sheet_name)
    END AS sheet_group,
    created_at
  FROM public.claims
),
numbered AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY sheet_group
      ORDER BY created_at ASC, id ASC
    ) AS serial
  FROM normalized
)
UPDATE public.claims c
SET claim_number = n.serial::text
FROM numbered n
WHERE c.id = n.id;

-- للتحقق من الترتيب داخل كل مجموعة:
-- SELECT sheet_name, claim_number, created_at FROM public.claims
-- ORDER BY sheet_name, claim_number::int;
