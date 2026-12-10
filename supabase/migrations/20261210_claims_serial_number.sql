-- رقم مسلسل واحد لكل مطالبة في عمود claims.claim_number
-- الأرقام 1..N موزّعة حسب تاريخ الإنشاء (تم تنفيذها بالفعل على المشروع).
-- هذا الملف لتوثيق الحالة النهائية وإصلاح أي سجلات جديدة تفتقر للرقم.

WITH numbered AS (
  SELECT
    id,
    row_number() OVER (ORDER BY created_at ASC, id ASC) AS serial
  FROM public.claims
  WHERE claim_number IS NULL OR btrim(claim_number) = ''
)
UPDATE public.claims c
SET claim_number = n.serial::text
FROM numbered n
WHERE c.id = n.id;

-- للتحقق:
-- SELECT count(*) AS total, count(claim_number) AS numbered FROM public.claims;
-- SELECT claim_number, count(*) FROM public.claims GROUP BY claim_number HAVING count(*) > 1;
