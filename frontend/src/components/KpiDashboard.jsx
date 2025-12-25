// frontend/src/components/KpiDashboard.jsx
import React, { useEffect, useState } from "react";
import KpiCard from "./KpiCard";
import KpiLineChart from "./KpiLineChart";
import KpiBarChart from "./KpiBarChart";

/**
 * KpiDashboard.jsx (complete)
 *
 * - Fetches KPI summary and trends from backend or uses provided overrides.
 * - Props:
 *    - overrideSummary: object or null. If provided, dashboard will use it and skip fetching summary.
 *    - overrideTrends: array or null. If provided, dashboard will use it and skip fetching trends.
 *
 * - Expected backend endpoints:
 *    GET ${BACKEND}/kpi/summary  -> { status: "success", result: { total_sales, active_users, conversion_rate, revenue_growth } }
 *    GET ${BACKEND}/kpi/trends   -> { status: "success", result: [ { date, sales, users }, ... ] }
 *
 * - The component handles different response wrappers and falls back to safe defaults.
 */

const BACKEND = import.meta.env.VITE_BACKEND_URL || "https://ubiquitous-space-barnacle-x5p5ww66p5gpf6x99-8000.app.github.dev";

// safe fetch + parse helper
async function fetchJsonSafe(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, json: text ? JSON.parse(text) : null, raw: text };
  } catch (e) {
    return { ok: res.ok, status: res.status, json: null, raw: text };
  }
}

export default function KpiDashboard({ overrideSummary = null, overrideTrends = null }) {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  // fetch only when overrides are not provided
  useEffect(() => {
    let mounted = true;

    // If overrides provided, use them and skip fetching relevant endpoints
    if (overrideSummary) {
      setSummary(overrideSummary);
    }
    if (overrideTrends) {
      setTrends(overrideTrends);
    }

    // If both overrides provided, nothing to fetch
    if (overrideSummary && overrideTrends) return;

    (async function loadKpis() {
      setLoading(true);
      setErr(null);

      try {
        // Fetch summary only if not overridden
        if (!overrideSummary) {
          const s = await fetchJsonSafe(`${BACKEND}/kpi/summary`);
          if (!mounted) return;
          if (!s.ok) {
            // try to interpret even on non-ok: maybe backend returns text
            console.warn("KPI summary fetch non-ok:", s.status, s.raw);
            setSummary(null);
          } else {
            // unwrap {status, result} if present
            let summaryObj = s.json && s.json.status === "success" ? s.json.result : s.json;
            setSummary(summaryObj || null);
          }
        }

        // Fetch trends only if not overridden
        if (!overrideTrends) {
          const t = await fetchJsonSafe(`${BACKEND}/kpi/trends`);
          if (!mounted) return;
          if (!t.ok) {
            console.warn("KPI trends fetch non-ok:", t.status, t.raw);
            setTrends([]);
          } else {
            let trendsArr = t.json && t.json.status === "success" ? t.json.result : t.json;
            setTrends(Array.isArray(trendsArr) ? trendsArr : []);
          }
        }
      } catch (e) {
        console.error("Failed to load KPI data:", e);
        if (mounted) setErr(e.message || "Failed to load KPI data");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [overrideSummary, overrideTrends]);

  // prepare bar chart data (coerce to numbers)
  const barData = summary
    ? [
        { name: "Sales", value: Number(summary.total_sales || 0) },
        { name: "Active Users", value: Number(summary.active_users || 0) },
        { name: "Conversion Rate (%)", value: Number((summary.conversion_rate || 0) * 100) },
      ]
    : [];

  // simple formatted display for card values
  const formatCurrency = (v) => {
    if (v == null || Number.isNaN(Number(v))) return "—";
    // show as compact currency (₹ or simple number). Adjust locale/currency as needed.
    return Number(v).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">KPI Dashboard</h2>
        <div className="text-sm text-gray-500">{loading ? "Loading..." : "Live"}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          title="Total sales"
          value={summary ? formatCurrency(summary.total_sales) : "—"}
          unit=""
          delta={summary ? Number(summary.revenue_growth ?? 0) : undefined}
        />
        <KpiCard
          title="Active users"
          value={summary ? Number(summary.active_users || 0).toLocaleString() : "—"}
          delta={undefined}
        />
        <KpiCard
          title="Conversion rate"
          value={summary ? ((Number(summary.conversion_rate || 0) * 100).toFixed(2) + "%") : "—"}
          delta={undefined}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <KpiLineChart data={trends} />
        <KpiBarChart data={barData} title="Quick summary" />
      </div>

      {err && <div className="text-sm text-red-600">Error: {err}</div>}

      {/* Helpful footer / small note */}
      <div className="text-xs text-gray-500">
        Source: <code>{BACKEND}</code>. If charts are empty, check backend endpoints <code>/kpi/summary</code> and{" "}
        <code>/kpi/trends</code>.
      </div>
    </div>
  );
}
