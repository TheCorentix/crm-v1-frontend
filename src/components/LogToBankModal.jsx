// src/components/LogToBankModal.jsx
import React, { useState, useEffect } from "react";
import api from "../api/api";
import { BankIcon } from "./ui/Icons";

const VALID_BANKS = [
  "HDFC Bank",
  "SBI",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Bank",
  "Bank of Baroda",
  "PNB",
  "Canara Bank",
];

export default function LogToBankModal({ lead, onClose, onSuccess }) {
  const [bankName, setBankName] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  // close on Escape
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSubmit = async () => {
    if (!bankName) return setError("Please select a bank.");
    setError("");
    setLoading(true);
    try {
      const res = await api.post(
        `/api/bank-logging/leads/${lead.id}/log-to-bank`,
        { bank_name: bankName }
      );
      const msg =
        res?.data?.message ||
        `${lead.contact_name ?? "Lead"} logged to ${bankName}. Awaiting banker assignment.`;
      onSuccess?.(msg);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail[0]?.msg ?? "Failed to log lead to bank."
          : "Failed to log lead to bank."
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
          border: "1px solid rgba(16, 185, 129, 0.3)",
          borderTop: "3px solid #10b981",
          borderRadius: 18,
          width: "100%",
          maxWidth: 460,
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
                  background: "rgba(16, 185, 129, 0.15)",
                  color: "#34d399",
                  padding: "3px 8px",
                  borderRadius: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  fontFamily: "'DM Mono', monospace",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                Banking Intake
              </span>
            </div>
            <h3 style={{ margin: "6px 0 0", fontSize: 18, fontWeight: 800, color: "#f8fafc", letterSpacing: -0.3 }}>
              Log File to Banking Portal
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
          <div
            style={{
              background: "rgba(14, 165, 233, 0.08)",
              border: "1px solid rgba(14, 165, 233, 0.2)",
              borderRadius: 10,
              padding: "12px 16px",
              fontSize: 12,
              color: "#38bdf8",
              lineHeight: 1.5,
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <BankIcon size={16} color="#38bdf8" style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              Logging this applicant registers a preliminary loan file with the partner bank. An underwriter will be assigned by the administrator upon review.
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label
              style={{
                fontSize: 11,
                color: "#94a3b8",
                textTransform: "uppercase",
                letterSpacing: 1,
                fontWeight: 600,
                fontFamily: "'DM Mono', monospace",
              }}
            >
              Select Target Lending Partner <span style={{ color: "#f87171" }}>*</span>
            </label>
            <select
              value={bankName}
              onChange={(e) => { setBankName(e.target.value); setError(""); }}
              style={{
                background: "#0a1324",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 10,
                padding: "11px 14px",
                color: "#f8fafc",
                fontSize: 13,
                outline: "none",
                width: "100%",
                cursor: "pointer",
              }}
            >
              <option value="">— Select Partner Bank —</option>
              {VALID_BANKS.map((b) => (
                <option key={b} value={b} style={{ background: "#0c1524" }}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div
              style={{
                fontSize: 12,
                color: "#f87171",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                borderRadius: 8,
                padding: "10px 14px",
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
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !bankName}
            style={{
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              border: "none",
              borderRadius: 8,
              padding: "9px 22px",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: loading || !bankName ? "not-allowed" : "pointer",
              opacity: loading || !bankName ? 0.5 : 1,
              boxShadow: "0 2px 10px rgba(16, 185, 129, 0.3)",
            }}
          >
            {loading ? "Logging File..." : "Register File →"}
          </button>
        </div>
      </div>
    </div>
  );
}
