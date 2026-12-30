// src/components/dashboard/BankPerformanceTable.jsx
import React, { useEffect, useState } from "react";
import { getBankPerformance } from "../../api/dashboardApi";
import { BankIcon, ChevronDownIcon } from "../ui/Icons";

export default function BankPerformanceTable() {
  const [data, setData] = useState([]);
  const [show, setShow] = useState(false);

  const loadData = async () => {
    try {
      const res = await getBankPerformance();

      // flatten bankers
      const flat = [];

      (res.data || []).forEach((bank) => {
        (bank.bankers || []).forEach((b) => {
          flat.push({
            admin: b.banker_name,
            bank: bank.bank,
            sent: b.sent,
            approved: b.approved,
            rate: b.approval_rate,
          });
        });
      });

      setData(flat);
    } catch (err) {
      console.error("Bank performance load error", err);
    }
  };

  useEffect(() => {
    if (show) loadData();
  }, [show]);

  return (
    <div style={{ marginTop: 24 }}>
      {/* TOGGLE BUTTON */}
      <button
        onClick={() => setShow(!show)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 18px",
          background: show ? "rgba(14, 165, 233, 0.15)" : "#131e33",
          border: `1px solid ${show ? "#0ea5e9" : "rgba(255, 255, 255, 0.1)"}`,
          borderRadius: 10,
          color: show ? "#38bdf8" : "#cbd5e1",
          cursor: "pointer",
          fontSize: 13,
          fontWeight: 600,
          transition: "all 0.2s ease",
          boxShadow: show ? "0 0 16px rgba(14, 165, 233, 0.2)" : "none",
        }}
      >
        <BankIcon size={16} color={show ? "#38bdf8" : "#94a3b8"} />
        <span>{show ? "Hide Bank Performance Matrix" : "View Partner Bank Performance"}</span>
        <ChevronDownIcon
          size={14}
          color={show ? "#38bdf8" : "#94a3b8"}
          className={show ? "rotate-180" : ""}
          style={{ transform: show ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}
        />
      </button>

      {/* TABLE */}
      {show && (
        <div
          style={{
            marginTop: 16,
            background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 16,
            padding: 20,
            boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#f8fafc" }}>
                Partner Bank Underwriter Performance
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                Live audit of lead conversions dispatched to external bank desks
              </div>
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: "#38bdf8",
                background: "rgba(14, 165, 233, 0.1)",
                padding: "4px 10px",
                borderRadius: 999,
                border: "1px solid rgba(14, 165, 233, 0.25)",
              }}
            >
              {data.length} Underwriters Recorded
            </div>
          </div>

          <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.07)" }}>
                  <th style={th}>Bank Admin</th>
                  <th style={th}>Bank Name</th>
                  <th style={{ ...th, textAlign: "right" }}>Leads Sent</th>
                  <th style={{ ...th, textAlign: "right" }}>Approved</th>
                  <th style={{ ...th, textAlign: "right" }}>Conversion Rate</th>
                </tr>
              </thead>

              <tbody>
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
                      No partner bank metrics recorded for this timeframe.
                    </td>
                  </tr>
                ) : (
                  data.map((row, i) => (
                    <tr
                      key={i}
                      style={{
                        borderBottom: "1px solid rgba(255, 255, 255, 0.035)",
                        background: i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent",
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.04)")}
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent")
                      }
                    >
                      <td style={{ ...td, fontWeight: 600, color: "#f1f5f9" }}>{row.admin}</td>
                      <td style={td}>
                        <span
                          style={{
                            fontFamily: "'DM Mono', monospace",
                            fontSize: 11,
                            color: "#38bdf8",
                            background: "rgba(56, 189, 248, 0.1)",
                            padding: "3px 8px",
                            borderRadius: 6,
                            border: "1px solid rgba(56, 189, 248, 0.2)",
                          }}
                        >
                          {row.bank}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "right", fontFamily: "'DM Mono', monospace" }}>{row.sent}</td>
                      <td style={{ ...td, textAlign: "right", fontFamily: "'DM Mono', monospace", color: "#4ade80", fontWeight: 600 }}>
                        {row.approved}
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <div
                            style={{
                              width: 50,
                              height: 5,
                              borderRadius: 999,
                              background: "rgba(255, 255, 255, 0.08)",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(row.rate || 0, 100)}%`,
                                height: "100%",
                                background: Number(row.rate) > 60 ? "#10b981" : Number(row.rate) > 30 ? "#f59e0b" : "#ef4444",
                                borderRadius: 999,
                              }}
                            />
                          </div>
                          <span
                            style={{
                              fontFamily: "'DM Mono', monospace",
                              fontWeight: 700,
                              color: Number(row.rate) > 60 ? "#4ade80" : Number(row.rate) > 30 ? "#fbbf24" : "#f87171",
                            }}
                          >
                            {row.rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const th = {
  padding: "12px 16px",
  textAlign: "left",
  fontSize: 10,
  color: "#94a3b8",
  fontFamily: "'DM Mono', monospace",
  letterSpacing: 1.2,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
};

const td = {
  padding: "12px 16px",
  color: "#cbd5e1",
};
