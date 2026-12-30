// src/pages/ReportsPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { BarChartIcon, DownloadIcon, PlusIcon, TrashIcon } from "../components/ui/Icons";
import {
  getSalesReport,
  getEmployeeReport,
  getCustomerReport,
  getLoansReport,
  getReportPermittedFields,
  getCustomReports,
  createCustomReport,
  deleteCustomReport,
  runCustomReport,
  exportCustomReport,
} from "../api/enterpriseApi";
import { downloadBlob, fmtAmount } from "../utils/formatters";

export default function ReportsPage({ user, showToast }) {
  const [subTab, setSubTab] = useState("sales");
  const [period, setPeriod] = useState("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Custom Report Builder
  const [fieldsMap, setFieldsMap] = useState({});
  const [savedReports, setSavedReports] = useState([]);
  const [runResult, setRunResult] = useState(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderForm, setBuilderForm] = useState({
    name: "",
    description: "",
    report_type: "leads",
    selected_fields: ["loan_id", "name", "stage", "amount"],
    grouping: "stage",
    is_shared: true,
  });

  const canExport = ["super_admin", "admin", "pre_sales_admin", "post_sales_admin"].includes(user?.role);

  const loadStandard = async () => {
    try {
      setLoading(true);
      const params = {
        period,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        format: "json",
      };
      if (subTab === "sales") setReportData((await getSalesReport(params)).data);
      else if (subTab === "employee") setReportData((await getEmployeeReport(params)).data);
      else if (subTab === "customers") setReportData((await getCustomerReport(params)).data);
      else if (subTab === "loans") setReportData((await getLoansReport(params)).data);
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to load report", "#ef4444");
    } finally {
      setLoading(false);
    }
  };

  const loadCustom = async () => {
    try {
      setLoading(true);
      const [fRes, sRes] = await Promise.all([
        getReportPermittedFields(),
        getCustomReports(),
      ]);
      setFieldsMap(fRes.data || {});
      setSavedReports(Array.isArray(sRes.data) ? sRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === "custom") loadCustom();
    else loadStandard();
  }, [subTab, period, startDate, endDate]);

  const handleExport = async (fmt) => {
    try {
      const params = { period, start_date: startDate || undefined, end_date: endDate || undefined, format: fmt };
      const fn = subTab === "sales" ? getSalesReport : subTab === "employee" ? getEmployeeReport : subTab === "customers" ? getCustomerReport : getLoansReport;
      const res = await fn(params);
      downloadBlob(res.data, `${subTab}_report.${fmt}`);
    } catch {
      showToast?.("Export failed (for XLSX ensure openpyxl is installed)", "#ef4444");
    }
  };

  const toggleField = (field) => {
    setBuilderForm((f) => {
      const exists = f.selected_fields.includes(field);
      const next = exists ? f.selected_fields.filter((x) => x !== field) : [...f.selected_fields, field];
      return { ...f, selected_fields: next };
    });
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    if (builderForm.selected_fields.length === 0) {
      showToast?.("Select at least one column", "#f59e0b");
      return;
    }
    try {
      await createCustomReport({
        ...builderForm,
        grouping: builderForm.grouping || null,
      });
      showToast?.("Custom report saved", "#10b981");
      setShowBuilder(false);
      loadCustom();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to save custom report", "#ef4444");
    }
  };

  const availableFields = fieldsMap[builderForm.report_type] || [];

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            ["sales", "Sales Analytics"],
            ["employee", "Employee Performance"],
            ["customers", "Customer Analytics"],
            ["loans", "Loan & Bank Report"],
            ["custom", "Custom Report Builder"],
          ].map(([k, lbl]) => (
            <button key={k} className={subTab === k ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab(k)}>
              {lbl}
            </button>
          ))}
        </div>

        {subTab !== "custom" ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input className="crm-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ fontSize: 12 }} />
            <input className="crm-input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ fontSize: 12 }} />
            <select className="crm-input" value={period} onChange={(e) => setPeriod(e.target.value)} style={{ fontSize: 12 }}>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
            {canExport && (
              <>
                <button className="crm-button-secondary" onClick={() => handleExport("csv")}><DownloadIcon size={14} /> CSV</button>
                <button className="crm-button-secondary" onClick={() => handleExport("xlsx")}><DownloadIcon size={14} /> XLSX</button>
              </>
            )}
          </div>
        ) : (
          <button className="crm-button-primary" onClick={() => setShowBuilder(true)}>
            <PlusIcon size={14} /> Build Custom Report
          </button>
        )}
      </div>

      {loading ? (
        <div className="loader"><div className="spinner" /><span>Generating analytics...</span></div>
      ) : subTab === "sales" && reportData ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 20 }}>
            <KpiCard icon={<BarChartIcon size={15} />} label="Leads" val={reportData.leads?.total || 0} sub={`${reportData.leads?.qualified || 0} qualified (${reportData.leads?.conversion_rate || 0}%)`} color="#f59e0b" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Expected Revenue" val={fmtAmount(reportData.opportunities?.expected_revenue)} sub={`${reportData.opportunities?.open || 0} open deals`} color="#0ea5e9" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Won Revenue" val={fmtAmount(reportData.opportunities?.actual_won_revenue)} sub={`Win rate ${reportData.opportunities?.win_rate || 0}%`} color="#10b981" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Avg Deal Aging" val={`${reportData.opportunities?.avg_open_aging_days || 0}d`} color="#8b5cf6" />
          </div>
          <div className="crm-card" style={{ padding: 20 }}>
            <div style={hdr}>Period Breakdown ({period})</div>
            <div className="crm-table-container">
              <table className="crm-table">
                <thead><tr><th>Period</th><th>Opportunities</th><th>Expected Revenue</th><th>Won Revenue</th></tr></thead>
                <tbody>
                  {(reportData.by_period || []).length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>No deals in selected date range.</td></tr>
                  ) : (
                    reportData.by_period.map((r) => (
                      <tr key={r.period}>
                        <td style={{ fontFamily: "'DM Mono', monospace" }}>{r.period}</td>
                        <td>{r.opportunities}</td>
                        <td style={{ fontFamily: "'DM Mono', monospace" }}>{fmtAmount(r.expected_revenue)}</td>
                        <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(r.won_revenue)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : subTab === "employee" && reportData ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={hdr}>Employee Leaderboard ({reportData.total_employees})</div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Employee</th><th>Role</th><th>Leads (Conv%)</th><th>Opps Won</th><th>Revenue</th><th>Tasks / FUs</th></tr></thead>
              <tbody>
                {(reportData.items || []).map((e) => (
                  <tr key={e.user_id}>
                    <td style={{ fontWeight: 700, color: "#f8fafc" }}>{e.name}</td>
                    <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{e.role}</td>
                    <td>{e.leads_assigned} ({e.lead_conversion_rate}%)</td>
                    <td>{e.opportunities_won} / {e.opportunities_created}</td>
                    <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(e.revenue_generated)}</td>
                    <td>{e.tasks_completed} tasks · {e.follow_ups_completed} FUs</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === "customers" && reportData ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={hdr}>Customer Acquisition & Top Revenue ({reportData.total_customers} customers)</div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Customer</th><th>Status</th><th>Won Deals</th><th>Revenue</th></tr></thead>
              <tbody>
                {(reportData.top_customers_by_revenue || []).length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>No Closed Won customer revenue yet.</td></tr>
                ) : (
                  reportData.top_customers_by_revenue.map((c) => (
                    <tr key={c.contact_id}>
                      <td style={{ fontWeight: 700, color: "#f8fafc" }}>{c.name}</td>
                      <td>{c.status}</td>
                      <td>{c.won_deals}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(c.revenue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === "loans" && reportData ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 20 }}>
            <KpiCard icon={<BarChartIcon size={15} />} label="Total Loans" val={reportData.total_loans} color="#0ea5e9" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Requested" val={fmtAmount(reportData.total_requested)} color="#f59e0b" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Approved" val={fmtAmount(reportData.total_approved)} color="#8b5cf6" />
            <KpiCard icon={<BarChartIcon size={15} />} label="Disbursed" val={fmtAmount(reportData.total_disbursed)} color="#10b981" />
          </div>
          <div className="crm-card" style={{ padding: 20 }}>
            <div style={hdr}>Bank-Wise Breakdown</div>
            <div className="crm-table-container">
              <table className="crm-table">
                <thead><tr><th>Bank</th><th>Total Loans</th><th>Disbursed Count</th><th>Disbursed Amount</th></tr></thead>
                <tbody>
                  {(reportData.by_bank || []).map((b) => (
                    <tr key={b.bank_name}>
                      <td style={{ fontWeight: 700 }}>{b.bank_name}</td>
                      <td>{b.count}</td>
                      <td>{b.disbursed_count}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(b.disbursed_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="crm-card" style={{ padding: 20 }}>
            <div style={hdr}>Saved Custom Reports ({savedReports.length})</div>
            <div className="crm-table-container">
              <table className="crm-table">
                <thead><tr><th>Report</th><th>Type</th><th>Fields</th><th>Actions</th></tr></thead>
                <tbody>
                  {savedReports.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>No saved reports yet. Click "Build Custom Report".</td></tr>
                  ) : (
                    savedReports.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 700, color: "#f8fafc" }}>{r.name}</td>
                        <td style={{ fontFamily: "'DM Mono', monospace", color: "#38bdf8" }}>{r.report_type}</td>
                        <td style={{ fontSize: 12 }}>{(r.selected_fields || []).join(", ")}</td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="crm-button-primary" style={{ padding: "4px 10px", fontSize: 11 }} onClick={async () => setRunResult((await runCustomReport(r.id)).data)}>
                              Run
                            </button>
                            <button className="crm-button-secondary" style={{ padding: "4px 10px", fontSize: 11 }} onClick={async () => downloadBlob((await exportCustomReport(r.id, { format: "csv" })).data, `${r.report_type}_custom.csv`)}>
                              CSV
                            </button>
                            <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteCustomReport(r.id); loadCustom(); }}>
                              <TrashIcon size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {runResult && (
            <div className="crm-card" style={{ padding: 20 }}>
              <div style={hdr}>Output: {runResult.name} ({runResult.total_rows} rows)</div>
              <div className="crm-table-container">
                <table className="crm-table">
                  <thead>
                    <tr>{runResult.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {runResult.rows.map((row, idx) => (
                      <tr key={idx}>{runResult.columns.map((c) => <td key={c}>{String(row[c] ?? "—")}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {showBuilder && (
        <Modal onClose={() => setShowBuilder(false)} maxWidth={580}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Custom Report Builder (Whitelist Safe)</h3>
          <form onSubmit={handleCreateCustom} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Report Name *" value={builderForm.name} onChange={(e) => setBuilderForm({ ...builderForm, name: e.target.value })} />
            <select
              className="crm-input"
              value={builderForm.report_type}
              onChange={(e) => {
                const rt = e.target.value;
                const firstThree = (fieldsMap[rt] || []).slice(0, 3);
                setBuilderForm({ ...builderForm, report_type: rt, selected_fields: firstThree, grouping: "" });
              }}
            >
              {Object.keys(fieldsMap).map((rt) => <option key={rt} value={rt}>{rt}</option>)}
            </select>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Permitted Fields:</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {availableFields.map((f) => {
                const active = builderForm.selected_fields.includes(f);
                return (
                  <button
                    type="button"
                    key={f}
                    onClick={() => toggleField(f)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      cursor: "pointer",
                      border: "1px solid",
                      background: active ? "rgba(14,165,233,0.2)" : "rgba(255,255,255,0.03)",
                      borderColor: active ? "#0ea5e9" : "rgba(255,255,255,0.08)",
                      color: active ? "#38bdf8" : "#94a3b8",
                    }}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
            <select className="crm-input" value={builderForm.grouping} onChange={(e) => setBuilderForm({ ...builderForm, grouping: e.target.value })}>
              <option value="">Optional Group By</option>
              {availableFields.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowBuilder(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Report</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

const hdr = {
  fontFamily: "'DM Mono', monospace",
  fontSize: 11,
  letterSpacing: 1.2,
  color: "#94a3b8",
  textTransform: "uppercase",
  fontWeight: 700,
  marginBottom: 14,
};
