// frontend/src/components/KpiCard.jsx
import React from "react";

export default function KpiCard({ title, value, delta, unit }) {
  // delta: number e.g. 0.12 means +12%, -0.03 means -3%
  const isPositive = typeof delta === "number" && delta >= 0;
  return (
    <div className="bg-white rounded-lg shadow p-4 flex flex-col">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="mt-2 flex items-baseline gap-3">
        <div className="text-2xl font-semibold">{value}{unit ? ` ${unit}` : ""}</div>
        {typeof delta === "number" ? (
          <div className={`text-sm font-medium ${isPositive ? "text-green-600" : "text-red-600"}`}>
            {isPositive ? "▲" : "▼"} {(Math.abs(delta) * 100).toFixed(1)}%
          </div>
        ) : null}
      </div>
    </div>
  );
}
