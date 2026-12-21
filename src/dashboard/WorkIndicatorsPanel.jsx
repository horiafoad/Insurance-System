import { useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import { styles } from "./styles";
import { EMPLOYEES } from "./employees";

const COMPLETED_REQUEST_STATUSES = ["تم التنفيذ", "تم الاستلام من قبل مقدم الطلب"];
const IN_PROGRESS_REQUEST_STATUSES = ["قيد التنفيذ"];
const SETTLED = ["خالي الطرف", "خالى الطرف", "مكتمل", "تم السداد"];
const PAYING = ["جاري السداد", "جارى السداد"];

function isDone(status) {
  return SETTLED.includes(String(status || "").trim());
}
function isPaying(status) {
  return PAYING.includes(String(status || "").trim());
}

function rateColor(rate) {
  if (rate >= 80) return { color: "#047857", background: "#D1FAE5", grade: "متميز" };
  if (rate >= 60) return { color: "#1D4ED8", background: "#DBEAFE", grade: "جيد" };
  if (rate >= 40) return { color: "#A16207", background: "#FEF3C7", grade: "مقبول" };
  return { color: "#DC2626", background: "#FEE2E2", grade: "يحتاج متابعة" };
}

export default function WorkIndicatorsPanel() {
  const [claims, setClaims] = useState([]);
  const [issues, setIssues] = useState([]);
  const [requests, setRequests] = useState([]);
  const [orgRows, setOrgRows] = useState([]);
  const [selectedName, setSelectedName] = useState(EMPLOYEES[0].name);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [claimResult, issueResult, requestResult, orgResult] = await Promise.all([
          supabase.from("claims").select("id,claim_number,assigned_to,payment_status,sheet_name,data"),
          supabase.from("issues").select("id,case_number,case_title,assigned_to,payment_status"),
          supabase.from("service_requests").select("id,assigned_to,status,notes"),
          supabase.from("department_org").select("employee_name,job_title"),
        ]);
        const firstError =
          claimResult.error || issueResult.error || requestResult.error || orgResult.error;
        if (firstError) throw firstError;
        if (cancelled) return;
        setClaims(claimResult.data || []);
        setIssues(issueResult.data || []);
        setRequests(requestResult.data || []);
        setOrgRows(orgResult.data || []);
      } catch (err) {
        if (!cancelled) setError("تعذر تحميل مؤشرات العمل: " + err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = useMemo(() => {
    const result = [];
    claims
      .filter((row) => row.assigned_to)
      .forEach((row) =>
        result.push({
          kind: "مطالبة",
          title: row.claim_number || row.data?.["اسم صاحب المطالبة"] || row.data?.["الاسم"] || "مطالبة",
          status: row.payment_status,
          done: isDone(row.payment_status),
          active: isPaying(row.payment_status),
          assigned: row.assigned_to,
        })
      );
    issues
      .filter((row) => row.assigned_to)
      .forEach((row) =>
        result.push({
          kind: "قضية",
          title: row.case_number || row.case_title || "قضية",
          status: row.payment_status,
          done: isDone(row.payment_status),
          active: isPaying(row.payment_status),
          assigned: row.assigned_to,
        })
      );
    requests
      .filter((row) => row.assigned_to)
      .forEach((row) =>
        result.push({
          kind: "طلب خدمة",
          title: `طلب #${row.id}`,
          status: row.status,
          done: COMPLETED_REQUEST_STATUSES.includes(row.status),
          active: IN_PROGRESS_REQUEST_STATUSES.includes(row.status),
          assigned: row.assigned_to,
        })
      );
    return result;
  }, [claims, issues, requests]);

  const employees = useMemo(
    () =>
      orgRows.length
        ? orgRows.map((row, index) => ({
            id: index + 1,
            name: row.employee_name,
            job: row.job_title || "—",
          }))
        : EMPLOYEES,
    [orgRows]
  );

  const ranking = useMemo(
    () =>
      employees.map((employee) => {
        const mine = items.filter((item) => item.assigned === employee.name);
        const done = mine.filter((item) => item.done).length;
        const active = mine.filter((item) => item.active).length;
        const rate = mine.length ? Math.round((done / mine.length) * 100) : 0;
        return { ...employee, total: mine.length, done, active, rate };
      }).sort((a, b) => b.rate - a.rate || b.total - a.total),
    [items, employees]
  );

  const selected = ranking.find((row) => row.name === selectedName) || ranking[0];
  const selectedItems = items.filter((item) => item.assigned === selected.name);
  const assignedCount = items.length;
  const doneCount = items.filter((item) => item.done).length;

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <div>
            <div style={styles.breadcrumb}>قسم الاستحقاقات / مؤشرات العمل</div>
            <h2 style={styles.cardTitle}>🏆 مؤشرات الأداء حسب المسؤول</h2>
            <p style={styles.cardSub}>
              ربط المطالبات والقضايا وطلبات الخدمة بأسماء الموظفين — ترتيب، نسبة إنجاز، وعدد لكل موظف.
            </p>
          </div>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}
        {loading && <div style={styles.infoBox}>جاري تحميل مؤشرات العمل...</div>}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ ...styles.card, margin: 0, textAlign: "center", background: "#EFF6FF" }}>
            <strong style={{ fontSize: 28, color: "#1D4ED8" }}>{assignedCount}</strong>
            <div>أعمال مُسندة</div>
          </div>
          <div style={{ ...styles.card, margin: 0, textAlign: "center", background: "#DCFCE7" }}>
            <strong style={{ fontSize: 28, color: "#166534" }}>{doneCount}</strong>
            <div>منجزة</div>
          </div>
          <div style={{ ...styles.card, margin: 0, textAlign: "center", background: "#FEF3C7" }}>
            <strong style={{ fontSize: 28, color: "#92400E" }}>
              {assignedCount ? Math.round((doneCount / assignedCount) * 100) : 0}%
            </strong>
            <div>نسبة الإنجاز الكلية</div>
          </div>
          <div style={{ ...styles.card, margin: 0, textAlign: "center", background: "#F1F5F9" }}>
            <strong style={{ fontSize: 28, color: "#334155" }}>
              {assignedCount - doneCount}
            </strong>
            <div>متبقية</div>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>الموظف</th>
                <th style={styles.th}>الوظيفة</th>
                <th style={styles.th}>عدد الأعمال</th>
                <th style={styles.th}>منجزة</th>
                <th style={styles.th}>قيد التنفيذ</th>
                <th style={styles.th}>نسبة الإنجاز</th>
                <th style={styles.th}>المستوى</th>
                <th style={styles.th}>ملف الموظف</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((row, index) => {
                const tone = rateColor(row.rate);
                return (
                  <tr key={row.id} style={styles.tr}>
                    <td style={styles.td}>{index + 1}</td>
                    <td style={styles.td}>{row.name}</td>
                    <td style={styles.td}>{row.job}</td>
                    <td style={styles.td}>{row.total}</td>
                    <td style={styles.td}>{row.done}</td>
                    <td style={styles.td}>{row.active}</td>
                    <td style={styles.td}>{row.rate}%</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.statusBadge,
                          color: tone.color,
                          background: tone.background,
                        }}
                      >
                        {tone.grade}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <button
                        style={styles.viewButton}
                        onClick={() => setSelectedName(row.name)}
                      >
                        👁️ عرض
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>📁 ملف الموظف: {selected.name}</h3>
        <p style={styles.cardSub}>
          {selected.job} · إجمالي {selected.total} عمل · منجز {selected.done} · قيد التنفيذ {selected.active}
        </p>
        {selectedItems.length ? (
          <div style={{ overflowX: "auto", maxHeight: 360 }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>النوع</th>
                  <th style={styles.th}>البيان</th>
                  <th style={styles.th}>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {selectedItems.map((item, index) => (
                  <tr key={index} style={styles.tr}>
                    <td style={styles.td}>{item.kind}</td>
                    <td style={styles.td}>{item.title}</td>
                    <td style={styles.td}>{item.status || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={styles.infoBox}>لا توجد أعمال مسندة لهذا الموظف بعد.</div>
        )}
      </div>
    </div>
  );
}
