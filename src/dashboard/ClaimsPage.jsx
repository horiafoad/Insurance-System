import React, { useMemo, useState } from "react";
import { styles } from "./styles";
import { EMPLOYEE_NAMES } from "./employees";
import { ClaimStat, EmptyState } from "./ui";

const formatAmount = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/**
 * حالات المطالبات ثلاث فقط (باستخدام الحالات الموجودة في قاعدة البيانات):
 * «لم يسدد» / «جاري السداد» / «خالي الطرف».
 * أي قيمة قديمة أخرى أو فارغة تُعرض كـ«لم يسدد» ولا تُحذف من قاعدة البيانات.
 */
export function normalizeClaimPaymentStatus(claim) {
  const raw = String(claim?.payment_status || "").trim();
  if (raw === "بدون وجه حق" || raw === "بدون وجة حق") return "بدون وجه حق";
  if (raw === "جاري السداد") return "جاري السداد";
  if (["خالي الطرف", "مكتمل", "تم السداد"].includes(raw)) {
    return "خالي الطرف";
  }
  return "لم يسدد";
}

const actionButtonStyle = {
  padding: "4px 8px",
  fontSize: "12px",
  whiteSpace: "nowrap",
};

/* رأس جدول ثابت (Freeze) — يبقى ظاهرًا أثناء التمرير داخل الجدول. */
const stickyTh = {
  ...styles.th,
  position: "sticky",
  top: 0,
  zIndex: 3,
  boxShadow: "inset 0 -1px 0 #E2E8F0",
};

export default function ClaimsPage({
  claims,
  allClaims,
  sheets,
  search,
  setSearch,
  sheetFilter,
  setSheetFilter,
  loading,
  error,
  onAddManual,
  onDeleteClaim,
  onUpdateClaim,
  onDeleteAllClaims,
  onStartPayment,
  onPayInstallment,
  onSettleClaim,
  onOpenDetails,
  onAttachPdf,
  canManage = false,
}) {
  const [editingClaim, setEditingClaim] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [editFormData, setEditFormData] = useState({
    sheet_name: "",
    data: {},
  });
  const [showClearAll, setShowClearAll] = useState(false);
  const [clearing, setClearing] = useState(false);

  const columns = useMemo(() => {
    const result = [];

    allClaims.forEach((claim) => {
      Object.keys(claim.data || {}).forEach((key) => {
        if (!result.includes(key)) {
          result.push(key);
        }
      });
    });

    return result.filter(
      (key) =>
        key !== "م" &&
        key !== "رقم المطالبة" &&
        key !== "حالة السداد"
    );
  }, [allClaims]);

  const total = allClaims.length;
  const stats = useMemo(() => {
    const pending = allClaims.filter(
      (claim) => normalizeClaimPaymentStatus(claim) === "لم يسدد"
    ).length;
    const inProgress = allClaims.filter(
      (claim) => normalizeClaimPaymentStatus(claim) === "جاري السداد"
    ).length;
    const completed = allClaims.filter(
      (claim) => normalizeClaimPaymentStatus(claim) === "خالي الطرف"
    ).length;

    return {
      pending,
      inProgress,
      completed,
      completedRate: total ? Math.round((completed / total) * 100) : 0,
    };
  }, [allClaims, total]);

  const currentSheetCount =
    sheetFilter === "all"
      ? total
      : allClaims.filter((item) => item.sheet_name === sheetFilter).length;

  const tabs = useMemo(() => {
    const count = (status) =>
      claims.filter((claim) => normalizeClaimPaymentStatus(claim) === status)
        .length;
    return [
      { id: "all", label: "كل المطالبات", count: claims.length },
      { id: "unpaid", label: "لم يسدد", count: count("لم يسدد") },
      { id: "in_progress", label: "جاري السداد", count: count("جاري السداد") },
      { id: "settled", label: "خالي الطرف", count: count("خالي الطرف") },
      {
        id: "no_fault",
        label: "بدون وجه حق",
        count: count("بدون وجه حق"),
      },
    ];
  }, [claims]);

  const visibleClaims = useMemo(() => {
    if (activeTab === "all") return claims;
    const status =
      activeTab === "in_progress"
        ? "جاري السداد"
        : activeTab === "settled"
          ? "خالي الطرف"
          : activeTab === "no_fault"
            ? "بدون وجه حق"
            : "لم يسدد";
    return claims.filter(
      (claim) => normalizeClaimPaymentStatus(claim) === status
    );
  }, [claims, activeTab]);

  const handleOpenEdit = (claim) => {
    setEditingClaim(claim);
    setEditFormData({
      sheet_name: claim.sheet_name || "",
      data: { ...(claim.data || {}) },
      assigned_to: claim.assigned_to || "",
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingClaim) return;
    if (onUpdateClaim) {
      onUpdateClaim(
        editingClaim.id,
        editFormData.data,
        editFormData.sheet_name,
        editFormData.assigned_to
      );
    }
    setEditingClaim(null);
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await onDeleteAllClaims?.();
      setShowClearAll(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div>
      <div style={styles.card}>
        <div style={styles.claimsHeader} className="claims-header">
          <div>
            <h2 style={styles.cardTitle}>📋 قسم المطالبات</h2>
            <p style={styles.cardSub}>إضافة وتعديل وحذف المطالبات</p>
          </div>

          <div style={styles.claimHeaderButtons}>
            {canManage && total > 0 && (
              <button
                style={styles.clearAllClaimsButton}
                onClick={() => setShowClearAll(true)}
                title="حذف كل المطالبات من قاعدة البيانات"
              >
                🗑️ حذف كل المطالبات
              </button>
            )}

            <button style={styles.manualClaimButton} onClick={onAddManual}>
              ＋ إضافة مطالبة
            </button>
          </div>
        </div>

        {loading && (
          <div style={styles.infoBox}>جاري قراءة وحفظ البيانات...</div>
        )}

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={styles.claimStats}>
          <ClaimStat title="إجمالي السجلات" value={total} icon="📋" />
          <ClaimStat title="قيد المراجعة" value={stats.pending} icon="⏳" />
          <ClaimStat title="جاري التنفيذ" value={stats.inProgress} icon="🔄" />
          <ClaimStat title="مكتمل" value={stats.completed} icon="✅" />
          <ClaimStat title="نسبة الإنجاز" value={`${stats.completedRate}%`} icon="�" />

          {sheets.map((sheet) => (
            <ClaimStat
              key={sheet.name}
              title={sheet.name}
              value={sheet.count}
              icon="📊"
            />
          ))}
        </div>

        {sheets.length > 0 && (
          <>
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 12,
              }}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    border:
                      activeTab === tab.id
                        ? "1px solid #2563EB"
                        : "1px solid #E2E8F0",
                    background: activeTab === tab.id ? "#EFF6FF" : "#fff",
                    color: activeTab === tab.id ? "#1D4ED8" : "#475569",
                    borderRadius: 9,
                    padding: "7px 13px",
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            <div className="service-filter-bar" style={styles.filterRow}>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="🔎 بحث بالاسم أو رقم المطالبة أو أي بيان"
                style={styles.claimSearch}
              />

              <select
                value={sheetFilter}
                onChange={(e) => setSheetFilter(e.target.value)}
                style={styles.claimSelect}
              >
                <option value="all">كل التصنيفات</option>
                {sheets.map((sheet) => (
                  <option key={sheet.name} value={sheet.name}>
                    {sheet.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.resultText}>
              عدد النتائج الحالية: <strong>{visibleClaims.length}</strong> من{" "}
              <strong>{currentSheetCount}</strong>
            </div>

            {visibleClaims.length > 0 && (
              <div className="mobile-hscroll" style={styles.claimTableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={stickyTh}>رقم المطالبة</th>
                      <th style={stickyTh}>المسؤول</th>
                      {canManage && <th style={stickyTh}>حالة السداد</th>}
                      {canManage && <th style={stickyTh}>المتبقي</th>}
                      {columns.map((column) => (
                        <th key={column} style={stickyTh}>
                          {column}
                        </th>
                      ))}
                      {canManage && <th style={stickyTh}>إجراءات المدير</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleClaims.slice(0, 300).map((claim) => (
                      <tr key={claim.id} style={styles.tr}>
                        <td style={styles.td}>
                          <span
                            dir="ltr"
                            style={{
                              background: "#EEF2FF",
                              color: "#3730A3",
                              padding: "3px 10px",
                              borderRadius: "8px",
                              fontSize: "12px",
                              fontWeight: "800",
                            }}
                          >
                            {claim.claim_number ?? "—"}
                          </span>
                        </td>
                        <td style={styles.td}>{claim.assigned_to || "—"}</td>
                        {canManage && (
                          <td style={styles.td}>
                            <span
                              style={{
                                background:
                                  normalizeClaimPaymentStatus(claim) ===
                                  "خالي الطرف"
                                    ? "#DCFCE7"
                                    : normalizeClaimPaymentStatus(claim) ===
                                        "بدون وجه حق"
                                      ? "#EDE9FE"
                                      : normalizeClaimPaymentStatus(claim) ===
                                          "جاري السداد"
                                        ? "#FEF3C7"
                                        : "#F1F5F9",
                                color:
                                  normalizeClaimPaymentStatus(claim) ===
                                  "خالي الطرف"
                                    ? "#166534"
                                    : normalizeClaimPaymentStatus(claim) ===
                                        "بدون وجه حق"
                                      ? "#5B21B6"
                                      : normalizeClaimPaymentStatus(claim) ===
                                          "جاري السداد"
                                        ? "#92400E"
                                        : "#334155",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: "700",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {normalizeClaimPaymentStatus(claim)}
                            </span>
                          </td>
                        )}
                        {canManage && (
                          <td style={styles.td}>
                            {formatAmount(claim.remaining_amount)}
                          </td>
                        )}
                        {columns.map((column) => (
                          <td key={column} style={styles.td}>
                            {String(claim.data?.[column] ?? "")}
                          </td>
                        ))}
                        {canManage && (
                          <td style={styles.td}>
                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                flexWrap: "wrap",
                                minWidth: 210,
                              }}
                            >
                              {onOpenDetails && (
                                <button
                                  style={{
                                    ...styles.viewButton,
                                    background: claim.pdf_url ? "#DCFCE7" : "#F8FAFC",
                                    color: claim.pdf_url ? "#166534" : "#334155",
                                    borderColor: claim.pdf_url ? "#A7F3D0" : "#E2E8F0",
                                    ...actionButtonStyle,
                                  }}
                                  onClick={() => onOpenDetails(claim)}
                                  title="تفاصيل المطالبة والأقساط ومرفق PDF"
                                >
                                  {claim.pdf_url ? "📄 PDF/تفاصيل" : "🧾 تفاصيل"}
                                </button>
                              )}
                              {onAttachPdf && (
                                <label
                                  style={{
                                    ...styles.viewButton,
                                    background: claim.pdf_url ? "#FEF3C7" : "#F5F3FF",
                                    color: claim.pdf_url ? "#92400E" : "#6D28D9",
                                    borderColor: claim.pdf_url ? "#FDE68A" : "#DDD6FE",
                                    ...actionButtonStyle,
                                    cursor: "pointer",
                                  }}
                                  title="رفع أو استبدال PDF للمطالبة"
                                >
                                  📎 {claim.pdf_url ? "تغيير PDF" : "رفع PDF"}
                                  <input
                                    type="file"
                                    accept="application/pdf"
                                    style={{ display: "none" }}
                                    onChange={async (event) => {
                                      const file = event.target.files?.[0];
                                      event.target.value = "";
                                      if (!file) return;
                                      try {
                                        await onAttachPdf(claim, file);
                                      } catch (err) {
                                        alert("تعذر رفع الملف: " + (err?.message || err));
                                      }
                                    }}
                                  />
                                </label>
                              )}
                              {claim.payment_status !== "خالي الطرف" &&
                                claim.payment_status !== "جاري السداد" &&
                                onStartPayment && (
                                  <button
                                    style={{
                                      ...styles.viewButton,
                                      background: "#EFF6FF",
                                      color: "#1D4ED8",
                                      borderColor: "#BFDBFE",
                                      ...actionButtonStyle,
                                    }}
                                    onClick={() => onStartPayment(claim)}
                                    title="بدء سداد المطالبة"
                                  >
                                    ▶️ بدء السداد
                                  </button>
                                )}

                              {claim.payment_status === "جاري السداد" &&
                                onPayInstallment && (
                                  <button
                                    style={{
                                      ...styles.viewButton,
                                      background: "#ECFDF5",
                                      color: "#047857",
                                      borderColor: "#A7F3D0",
                                      ...actionButtonStyle,
                                    }}
                                    onClick={() => onPayInstallment(claim)}
                                    title="تسديد قسط"
                                  >
                                    💵 تسديد قسط
                                  </button>
                                )}

                              {claim.payment_status !== "خالي الطرف" &&
                                onSettleClaim && (
                                  <button
                                    style={{
                                      ...styles.viewButton,
                                      background: "#F5F3FF",
                                      color: "#6D28D9",
                                      borderColor: "#DDD6FE",
                                      ...actionButtonStyle,
                                    }}
                                    onClick={() => onSettleClaim(claim)}
                                    title="تسوية المطالبة"
                                  >
                                    🤝 تسوية
                                  </button>
                                )}

                              <button
                                style={{
                                  ...styles.viewButton,
                                  background: "#FEF3C7",
                                  color: "#92400E",
                                  borderColor: "#FDE68A",
                                  ...actionButtonStyle,
                                }}
                                onClick={() => handleOpenEdit(claim)}
                                title="تعديل المطالبة"
                              >
                                ✏️ تعديل
                              </button>
                              {onDeleteClaim && (
                                <button
                                  style={{
                                    ...styles.deleteButton,
                                    ...actionButtonStyle,
                                  }}
                                  onClick={() => onDeleteClaim(claim.id)}
                                  title="حذف المطالبة"
                                >
                                  🗑️ حذف
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {visibleClaims.length > 300 && (
                  <div style={styles.infoBox}>
                    يتم عرض أول 300 سجل في الشاشة فقط.
                  </div>
                )}
              </div>
            )}

            {visibleClaims.length === 0 && (
              <EmptyState text="لا توجد بيانات مطابقة للبحث." />
            )}
          </>
        )}

        {!sheets.length && !loading && (
          <div style={styles.emptyClaims}>
            <div style={styles.emptyIcon}>📋</div>
            <h3>لا توجد مطالبات حتى الآن</h3>
            <p>يمكنك إضافة مطالبة يدويًا.</p>
            <div style={styles.emptyClaimButtons}>
              <button
                style={styles.manualClaimButtonLarge}
                onClick={onAddManual}
              >
                ＋ إضافة مطالبة يدويًا
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal تأكيد حذف كل المطالبات */}
      {showClearAll && (
        <div
          style={styles.modalOverlay}
          onClick={() => !clearing && setShowClearAll(false)}
        >
          <div
            style={{ ...styles.loginBox, width: "min(520px, 95%)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              style={styles.closeButton}
              onClick={() => setShowClearAll(false)}
              disabled={clearing}
            >
              ×
            </button>

            <div style={{ fontSize: "38px", marginBottom: "8px" }}>🗑️</div>

            <h3 style={styles.loginTitle}>حذف كل المطالبات</h3>

            <p style={{ fontSize: "14px", lineHeight: 1.8, textAlign: "right" }}>
              سيتم حذف <strong>{total}</strong> سجل مطالبة من قاعدة البيانات
              نهائيًا، وهي موزعة على <strong>{sheets.length}</strong> تصنيف (شيت).
              <br />
              <span style={{ color: "#B91C1C", fontWeight: 700 }}>
                لن يتم حذف بند «المطالبات» من القائمة، ولا التصنيفات، ولا أي بند آخر.
              </span>
              <br />
              بعد الحذف يمكنك إضافة المطالبات يدويًا من زر «＋ إضافة مطالبة».
            </p>

            <div
              style={{
                marginTop: "20px",
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => setShowClearAll(false)}
                disabled={clearing}
              >
                إلغاء
              </button>
              <button
                type="button"
                style={{
                  ...styles.primaryButton,
                  background: "#DC2626",
                }}
                onClick={handleClearAll}
                disabled={clearing}
              >
                {clearing ? "جاري الحذف..." : "🗑️ تأكيد حذف كل المطالبات"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal تعديل المطالبة */}
      {editingClaim && (
        <div
          style={styles.modalOverlay}
          onClick={() => setEditingClaim(null)}
        >
          <div
            style={{ ...styles.loginBox, width: "min(600px, 95%)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              style={styles.closeButton}
              onClick={() => setEditingClaim(null)}
            >
              ×
            </button>

            <div style={{ fontSize: "38px", marginBottom: "8px" }}>✏️</div>

            <h3 style={styles.loginTitle}>تعديل بيانات المطالبة</h3>

            <form onSubmit={handleSaveEdit}>
              <div style={{ marginBottom: "12px", textAlign: "right" }}>
                <label style={{ fontSize: "13px", fontWeight: "600", marginBottom: "4px", display: "block" }}>
                  التصنيف / اسم الشيت
                </label>
                <input
                  type="text"
                  value={editFormData.sheet_name}
                  onChange={(e) =>
                    setEditFormData((prev) => ({
                      ...prev,
                      sheet_name: e.target.value,
                    }))
                  }
                  style={styles.input}
                  required
                />
              </div>

              <div style={{ marginBottom: "12px", textAlign: "right" }}>
                <label style={{ fontSize: "13px", fontWeight: "600", marginBottom: "4px", display: "block" }}>
                  الموظف المسؤول
                </label>
                <select
                  value={editFormData.assigned_to || ""}
                  onChange={(e) =>
                    setEditFormData((prev) => ({
                      ...prev,
                      assigned_to: e.target.value,
                    }))
                  }
                  style={styles.input}
                >
                  <option value="">بدون تحديد</option>
                  {EMPLOYEE_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ maxHeight: "320px", overflowY: "auto", paddingRight: "4px" }}>
                {Object.keys(editFormData.data || {}).map((key) => (
                  <div key={key} style={{ marginBottom: "10px", textAlign: "right" }}>
                    <label style={{ fontSize: "12px", fontWeight: "600", marginBottom: "4px", display: "block", color: "#475569" }}>
                      {key}
                    </label>
                    <input
                      type="text"
                      value={editFormData.data[key] ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditFormData((prev) => ({
                          ...prev,
                          data: {
                            ...prev.data,
                            [key]: val,
                          },
                        }));
                      }}
                      style={{ ...styles.input, marginBottom: 0 }}
                    />
                  </div>
                ))}
              </div>

              <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={() => setEditingClaim(null)}
                >
                  إلغاء
                </button>
                <button type="submit" style={styles.primaryButton}>
                  💾 حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
