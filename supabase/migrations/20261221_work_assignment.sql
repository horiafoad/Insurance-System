-- ربط العمل (مطالبات / قضايا / طلبات خدمة) بالموظف المسؤول.
-- الاسم يُخزَّن كنص ليبقى بسيطًا ومتوافقًا مع البيانات الحالية.

ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS assigned_to text;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS assigned_to text;
ALTER TABLE public.service_requests ADD COLUMN IF NOT EXISTS assigned_to text;

CREATE INDEX IF NOT EXISTS idx_claims_assigned_to ON public.claims (assigned_to);
CREATE INDEX IF NOT EXISTS idx_issues_assigned_to ON public.issues (assigned_to);
CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_to ON public.service_requests (assigned_to);
