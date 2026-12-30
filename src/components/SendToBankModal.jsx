// src/components/SendToBankModal.jsx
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

export default function SendToBankModal({ lead, onClose, onSuccess }) {
  const [bankName,  setBankName]  = useState("");
  const [bankers,   setBankers]   = useState([]);
  const [bankerId,  setBankerId]  = useState("");
  const [loading,   setLoading]   = useState(false);
  const [fetching,  setFetching]  = useState(false);
  const [error,     setError]     = useState("");

  // fetch active bankers whenever bank changes
  useEffect(() => {
    if (!bankName) { setBankers([]); setBankerId(""); return; }
    setFetching(true);
    setBankerId("");
    api
      .get("/api/users/bankers", { params: { bank_name: bankName } })
      .then((r) => setBankers(r.data ?? []))
      .catch(() => setBankers([]))
      .finally(() => setFetching(false));
  }, [bankName]);

  // close on Escape
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSubmit = async () => {
    if (!bankName)  return setError("Please select a bank.");
    if (!bankerId)  return setError("Please select a banker.");
    setError("");
    setLoading(true);
    try {
      await api.post(`/api/leads/${lead.id}/send-to-bank`, {
        bank_name: bankName,
        banker_id: bankerId,
      });
      onSuccess?.(`${lead.contact_name ?? "Lead"} sent to ${bankName} successfully.`);
    } catch (err) {
      const msg = err?.response?.data?.detail;
      setError(
        typeof msg === "string"
          ? msg
          : Array.isArray(msg)
          ? msg[0]?.msg ?? "Failed to send lead to bank."
          : "Failed to send lead to bank."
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
          border: "1px solid rgba(14, 165, 233, 0.3)",
          borderTop: "3px solid #0ea5e9",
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
                  background: "rgba(14, 165, 233, 0.15)",
                  color: "#38bdf8",
                  padding: "3px 8px",
                  borderRadius: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  fontFamily: "'DM Mono', monospace",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                Direct Dispatch
              </span>
            </div>
            <h3 style={{ margin: "6px 0 0", fontSize: 18, fontWeight: 800, color: "#f8fafc", letterSpacing: -0.3 }}>
              Send Lead File to Bank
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
        <div style={{ padding: "22px 26px", display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Bank selector */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={labelStyle}>
              Target Bank <span style={{ color: "#f87171" }}>*</span>
            </label>
            <select
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              style={selectStyle}
            >
              <option value="">— Select Bank Partner —</option>
              {VALID_BANKS.map((b) => (
                <option key={b} value={b} style={{ background: "#0c1524" }}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Banker selector */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={labelStyle}>
              Assigned Underwriter / Banker <span style={{ color: "#f87171" }}>*</span>
            </label>
            <select
              value={bankerId}
              onChange={(e) => setBankerId(e.target.value)}
              disabled={!bankName || fetching}
              style={{
                ...selectStyle,
                opacity: !bankName || fetching ? 0.6 : 1,
                cursor: !bankName || fetching ? "not-allowed" : "pointer",
              }}
            >
              <option value="">
                {fetching
                  ? "Loading bank underwriters..."
                  : !bankName
                  ? "— Select a bank first —"
                  : bankers.length === 0
                  ? "No active underwriters found for this bank"
                  : "— Select underwriter —"}
              </option>
              {bankers.map((b) => (
                <option key={b.id} value={b.id} style={{ background: "#0c1524" }}>
                  {b.name} {b.branch ? `(${b.branch})` : ""} {b.employee_id ? `· EMP: ${b.employee_id}` : ""}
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
            disabled={loading || !bankName || !bankerId}
            style={{
              background: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
              border: "none",
              borderRadius: 8,
              padding: "9px 22px",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: loading || !bankName || !bankerId ? "not-allowed" : "pointer",
              opacity: loading || !bankName || !bankerId ? 0.5 : 1,
              boxShadow: "0 2px 10px rgba(14, 165, 233, 0.3)",
            }}
          >
            {loading ? "Transmitting..." : "Transmit to Bank →"}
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

const selectStyle = {
  background: "#0a1324",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: 10,
  padding: "11px 14px",
  color: "#f8fafc",
  fontSize: 13,
  outline: "none",
  width: "100%",
};
