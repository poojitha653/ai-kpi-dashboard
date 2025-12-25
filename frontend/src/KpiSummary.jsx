import React, { useEffect, useState } from "react";

export default function KpiSummary() {
  const [kpi, setKpi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    fetch("/kpi/summary")
      .then((res) => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then((data) => {
        setKpi(data);
        setLoading(false);
      })
      .catch((e) => {
        setErr(e.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading KPI summary…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <div>
      <h2>KPI Summary</h2>
      <ul>
        <li>Total users: {kpi.total_users}</li>
        <li>Active users: {kpi.active_users}</li>
        <li>Conversion rate: {kpi.conversion_rate}</li>
        <li>Monthly revenue: {kpi.monthly_revenue}</li>
      </ul>
    </div>
  );
}
