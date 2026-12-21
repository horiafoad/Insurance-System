import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { styles } from "./styles";
import { EMPLOYEES } from "./employees";

const ACCENTS = ["#2563EB", "#7C3AED", "#047857", "#B45309", "#0891B2", "#BE185D"];

export default function DepartmentOrgChart() {
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ job_title: "", responsibilities: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error: loadError } = await supabase
          .from("department_org")
          .select("employee_name,job_title,responsibilities")
          .order("employee_name");
        if (loadError) throw loadError;
        if (!cancelled) setRows(data || []);
      } catch (err) {
        if (!cancelled) setError("تعذر تحميل الهيكل التنظيمي: " + err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openEdit = (row) => {
    setEditing(row.employee_name);
    setDraft({
      job_title: row.job_title || "",
      responsibilities: row.responsibilities || "",
    });
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const { data, error: saveError } = await supabase
        .from("department_org")
        .upsert(
          {
            employee_name: editing,
            job_title: draft.job_title.trim(),
            responsibilities: draft.responsibilities.trim(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "employee_name" }
        )
        .select("employee_name,job_title,responsibilities")
        .single();
      if (saveError) throw saveError;
      setRows((current) => {
        const exists = current.some((row) => row.employee_name === data.employee_name);
        return exists
          ? current.map((row) => (row.employee_name === data.employee_name ? data : row))
          : [...current, data];
      });
      setEditing(null);
    } catch (err) {
      setError("تعذر الحفظ: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const people = rows.length
    ? rows
    : EMPLOYEES.map((employee) => ({
        employee_name: employee.name,
        job_title: employee.job,
        responsibilities: "",
      }));

  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div>
          <div style={styles.breadcrumb}>قسم الاستحقاقات / الهيكل التنظيمي</div>
          <h2 style={styles.cardTitle}>🏛️ من يعمل ماذا في القسم</h2>
          <p style={styles.cardSub}>هيكل تنظيمي يوضّح مسؤولية كل موظف — يمكن تعديل الوظيفة والمهام مباشرة.</p>
        </div>
      </div>

      {error && <div style={styles.errorBox}>{error}</div>}
      {loading && <div style={styles.infoBox}>جاري تحميل الهيكل التنظيمي...</div>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(270px,1fr))",
          gap: 14,
        }}
      >
        {people.map((row, index) => {
          const accent = ACCENTS[index % ACCENTS.length];
          const isEditing = editing === row.employee_name;
          return (
            <div
              key={row.employee_name}
              style={{
                ...styles.card,
                margin: 0,
                borderTop: `4px solid ${accent}`,
                background: "#fff",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: "50%",
                    background: accent,
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 900,
                    fontSize: 18,
                    flexShrink: 0,
                  }}
                >
                  {row.employee_name.charAt(0)}
                </div>
                <div>
                  <strong style={{ fontSize: 15 }}>{row.employee_name}</strong>
                  <div style={{ fontSize: 12, color: accent, fontWeight: 800 }}>
                    {row.job_title || "—"}
                  </div>
                </div>
              </div>

              {isEditing ? (
                <div style={{ marginTop: 12 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>
                    الوظيفة
                  </label>
                  <input
                    value={draft.job_title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, job_title: e.target.value }))}
                    style={styles.input}
                  />
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>
                    مسؤول عن
                  </label>
                  <textarea
                    value={draft.responsibilities}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, responsibilities: e.target.value }))
                    }
                    style={{ ...styles.input, minHeight: 80, resize: "vertical" }}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button
                      style={styles.primaryButton}
                      onClick={save}
                      disabled={saving}
                    >
                      {saving ? "جاري الحفظ..." : "💾 حفظ"}
                    </button>
                    <button style={styles.secondaryButton} onClick={() => setEditing(null)}>
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#475569" }}>
                    مسؤول عن:
                  </div>
                  <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.8, marginTop: 4 }}>
                    {row.responsibilities || "لم تُحدَّد المهام بعد."}
                  </div>
                  <button
                    style={styles.viewButton}
                    onClick={() => openEdit(row)}
                  >
                    ✏️ تعديل
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
