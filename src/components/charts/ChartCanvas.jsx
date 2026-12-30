// src/components/charts/ChartCanvas.jsx
import React, { useRef, useEffect } from "react";
import { Chart } from "chart.js/auto";

/**
 * ChartCanvas — Chart.js canvas wrapper styled for modern dark enterprise dashboards.
 *
 * Props:
 *   id         {string}  — unique canvas ID
 *   type       {string}  — "bar" | "line" | "doughnut"
 *   labels     {Array}   — x-axis labels
 *   datasets   {Array}   — Chart.js dataset objects
 *   indexAxis  {string}  — optional "y" for horizontal bars
 *   height     {number}  — canvas container height in px (default 200)
 *   showLegend {boolean} — whether to show the legend
 */
export default function ChartCanvas({
  id,
  type,
  labels,
  datasets,
  indexAxis,
  height = 200,
  showLegend,
}) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const legendDisplay = showLegend !== undefined ? showLegend : datasets.length > 1;

    chartRef.current = new Chart(canvasRef.current, {
      type,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...(indexAxis ? { indexAxis } : {}),
        plugins: {
          legend: {
            display: legendDisplay,
            labels: {
              color: "#94a3b8",
              font: { size: 11, family: "'Plus Jakarta Sans', sans-serif" },
              boxWidth: 10,
              padding: 14,
            },
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            titleColor: "#f8fafc",
            bodyColor: "#cbd5e1",
            borderColor: "rgba(255, 255, 255, 0.12)",
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
            titleFont: { size: 12, weight: "bold" },
            bodyFont: { size: 11 },
          },
        },
        scales: {
          x: {
            ticks: {
              color: "#64748b",
              font: { size: 10, family: "'DM Mono', monospace" },
              maxTicksLimit: 10,
            },
            grid: {
              color: "rgba(255, 255, 255, 0.04)",
            },
          },
          y: {
            ticks: {
              color: "#64748b",
              font: { size: 10, family: "'DM Mono', monospace" },
            },
            grid: {
              color: "rgba(255, 255, 255, 0.04)",
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [JSON.stringify(labels), JSON.stringify(datasets), type, indexAxis]);

  return (
    <div style={{ position: "relative", height, width: "100%" }}>
      <canvas ref={canvasRef} id={id} />
    </div>
  );
}
