// src/pages/LoginPage.jsx
import { useState } from "react";
import { loginUser } from "../api/authApi";
import { LockIcon } from "../components/ui/Icons";

// ── EDIT THESE 4 LINES ──
const LOGO_TYPE = "image";
const LOGO_SRC = "/src/assets/logo.PNG";
const COMPANY_NAME = "Corentix";
const COMPANY_TAGLINE = "";

export default function LoginPage({ onLogin }) {
  const [email, setEmail]     = useState("");
  const [pass, setPass]       = useState("");
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  // ── LOGIN FUNCTION ─────────────────────────────
  const handleLogin = async () => {
    if (!email || !pass) {
      setError("Please enter your registered work email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await loginUser({
        email: email,
        password: pass,
      });

      const data = res.data;

      // ── STORE AUTH DATA ───────────────────────
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("refresh_token", data.refresh_token);
      localStorage.setItem("user_role", data.user.role);
      localStorage.setItem("user_name", data.user.name);
      localStorage.setItem("user_email", data.user.email);
      localStorage.setItem("user_id", data.user.id);

      // ── PASS LOGIN DATA TO APP ─────────────────
      onLogin(data);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        "Invalid email or password. Please verify credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: 24,
        background:
          "radial-gradient(ellipse at 20% 20%, rgba(14, 165, 233, 0.12) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(99, 102, 241, 0.10) 0%, transparent 50%), #080c14",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        color: "#f8fafc",
        position: "relative",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 440,
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 24,
          padding: "40px 36px",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.7), 0 0 40px rgba(14, 165, 233, 0.08)",
          backdropFilter: "blur(16px)",
          animation: "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* ── LOGO SECTION ───────────────────── */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            marginBottom: 32,
          }}
        >
          {LOGO_TYPE === "image" ? (
            <img
              src={LOGO_SRC}
              alt={COMPANY_NAME}
              onError={(e) => {
                if (!e.currentTarget.dataset.retried) {
                  e.currentTarget.dataset.retried = "1";
                  e.currentTarget.src = "/src/assets/logo.png";
                } else if (e.currentTarget.dataset.retried === "1") {
                  e.currentTarget.dataset.retried = "2";
                  e.currentTarget.src = "/logo.png";
                }
              }}
              style={{
                width: 44,
                height: 44,
                objectFit: "contain",
                borderRadius: "50%",
                boxShadow: "0 0 12px #0891b244, 0 0 24px #0891b222",
              }}
            />
          ) : (
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "linear-gradient(135deg, #0891b2, #0369a1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                fontWeight: 900,
                color: "#fff",
              }}
            >
              {COMPANY_NAME[0]}
            </div>
          )}

          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#f1f5f9" }}>
              {COMPANY_NAME}
            </div>

            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 9,
                color: "#64748b",
                letterSpacing: 1,
                marginTop: 3,
              }}
            >
              {COMPANY_TAGLINE}
            </div>
          </div>
        </div>

        {/* ── HEADER ───────────────────────────── */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.4, color: "#f8fafc" }}>
            Portal Authentication
          </h2>
          <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
            Sign in with your organization account
          </p>
        </div>

        {/* ── EMAIL FIELD ─────────────────────── */}
        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Work Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="officer@corentix.com"
            style={inputStyle}
          />
        </div>

        {/* ── PASSWORD FIELD ──────────────────── */}
        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>Password</label>
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="••••••••••••"
            style={inputStyle}
          />
        </div>

        {/* ── LOGIN BUTTON ────────────────────── */}
        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: "100%",
            background: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
            color: "#ffffff",
            border: "none",
            borderRadius: 10,
            padding: 13,
            fontSize: 14,
            fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
            marginTop: 4,
            transition: "all 0.15s ease",
            boxShadow: "0 4px 16px rgba(14, 165, 233, 0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          {loading ? (
            <>
              <div className="spinner" style={{ width: 16, height: 16 }} />
              <span>Authenticating Session...</span>
            </>
          ) : (
            <span>Authenticate Securely →</span>
          )}
        </button>

        {/* ── ERROR MESSAGE ───────────────────── */}
        {error && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: 10,
              padding: "11px 14px",
              fontSize: 12,
              color: "#f87171",
              marginTop: 16,
              lineHeight: 1.4,
              textAlign: "center",
            }}
          >
            {error}
          </div>
        )}


        {/* ── SECURITY FOOTER ──────────────────── */}
        <div
          style={{
            marginTop: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontSize: 11,
            color: "#475569",
          }}
        >
          <LockIcon size={12} color="#475569" />
          <span>256-Bit TLS Bank-Grade Secure Connection</span>
        </div>
      </div>
    </div>
  );
}

const labelStyle = {
  fontFamily: "'DM Mono', monospace",
  fontSize: 10,
  letterSpacing: 1.2,
  color: "#94a3b8",
  textTransform: "uppercase",
  marginBottom: 6,
  display: "block",
  fontWeight: 600,
};

const inputStyle = {
  width: "100%",
  background: "#0a1222",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: 10,
  padding: "12px 14px",
  fontSize: 13,
  color: "#f8fafc",
  outline: "none",
  fontFamily: "inherit",
  transition: "border-color 0.15s ease, box-shadow 0.15s ease",
};
