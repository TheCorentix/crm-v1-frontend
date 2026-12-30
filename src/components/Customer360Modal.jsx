// src/components/Customer360Modal.jsx
import { useEffect, useState } from "react";
import Modal from "./ui/Modal";
import { getCustomer360 } from "../api/crmWorkspaceApi";
import { fmtAmount, fmtDate, fmtDateTime } from "../utils/formatters";

export default function Customer360Modal({ contactId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [subTab, setSubTab] = useState("overview");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getCustomer360(contactId);
        if (active) setData(res.data);
      } catch (e) {
        if (active) setErr(e?.response?.data?.detail || "Failed to load Customer 360");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [contactId]);

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "deals", label: `Pipeline (${(data?.leads?.length || 0) + (data?.opportunities?.length || 0) + (data?.loans?.length || 0)})` },
    { key: "activity", label: `Tasks & Comms (${(data?.tasks?.length || 0) + (data?.follow_ups?.length || 0) + (data?.communications?.length || 0)})` },
    { key: "timeline", label: `Timeline (${data?.timeline?.length || 0})` },
  ];

  const p = data?.profile || {};
  const acc = data?.account;

  return (
    <Modal onClose={onClose} maxWidth={860}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#38bdf8", textTransform: "uppercase", letterSpacing: 1.4 }}>
            Customer 360° Profile
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#f8fafc", marginTop: 4 }}>
            {loading ? "Loading..." : p.name || "Customer Record"}
          </h2>
          {!loading && !err && (
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>
              {p.contact_id || "—"} · {p.email || "No email"} · {p.phone || "No phone"} · {p.city || "—"}
            </div>
          )}
        </div>
        <button className="crm-button-secondary" onClick={onClose} style={{ padding: "6px 12px" }}>
          Close
        </button>
      </div>

      {loading && (
        <div className="loader"><div className="spinner" /><span>Loading unified 360° profile...</span></div>
      )}

      {err && (
        <div style={{ padding: 16, borderRadius: 10, background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", fontSize: 13 }}>
          {err}
        </div>
      )}

      {!loading && !err && data && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 18, borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: 10, flexWrap: "wrap" }}>
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setSubTab(t.key)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  border: "1px solid",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  background: subTab === t.key ? "rgba(14,165,233,0.16)" : "transparent",
                  borderColor: subTab === t.key ? "#0ea5e9" : "rgba(255,255,255,0.08)",
                  color: subTab === t.key ? "#38bdf8" : "#94a3b8",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <Box title="Contact Details">
                <KV k="Status" v={p.status} />
                <KV k="Loan Type" v={p.loan_type} />
                <KV k="Amount" v={fmtAmount(p.amount)} />
                <KV k="Source" v={p.source} />
                <KV k="Created" v={fmtDate(p.created_at)} />
              </Box>
              <Box title="Linked Account">
                {acc ? (
                  <>
                    <KV k="Name" v={acc.account_name} />
                    <KV k="Type" v={acc.account_type} />
                    <KV k="Industry" v={acc.industry} />
                    <KV k="City" v={acc.city} />
                  </>
                ) : (
                  <div style={{ color: "#64748b", fontSize: 12 }}>No business account linked.</div>
                )}
              </Box>
              <Box title="Engagement Summary">
                <KV k="Leads" v={data.leads?.length || 0} />
                <KV k="Opportunities" v={data.opportunities?.length || 0} />
                <KV k="Loans" v={data.loans?.length || 0} />
                <KV k="Tasks / Follow-ups" v={`${data.tasks?.length || 0} / ${data.follow_ups?.length || 0}`} />
                <KV k="Meetings / Comms" v={`${data.meetings?.length || 0} / ${data.communications?.length || 0}`} />
                <KV k="Documents" v={data.documents?.length || 0} />
              </Box>
            </div>
          )}

          {subTab === "deals" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <SectionList title="Opportunities" rows={data.opportunities} render={(o) => `${o.opportunity_name} · ${o.stage} · ${fmtAmount(o.amount)} (${o.probability}%)`} />
              <SectionList title="Leads" rows={data.leads} render={(l) => `${l.loan_id || l.name} · ${l.stage} · ${l.loan_type || "—"} · ${fmtAmount(l.amount)}`} />
              <SectionList title="Loans" rows={data.loans} render={(ln) => `${ln.loan_id || "Loan"} · ${ln.bank_name || "—"} · ${ln.stage} · Disbursed: ${fmtAmount(ln.disbursed_amount)}`} />
              <SectionList title="Documents" rows={data.documents} render={(d) => `${d.filename} (${Math.round((d.file_size || 0) / 1024)} KB) · ${fmtDate(d.uploaded_at)}`} />
            </div>
          )}

          {subTab === "activity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <SectionList title="Tasks" rows={data.tasks} render={(t) => `${t.title} · [${t.priority}] · ${t.status} · Due ${fmtDate(t.due_date)}`} />
              <SectionList title="Follow-ups" rows={data.follow_ups} render={(f) => `${f.title} (${f.method}) · ${f.status} · ${fmtDateTime(f.scheduled_at)}`} />
              <SectionList title="Meetings" rows={data.meetings} render={(m) => `${m.title} · ${m.status} · ${fmtDateTime(m.start_time)}`} />
              <SectionList title="Communications" rows={data.communications} render={(c) => `[${c.channel}/${c.direction}] ${c.subject || c.body || "Logged"} · ${c.status}`} />
            </div>
          )}

          {subTab === "timeline" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 380, overflowY: "auto" }}>
              {(data.timeline || []).length === 0 ? (
                <div style={{ color: "#64748b", fontSize: 12, padding: 20, textAlign: "center" }}>No timeline events recorded yet.</div>
              ) : (
                data.timeline.map((ev) => (
                  <div key={ev.id} style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(15,23,42,0.8)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#38bdf8" }}>{ev.action}</span>
                      <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 8 }}>{ev.entity_type || ""}</span>
                    </div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b" }}>{fmtDateTime(ev.created_at)}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

function Box({ title, children }) {
  return (
    <div style={{ background: "rgba(10, 19, 36, 0.85)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 14 }}>
      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b", textTransform: "uppercase", letterSpacing: 1.1, marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );
}

function KV({ k, v }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 12 }}>
      <span style={{ color: "#64748b" }}>{k}</span>
      <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{v ?? "—"}</span>
    </div>
  );
}

function SectionList({ title, rows, render }) {
  return (
    <div style={{ background: "rgba(10, 19, 36, 0.85)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 14 }}>
      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#38bdf8", textTransform: "uppercase", letterSpacing: 1.1, marginBottom: 8 }}>{title} ({rows?.length || 0})</div>
      {(!rows || rows.length === 0) ? (
        <div style={{ fontSize: 12, color: "#64748b" }}>None</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map((r, i) => (
            <div key={r.id || i} style={{ fontSize: 12, color: "#cbd5e1", padding: "6px 10px", borderRadius: 8, background: "rgba(255,255,255,0.03)" }}>
              {render(r)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
