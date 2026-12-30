// src/components/AssignBankerModal.jsx
import React, { useState, useEffect } from "react";
import api from "../api/api";
import { BankIcon, UserIcon } from "./ui/Icons";

export default function AssignBankerModal({ lead, onClose, onSuccess }) {
  const [loan,     setLoan]     = useState(null);
  const [bankers,  setBankers]  = useState([]);
  const [bankerId, setBankerId] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error,    setError]    = useState("");

  // close on Escape
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  useEffect(() => {
    fetchLoanAndBankers();
  }, []);

  const fetchLoanAndBankers = async () => {
    try {
      setFetching(true);
      setError("");

      const unassignedRes = await api.get("/api/bank-logging/unassigned");
      const unassigned = unassignedRes?.data ?? [];

      let matchedLoan =
        unassigned.find((l) => String(l.lead_id) === String(lead?.id)) ??
        unassigned.find((l) => l.contact_name?.trim().toLowerCase() === lead?.contact_name?.trim().toLowerCase()) ??
        null;

      if (!matchedLoan) {
        setError(
          "No unassigned loan found for this lead. It may have already been assigned or not yet logged."
        );
        setFetching(false);
        return;
      }

      setLoan(matchedLoan);

      const bankersRes = await api.get(
        `/api/bank-logging/bankers/${encodeURIComponent(matchedLoan.bank_name)}`
      );
      setBankers(bankersRes?.data ?? []);
    } catch (err) {
      console.error("AssignBankerModal fetch error:", err);
      setError("Failed to load loan details. Please try again.");
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async () => {
    if (!bankerId) return setError("Please select a banker.");
    if (!loan)     return setError("Loan record not found.");
    setError("");
    setLoading(true);
    try {
      const res = await api.post(
        `/api/bank-logging/loans/${loan.loan_id}/assign-banker`,
        { banker_id: bankerId }
      );
      const msg =
        res?.data?.message ||
        `Banker assigned to ${lead.contact_name} successfully.`;
      onSuccess?.(msg);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail[0]?.msg ?? "Failed to assign banker."
          : "Failed to assign banker."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        background: "rgba(4, 8, 16, 0.8)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        animation: "fadeIn 0.18s ease",
      }}
    >
      <div
        style={{
          background: "linear-gradient(180deg, #10192d 0%, #0c1322 100%)",
          border: "1px solid rgba(245, 158, 11, 0.3)",
          borderTop: "3px solid #f59e0b",
          borderRadius: 18,
          width: "100%",
          maxWidth: 480,
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.8)",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          overflow: "hidden",
          animation: "slideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            padding: "22px 26px 18px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.07)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  background: "rgba(245, 158, 11, 0.15)",
                  color: "#f59e0b",
                  padding: "3px 8px",
                  borderRadius: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  fontFamily: "'DM Mono', monospace",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                Routing Desk
              </span>
            </div>
            <h3 style={{ margin: "6px 0 0", fontSize: 18, fontWeight: 800, color: "#f8fafc", letterSpacing: -0.3 }}>
              Assign Underwriting Banker
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#94a3b8" }}>
              {lead?.contact_name ?? "Lead"} · <span style={{ fontFamily: "'DM Mono', monospace", color: "#38bdf8" }}>{lead?.loan_id ?? lead?.id}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: 8,
              color: "#94a3b8",
              fontSize: 14,
              cursor: "pointer",
              padding: "6px 10px",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "22px 26px", display: "flex", flexDirection: "column", gap: 18 }}>
          {fetching && (
            <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <div className="spinner" />
              <span>Fetching bank routing records...</span>
            </div>
          )}

          {!fetching && loan && (
            <>
              {/* Loan Summary Card */}
              <div
                style={{
                  background: "rgba(10, 16, 28, 0.8)",
                  border: "1px solid rgba(255, 255, 255, 0.06)",
                  borderRadius: 12,
                  padding: "14px 18px",
                }}
              >
                {[
                  ["Loan Reference", loan.loan_reference ?? "—"],
                  ["Assigned Bank", loan.bank_name ?? "—"],
                  ["Facility Requested", loan.loan_amount_requested ? `₹${(loan.loan_amount_requested / 100000).toFixed(1)}L` : "—"],
                  ["Pipeline Stage", (loan.stage ?? "—").replace(/_/g, " ")],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 0",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                    }}
                  >
                    <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.8, fontFamily: "'DM Mono', monospace" }}>
                      {k}
                    </span>
                    <span style={{ fontSize: 13, color: "#f1f5f9", fontWeight: 600, fontFamily: k === "Loan Reference" ? "'DM Mono', monospace" : "inherit" }}>
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Banker Selector */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={labelStyle}>
                  Select Underwriter / Banker <span style={{ color: "#f87171" }}>*</span>
                </label>
                <select
                  value={bankerId}
                  onChange={(e) => { setBankerId(e.target.value); setError(""); }}
                  disabled={bankers.length === 0}
                  style={{
                    background: "#0a1324",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    borderRadius: 10,
                    padding: "11px 14px",
                    color: "#f8fafc",
                    fontSize: 13,
                    outline: "none",
                    width: "100%",
                    cursor: bankers.length === 0 ? "not-allowed" : "pointer",
                    opacity: bankers.length === 0 ? 0.6 : 1,
                  }}
                >
                  <option value="">
                    {bankers.length === 0
                      ? `No active underwriters available for ${loan.bank_name}`
                      : "— Select verified banker —"}
                  </option>
                  {bankers.map((b) => (
                    <option key={b.id} value={b.id} style={{ background: "#0c1524" }}>
                      {b.name} {b.branch ? `(${b.branch})` : ""} {b.employee_id ? `· EMP: ${b.employee_id}` : ""}
                    </option>
                  ))}
                </select>
                {bankers.length === 0 && (
                  <span style={{ fontSize: 11, color: "#f87171" }}>
                    No active banker accounts registered under {loan.bank_name}. Please register one in System Administration.
                  </span>
                )}
              </div>
            </>
          )}

          {error && (
            <div
              style={{
                fontSize: 12,
                color: "#f87171",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                borderRadius: 8,
                padding: "10px 14px",
                lineHeight: 1.4,
              }}
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "flex-end",
            padding: "16px 26px 22px",
            borderTop: "1px solid rgba(255, 255, 255, 0.07)",
            background: "rgba(10, 16, 28, 0.4)",
          }}
        >
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              background: "transparent",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: 8,
              padding: "9px 18px",
              color: "#94a3b8",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !bankerId || fetching || !loan}
            style={{
              background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
              border: "none",
              borderRadius: 8,
              padding: "9px 22px",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: loading || !bankerId || fetching || !loan ? "not-allowed" : "pointer",
              opacity: loading || !bankerId || fetching || !loan ? 0.5 : 1,
              boxShadow: "0 2px 10px rgba(245, 158, 11, 0.3)",
            }}
          >
            {loading ? "Assigning..." : "Confirm Assignment →"}
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = {
  fontSize: 11,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: 1,
  fontWeight: 600,
  fontFamily: "'DM Mono', monospace",
};
