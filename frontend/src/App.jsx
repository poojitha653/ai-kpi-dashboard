// frontend/src/App.jsx
import React, { Suspense, lazy } from "react";
import { Routes, Route, Link } from "react-router-dom";

const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const VoiceQuery = lazy(() => import("./components/VoiceQuery"));
const KpiDashboard = lazy(() => import("./components/KpiDashboard"));

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* NAVIGATION */}
      <nav className="bg-white shadow p-4">
        <div className="max-w-6xl mx-auto flex gap-4">
          <Link to="/" className="font-semibold">Home</Link>
          <Link to="/dashboard" className="font-semibold">Dashboard</Link>
          <Link to="/voice" className="font-semibold">Voice Query</Link>
        </div>
      </nav>

      {/* ROUTES */}
      <main className="max-w-6xl mx-auto p-6">
        <Suspense fallback={<div>Loading...</div>}>
          <Routes>
            <Route
              path="/"
              element={<h1 className="text-3xl font-bold">My KPI Dashboard</h1>}
            />

            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/voice" element={<VoiceQuery />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
