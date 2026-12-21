// قائمة موظفي قسم الاستحقاقات — مصدر واحد مشترك لربط العمل بالمؤشرات.
export const EMPLOYEES = [
  { id: 1, name: "صفاء عبد الوهاب", job: "مسؤول مرتبات" },
  { id: 2, name: "ياسمين عبد الوهاب", job: "مسؤول فواتير" },
  { id: 3, name: "حورية فؤاد", job: "مسؤول إجازات" },
  { id: 4, name: "أماني صلاح", job: "مسؤول مطالبات" },
  { id: 5, name: "عبد الله السعيد", job: "مسؤول زمالة" },
  { id: 6, name: "جهاد عاطف", job: "مسؤول أرشيف" },
];

export const EMPLOYEE_NAMES = EMPLOYEES.map((employee) => employee.name);
