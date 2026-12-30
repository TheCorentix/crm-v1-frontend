// src/pages/AdminManagementPage.jsx
import { useState, useEffect } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import {
  getUsers,
  createUser,
  createBankAdmin,
  updateUser,
  deleteUser,
  updateUserStatus,
} from "../api/userApi";
import { roleConfig } from "../data/constants";
import { ShieldIcon, BankIcon, UserIcon } from "../components/ui/Icons";

// Valid banks matching backend VALID_BANKS
const BANK_OPTIONS = [
  "HDFC Bank",
  "SBI",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Bank",
  "Bank of Baroda",
  "PNB",
  "Canara Bank",
];

// Role options for regular users — bank_admin excluded (separate endpoint)
const ROLE_OPTIONS = [
  { role: "admin",            name: "Admin",            desc: "Full dashboard clearance" },
  { role: "pre_sales_admin",  name: "Pre-Sales Admin",  desc: "Manage pre-sales pipeline" },
  { role: "pre_sales_user",   name: "Pre-Sales User",   desc: "Read-only intake operator" },
  { role: "post_sales_admin", name: "Post-Sales Admin", desc: "Manage post-sales disbursals" },
];

const emptyUserForm = {
  name:  "",
  email: "",
  pass:  "",
  role:  "pre_sales_admin",
};

const emptyBankForm = {
  name:          "",
  email:         "",
  pass:          "",
  bank_name:     "HDFC Bank",
  employee_id:   "",
  branch:        "",
  manager_email: "",
  manager_phone: "",
};

export default function AdminManagementPage({ showToast }) {
  const [users,      setUsers]      = useState([]);
  const [modal,      setModal]      = useState(null); // "add" | "add_bank" | "edit" | "delete"
  const [editId,     setEditId]     = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form,     setForm]     = useState(emptyUserForm);
  const [bankForm, setBankForm] = useState(emptyBankForm);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      const res  = await getUsers();
      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.results)
        ? res.data.results
        : [];
      setUsers(data);
    } catch (err) {
      console.error("Load users error:", err);
      showToast("❌ Failed to load users", "#ef4444");
    }
  };

  const getApiError = (err, fallback = "Something went wrong") => {
    const detail = err?.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length > 0)
      return detail.map((d) => d?.msg || "Invalid input").join(", ");
    return fallback;
  };

  const validateEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const formatDate = (value) => {
    if (!value) return "—";
    try { return new Date(value).toISOString().slice(0, 10); }
    catch { return "—"; }
  };

  const stats = {
    total:  users.length,
    active: users.filter((u) => String(u.status || "").toLowerCase() === "active").length,
    pre:    users.filter((u) => ["pre_sales_admin", "pre_sales_user"].includes(u.role)).length,
    post:   users.filter((u) => u.role === "post_sales_admin").length,
    bank:   users.filter((u) => u.role === "bank_admin").length,
  };

  const toggleStatus = async (id) => {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    try {
      await updateUserStatus(id, {
        status: String(u.status || "").toLowerCase() === "active" ? "inactive" : "active",
      });
      showToast("✅ Status updated successfully", "#10b981");
      loadUsers();
    } catch (err) {
      showToast(`❌ ${getApiError(err, "Status update failed")}`, "#ef4444");
    }
  };

  const submitAdd = async () => {
    const name     = form.name.trim();
    const email    = form.email.trim();
    const password = form.pass;

    if (!name || !email || !password) {
      showToast("⚠️ Please fill all required fields", "#f59e0b"); return;
    }
    if (!validateEmail(email)) {
      showToast("⚠️ Please enter a valid work email", "#f59e0b"); return;
    }
    if (password.length < 8) {
      showToast("⚠️ Password must be at least 8 characters", "#f59e0b"); return;
    }

    try {
      setSubmitting(true);
      await createUser({ name, email, password, role: form.role });
      showToast("✅ User created successfully", "#10b981");
      await loadUsers();
      setModal(null);
      setForm(emptyUserForm);
    } catch (err) {
      showToast(`❌ ${getApiError(err, "Failed to create user")}`, "#ef4444");
    } finally {
      setSubmitting(false);
    }
  };

  const submitAddBank = async () => {
    const name        = bankForm.name.trim();
    const email       = bankForm.email.trim();
    const password    = bankForm.pass;
    const employee_id = bankForm.employee_id.trim();
    const branch      = bankForm.branch.trim();

    if (!name || !email || !password || !employee_id || !branch) {
      showToast("⚠️ Please fill all required fields", "#f59e0b"); return;
    }
    if (!validateEmail(email)) {
      showToast("⚠️ Please enter a valid email", "#f59e0b"); return;
    }
    if (password.length < 8) {
      showToast("⚠️ Password must be at least 8 characters", "#f59e0b"); return;
    }
    if (bankForm.manager_email && !validateEmail(bankForm.manager_email)) {
      showToast("⚠️ Manager email is invalid", "#f59e0b"); return;
    }

    try {
      setSubmitting(true);
      await createBankAdmin({
        name,
        email,
        password,
        bank_name:     bankForm.bank_name,
        employee_id,
        branch,
        manager_email: bankForm.manager_email.trim() || undefined,
        manager_phone: bankForm.manager_phone.trim() || undefined,
      });
      showToast("✅ Bank underwriter account created", "#10b981");
      await loadUsers();
      setModal(null);
      setBankForm(emptyBankForm);
    } catch (err) {
      showToast(`❌ ${getApiError(err, "Failed to create bank admin")}`, "#ef4444");
    } finally {
      setSubmitting(false);
    }
  };

  const submitEdit = async () => {
    const name  = form.name.trim();
    const email = form.email.trim();

    if (!name || !email) {
      showToast("⚠️ Name and email are required", "#f59e0b"); return;
    }
    if (!validateEmail(email)) {
      showToast("⚠️ Please enter a valid email", "#f59e0b"); return;
    }

    const editingUser = users.find((u) => u.id === editId);

    const payload =
      editingUser?.role === "bank_admin"
        ? { name, email }
        : { name, email, role: form.role };

    try {
      setSubmitting(true);
      await updateUser(editId, payload);
      showToast("✅ User credentials updated", "#10b981");
      await loadUsers();
      setModal(null);
    } catch (err) {
      showToast(`❌ ${getApiError(err, "Update failed")}`, "#ef4444");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteUserHandler = async () => {
    try {
      setSubmitting(true);
      await deleteUser(editId);
      showToast("🗑 Member credentials revoked", "#ef4444");
      await loadUsers();
      setModal(null);
    } catch (err) {
      showToast(`❌ ${getApiError(err, "Delete failed")}`, "#ef4444");
    } finally {
      setSubmitting(false);
    }
  };

  const openAdd     = () => { setEditId(null); setForm(emptyUserForm);  setModal("add"); };
  const openAddBank = () => { setEditId(null); setBankForm(emptyBankForm); setModal("add_bank"); };

  const openEdit = (id) => {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    setEditId(id);
    setForm({ name: u.name || "", email: u.email || "", pass: "", role: u.role || "pre_sales_admin" });
    setModal("edit");
  };

  const openDelete = (id) => { setEditId(id); setModal("delete"); };

  const editingUser = users.find((u) => u.id === editId);

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {/* ── KPI Row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Members" val={stats.total}  color="#f59e0b" progress={100} />
        <KpiCard label="Active Status" val={stats.active} color="#10b981" progress={stats.total ? Math.round((stats.active / stats.total) * 100) : 0} />
        <KpiCard label="Pre-Sales"     val={stats.pre}    color="#06b6d4" />
        <KpiCard label="Post-Sales"    val={stats.post}   color="#84cc16" />
        <KpiCard label="Bank Admins"   val={stats.bank}   color="#38bdf8" />
      </div>

      {/* ── Header + Action Buttons ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#f8fafc", letterSpacing: -0.3 }}>
            System Access Directory
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
            {users.length} enrolled accounts · <span style={{ color: "#34d399", fontWeight: 600 }}>{stats.active} currently active</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={openAdd} style={addUserBtn}>
            + Add Staff User
          </button>
          <button onClick={openAddBank} style={addBankBtn}>
            + Add Bank Admin
          </button>
        </div>
      </div>

      {/* ── User Cards Grid ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {users.map((u) => {
          const rc       = roleConfig?.[u.role] || {};
          const isActive = String(u.status || "").toLowerCase() === "active";
          const isBank   = u.role === "bank_admin";

          return (
            <div key={u.id} style={cardStyle}>
              {/* Status Indicator */}
              <div
                style={{
                  position: "absolute", top: 18, right: 18,
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                <div
                  style={{
                    width: 7, height: 7, borderRadius: "50%",
                    background: isActive ? "#34d399" : "#64748b",
                    boxShadow: isActive ? "0 0 8px #34d399" : "none",
                  }}
                />
                <span style={{ fontSize: 10, fontFamily: "'DM Mono', monospace", color: isActive ? "#34d399" : "#64748b", textTransform: "uppercase" }}>
                  {isActive ? "Active" : "Disabled"}
                </span>
              </div>

              <div style={{ paddingRight: 60 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#f8fafc", marginBottom: 2 }}>
                  {u.name}
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12 }}>
                  {u.email}
                </div>
              </div>

              <div
                style={{
                  display: "inline-block",
                  padding: "3px 10px",
                  borderRadius: 999,
                  fontSize: 10,
                  fontFamily: "'DM Mono', monospace",
                  fontWeight: 600,
                  color: rc.color || "#94a3b8",
                  background: rc.bg || "rgba(255, 255, 255, 0.05)",
                  border: `1px solid ${rc.border || "rgba(255, 255, 255, 0.1)"}`,
                  marginBottom: 14,
                }}
              >
                {rc.label || u.role?.replace(/_/g, " ")}
              </div>

              {/* Bank Admin Extra Badges */}
              {isBank && (u.bank_name || u.employee_id || u.branch) && (
                <div
                  style={{
                    fontSize: 11,
                    color: "#38bdf8",
                    lineHeight: 1.6,
                    marginBottom: 12,
                    background: "rgba(14, 165, 233, 0.08)",
                    border: "1px solid rgba(14, 165, 233, 0.2)",
                    borderRadius: 10,
                    padding: "8px 12px",
                  }}
                >
                  {u.bank_name   && <div style={{ fontWeight: 700 }}>🏦 {u.bank_name}</div>}
                  {u.employee_id && <div>ID: <span style={{ fontFamily: "'DM Mono', monospace" }}>{u.employee_id}</span></div>}
                  {u.branch      && <div>Branch: {u.branch}</div>}
                </div>
              )}

              <div
                style={{
                  fontSize: 11,
                  color: "#64748b",
                  lineHeight: 1.6,
                  fontFamily: "'DM Mono', monospace",
                  borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                  paddingBottom: 12,
                  marginBottom: 14,
                }}
              >
                Created: {formatDate(u.created_at)}<br />
                Last Session: {formatDate(u.last_login)}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => openEdit(u.id)} style={secondaryBtn}>Edit</button>
                <button
                  onClick={() => toggleStatus(u.id)}
                  style={{
                    ...actionBtn,
                    background: isActive ? "rgba(245, 158, 11, 0.12)" : "rgba(16, 185, 129, 0.12)",
                    color:      isActive ? "#fbbf24" : "#34d399",
                    border:     isActive ? "1px solid rgba(245, 158, 11, 0.3)" : "1px solid rgba(16, 185, 129, 0.3)",
                  }}
                >
                  {isActive ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => openDelete(u.id)} style={deleteBtn}>Revoke</button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Delete Modal ── */}
      {modal === "delete" && (
        <Modal onClose={() => setModal(null)}>
          <div style={modalWrap}>
            <h3 style={modalTitle}>Revoke Staff Access</h3>
            <p style={modalText}>Are you certain you wish to revoke credentials for <b>{editingUser?.name}</b>? This action will disable all session access immediately.</p>
            <div style={modalActions}>
              <button onClick={() => setModal(null)} disabled={submitting} style={cancelBtn}>Cancel</button>
              <button onClick={deleteUserHandler} disabled={submitting} style={dangerBtn}>
                {submitting ? "Revoking..." : "Confirm Revocation"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Add Regular User Modal ── */}
      {modal === "add" && (
        <Modal onClose={() => setModal(null)}>
          <div style={modalWrap}>
            <h3 style={modalTitle}>Enroll Team Member</h3>
            <p style={{ ...modalText, marginBottom: 8 }}>Provision an internal operational account for pre-sales or post-sales staff.</p>

            <input placeholder="Full Name *" value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} style={inputStyle} />
            <input placeholder="Work Email Address *" value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} style={inputStyle} />
            <input placeholder="Password (min 8 characters) *" type="password" value={form.pass}
              onChange={(e) => setForm((p) => ({ ...p, pass: e.target.value }))} style={inputStyle} />

            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} style={inputStyle}>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.role} value={r.role}>{r.name} — {r.desc}</option>
              ))}
            </select>

            <div style={modalActions}>
              <button onClick={() => setModal(null)} disabled={submitting} style={cancelBtn}>Cancel</button>
              <button onClick={submitAdd} disabled={submitting} style={primaryBtn}>
                {submitting ? "Creating..." : "Create User Account →"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Add Bank Admin Modal ── */}
      {modal === "add_bank" && (
        <Modal onClose={() => setModal(null)}>
          <div style={{ ...modalWrap, minWidth: 420 }}>
            <h3 style={modalTitle}>Register Bank Underwriter</h3>
            <p style={{ ...modalText, marginBottom: 8 }}>
              Provision an external banking underwriter portal account with designated institution permissions.
            </p>

            <div style={sectionLabel}>Account Credentials</div>
            <input placeholder="Underwriter Full Name *" value={bankForm.name}
              onChange={(e) => setBankForm((p) => ({ ...p, name: e.target.value }))} style={inputStyle} />
            <input placeholder="Institutional Email *" value={bankForm.email}
              onChange={(e) => setBankForm((p) => ({ ...p, email: e.target.value }))} style={inputStyle} />
            <input placeholder="Temporary Password (min 8 chars) *" type="password" value={bankForm.pass}
              onChange={(e) => setBankForm((p) => ({ ...p, pass: e.target.value }))} style={inputStyle} />

            <div style={sectionLabel}>Partner Institution Mapping</div>
            <select value={bankForm.bank_name}
              onChange={(e) => setBankForm((p) => ({ ...p, bank_name: e.target.value }))} style={inputStyle}>
              {BANK_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <input placeholder="Employee ID * (e.g. HDFC-8921)" value={bankForm.employee_id}
              onChange={(e) => setBankForm((p) => ({ ...p, employee_id: e.target.value }))} style={inputStyle} />
            <input placeholder="Assigned Branch Location *" value={bankForm.branch}
              onChange={(e) => setBankForm((p) => ({ ...p, branch: e.target.value }))} style={inputStyle} />

            <div style={sectionLabel}>Branch Manager Contact (Optional)</div>
            <input placeholder="Branch Manager Email" value={bankForm.manager_email}
              onChange={(e) => setBankForm((p) => ({ ...p, manager_email: e.target.value }))} style={inputStyle} />
            <input placeholder="Branch Manager Phone" value={bankForm.manager_phone}
              onChange={(e) => setBankForm((p) => ({ ...p, manager_phone: e.target.value }))} style={inputStyle} />

            <div style={modalActions}>
              <button onClick={() => setModal(null)} disabled={submitting} style={cancelBtn}>Cancel</button>
              <button onClick={submitAddBank} disabled={submitting} style={bankPrimaryBtn}>
                {submitting ? "Registering..." : "Register Underwriter →"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Edit Modal ── */}
      {modal === "edit" && (
        <Modal onClose={() => setModal(null)}>
          <div style={modalWrap}>
            <h3 style={modalTitle}>Update Staff Details</h3>

            {editingUser?.role === "bank_admin" && (
              <div style={{ fontSize: 11, color: "#38bdf8", background: "rgba(14, 165, 233, 0.1)",
                border: "1px solid rgba(14, 165, 233, 0.25)", borderRadius: 8, padding: "8px 12px", marginBottom: 6 }}>
                Underwriter role is institution-bound. Only primary name and email can be modified here.
              </div>
            )}

            <input placeholder="Full Name *" value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} style={inputStyle} />
            <input placeholder="Work Email *" value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} style={inputStyle} />

            {editingUser?.role !== "bank_admin" && (
              <select value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} style={inputStyle}>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.role} value={r.role}>{r.name}</option>
                ))}
              </select>
            )}

            <div style={modalActions}>
              <button onClick={() => setModal(null)} disabled={submitting} style={cancelBtn}>Cancel</button>
              <button onClick={submitEdit} disabled={submitting} style={primaryBtn}>
                {submitting ? "Saving..." : "Save Modifications"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────
const cardStyle = {
  background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  borderRadius: 16,
  padding: 20,
  position: "relative",
  boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
  transition: "all 0.15s ease",
};

const roleBadge = {
  display: "inline-block",
  padding: "3px 10px",
  borderRadius: 999,
  fontSize: 10,
  color: "#94a3b8",
  background: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  marginBottom: 14,
  fontFamily: "'DM Mono', monospace",
  fontWeight: 600,
};

const actionBtn = {
  padding: "7px 14px",
  borderRadius: 8,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "inherit",
  transition: "all 0.15s ease",
};

const secondaryBtn = {
  ...actionBtn,
  background: "#131e33",
  color: "#cbd5e1",
  border: "1px solid rgba(255, 255, 255, 0.1)",
};

const deleteBtn = {
  ...actionBtn,
  background: "rgba(239, 68, 68, 0.12)",
  color: "#f87171",
  border: "1px solid rgba(239, 68, 68, 0.3)",
};

const addUserBtn = {
  background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
  border: "none",
  padding: "9px 18px",
  borderRadius: 10,
  fontWeight: 700,
  cursor: "pointer",
  color: "#ffffff",
  fontSize: 13,
  boxShadow: "0 4px 14px rgba(245, 158, 11, 0.3)",
};

const addBankBtn = {
  background: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
  border: "none",
  padding: "9px 18px",
  borderRadius: 10,
  fontWeight: 700,
  cursor: "pointer",
  color: "#ffffff",
  fontSize: 13,
  boxShadow: "0 4px 14px rgba(14, 165, 233, 0.3)",
};

const modalWrap = {
  minWidth: 360,
  display: "flex",
  flexDirection: "column",
  gap: 12,
};

const modalTitle = {
  fontSize: 20,
  fontWeight: 800,
  color: "#f8fafc",
  margin: 0,
};

const modalText = {
  fontSize: 13,
  color: "#94a3b8",
  margin: 0,
};

const sectionLabel = {
  fontSize: 10,
  fontWeight: 700,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  fontFamily: "'DM Mono', monospace",
  marginTop: 6,
};

const inputStyle = {
  width: "100%",
  background: "#0a1324",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: 10,
  padding: "11px 14px",
  fontSize: 13,
  color: "#f8fafc",
  outline: "none",
  boxSizing: "border-box",
  fontFamily: "inherit",
};

const modalActions = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 10,
  marginTop: 10,
};

const cancelBtn = {
  padding: "9px 16px",
  borderRadius: 8,
  border: "1px solid rgba(255, 255, 255, 0.12)",
  background: "transparent",
  color: "#94a3b8",
  fontWeight: 600,
  cursor: "pointer",
};

const primaryBtn = {
  padding: "9px 18px",
  borderRadius: 8,
  border: "none",
  background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const bankPrimaryBtn = {
  padding: "9px 18px",
  borderRadius: 8,
  border: "none",
  background: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const dangerBtn = {
  padding: "9px 18px",
  borderRadius: 8,
  border: "none",
  background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};
