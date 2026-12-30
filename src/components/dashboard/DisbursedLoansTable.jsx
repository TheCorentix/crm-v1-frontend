// src/components/dashboard/DisbursedLoansTable.jsx
import React, { useEffect, useState } from "react";
import { getDisbursedLoanRecords } from "../../api/dashboardApi";
import { CheckCircleIcon, ArrowUpRightIcon } from "../ui/Icons";

export default function DisbursedLoansTable() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadLoans = async () => {
    try {
      setLoading(true);
      const res = await getDisbursedLoanRecords();
      setLoans(res.data?.items || res.data || []);
    } catch (err) {
      console.error("Failed to load disbursed loans", err);
      setLoans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoans();
  }, []);

  if (loading) {
    return (
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.9) 0%, rgba(10, 16, 30, 0.95) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 16,
          padding: 32,
          marginTop: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          color: "#94a3b8",
          fontSize: 13,
        }}
      >
        <div className="spinner" />
        <span>Loading disbursed loan registry...</span>
      </div>
    );
  }

  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 18,
        padding: "20px 22px",
        marginTop: 22,
        boxShadow: "0 12px 36px rgba(0, 0, 0, 0.35)",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#34d399",
            }}
          >
            <CheckCircleIcon size={18} color="#34d399" />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", letterSpacing: -0.3 }}>
              Disbursed Loans Registry
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Successfully executed and disbursed financing contracts
            </div>
          </div>
        </div>

        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            color: "#34d399",
            background: "rgba(16, 185, 129, 0.1)",
            padding: "5px 12px",
            borderRadius: 999,
            border: "1px solid rgba(16, 185, 129, 0.25)",
            fontWeight: 600,
          }}
        >
          {loans.length} Disbursed
        </div>
      </div>

      <div style={{ overflowX: "auto", borderRadius: 12, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
              {[
                "Loan Ref",
                "Customer",
                "Email",
                "Mobile",
                "Partner Bank",
                "Disbursed Amount",
                "Facility Type",
                "Disbursal Date",
              ].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: "left",
                    padding: "12px 16px",
                    fontSize: 10,
                    letterSpacing: 1.2,
                    color: "#94a3b8",
                    fontFamily: "'DM Mono', monospace",
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loans.length === 0 ? (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    padding: 32,
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: 13,
                  }}
                >
                  No disbursed loan records found.
                </td>
              </tr>
            ) : (
              loans.map((loan, i) => (
                <tr
                  key={loan.loan_id || i}
                  style={{
                    borderBottom: "1px solid rgba(255, 255, 255, 0.035)",
                    background: i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent",
                    transition: "background 0.12s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.035)")}
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent")
                  }
                >
                  <td style={{ padding: "12px 16px", fontFamily: "'DM Mono', monospace", color: "#38bdf8", fontWeight: 700 }}>
                    {loan.loan_reference || "—"}
                  </td>

                  <td style={{ padding: "12px 16px", fontWeight: 600, color: "#f8fafc" }}>
                    {loan.contact_name || "—"}
                  </td>

                  <td style={{ padding: "12px 16px", color: "#94a3b8" }}>
                    {loan.contact_email ? (
                      <a
                        href={`mailto:${loan.contact_email}`}
                        style={{ color: "#38bdf8", textDecoration: "none" }}
                      >
                        {loan.contact_email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td style={{ padding: "12px 16px", fontFamily: "'DM Mono', monospace", color: "#94a3b8" }}>
                    {loan.phone ? (
                      <a
                        href={`tel:${loan.phone}`}
                        style={{ color: "#94a3b8", textDecoration: "none" }}
                      >
                        {loan.phone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 11,
                        color: "#c084fc",
                        background: "rgba(168, 85, 247, 0.1)",
                        padding: "3px 8px",
                        borderRadius: 6,
                        border: "1px solid rgba(168, 85, 247, 0.25)",
                      }}
                    >
                      {loan.bank_name || "—"}
                    </span>
                  </td>

                  <td style={{ padding: "12px 16px", fontFamily: "'DM Mono', monospace", color: "#34d399", fontWeight: 700 }}>
                    ₹{Number(loan.disbursed_amount || 0).toLocaleString("en-IN")}
                  </td>

                  <td style={{ padding: "12px 16px", color: "#cbd5e1" }}>
                    {loan.lead?.loan_type || "—"}
                  </td>

                  <td style={{ padding: "12px 16px", fontFamily: "'DM Mono', monospace", color: "#64748b", fontSize: 12 }}>
                    {loan.disbursed_at
                      ? new Date(loan.disbursed_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
