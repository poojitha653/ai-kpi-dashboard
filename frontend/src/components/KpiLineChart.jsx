// frontend/src/components/KpiLineChart.jsx
import React from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend
} from "recharts";

export default function KpiLineChart({ data, xKey = "date" }) {
  // data: [{date, sales, users}, ...]
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="text-sm font-medium mb-2">Trends</div>
      <div style={{ width: "100%", height: 320 }}>
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="sales" stroke="#4f46e5" dot={false} strokeWidth={2} name="Sales" />
            <Line type="monotone" dataKey="users" stroke="#06b6d4" dot={false} strokeWidth={2} name="Active users" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
