// frontend/src/components/KpiBarChart.jsx
import React from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function KpiBarChart({ data, xKey = "name", yKey = "value", title = "Summary" }) {
  // data: [{ name: "Sales", value: 125000 }, { name: "Active Users", value: 430 }]
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="text-sm font-medium mb-2">{title}</div>
      <div style={{ width: "100%", height: 240 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
            <YAxis />
            <Tooltip />
            <Bar dataKey={yKey} fill="#10b981" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
