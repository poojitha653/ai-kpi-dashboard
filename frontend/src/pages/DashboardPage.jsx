// frontend/src/pages/DashboardPage.jsx
import React, { useState } from "react";
import KpiDashboard from "../components/KpiDashboard";
import VoiceQuery from "../components/VoiceQuery";

export default function DashboardPage() {
  const [liveSummary, setLiveSummary] = useState(null);
  const [liveTrends, setLiveTrends] = useState(null);

  const handleVoiceResult = (result) => {
    if (!result) return;

    if (result.total_sales || result.active_users) {
      setLiveSummary(result);
    }

    if (Array.isArray(result.trends)) {
      setLiveTrends(result.trends);
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <KpiDashboard
          overrideSummary={liveSummary}
          overrideTrends={liveTrends}
        />
      </div>

      <div>
        <VoiceQuery onResult={handleVoiceResult} />
      </div>
    </div>
  );
}
