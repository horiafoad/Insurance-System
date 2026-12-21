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

const USER_TO_EMPLOYEE = {
  horia: "حورية فؤاد",
  horia_foad: "حورية فؤاد",
  abdullah: "عبد الله السعيد",
  "عبد الله": "عبد الله السعيد",
  safaa: "صفاء عبد الوهاب",
  yassmen: "ياسمين عبد الوهاب",
  yasmine: "ياسمين عبد الوهاب",
  amany: "أماني صلاح",
  gehad: "جهاد عاطف",
};

/** اسم الموظف المسؤول الافتراضي من المستخدم المسجل دخوله. */
export function employeeNameForUser(user) {
  if (!user) return "";
  const fullName = String(user.full_name || "").trim();
  if (EMPLOYEE_NAMES.includes(fullName)) return fullName;
  const username = String(user.username || "").trim().toLowerCase();
  if (USER_TO_EMPLOYEE[username]) return USER_TO_EMPLOYEE[username];
  const byFullName = Object.entries(USER_TO_EMPLOYEE).find(([key]) =>
    fullName.toLowerCase().includes(key.toLowerCase())
  );
  if (byFullName) return byFullName[1];
  return fullName || username || "";
}
