// src/components/ui/Modal.jsx
import React, { useEffect } from "react";

/**
 * Modal — centered floating dialog with backdrop blur.
 *
 * Props:
 *   onClose  {function}   — backdrop click callback
 *   children {ReactNode}  — modal content
 *   maxWidth {number}     — max width in px (default 480)
 */
export default function Modal({ onClose, children, maxWidth = 480 }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(4, 8, 16, 0.78)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        animation: "fadeIn 0.18s ease-out",
      }}
    >
      <div
        style={{
          background: "linear-gradient(180deg, #10192d 0%, #0c1322 100%)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 18,
          padding: 30,
          width: "100%",
          maxWidth,
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.75), 0 0 1px rgba(255, 255, 255, 0.2)",
          animation: "slideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          color: "#f8fafc",
          position: "relative",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {children}
      </div>
    </div>
  );
}
