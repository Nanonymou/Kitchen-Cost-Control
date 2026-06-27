import { useState } from "react";
import KCCDashboard            from "./KCC_Dashboard";
import HPPEngine               from "./hpp_engine";
import KCCAnalytics            from "./KCC_Analytics";
import KCCRecommendationEngine from "./KCC_RecommendationEngine";
import ResepManager            from "./ResepManager";
import InventoryManager        from "./InventoryManager";
import PembelianManager        from "./PembelianManager";

const TABS = [
  { id: "dashboard",   labelFull: "📊 Dashboard",    labelShort: "Dashboard",   component: KCCDashboard },
  { id: "resep",       labelFull: "📋 Resep",         labelShort: "Resep",       component: ResepManager },
  { id: "hpp",         labelFull: "🧮 HPP & Margin",  labelShort: "HPP",         component: HPPEngine },
  { id: "inventory",   labelFull: "📦 Inventory",     labelShort: "Inventory",   component: InventoryManager },
  { id: "pembelian",   labelFull: "🛒 Pembelian",     labelShort: "Pembelian",   component: PembelianManager },
  { id: "analytics",  labelFull: "📈 Analitik",       labelShort: "Analitik",    component: KCCAnalytics },
  { id: "rekomendasi", labelFull: "💡 Rekomendasi",   labelShort: "Rekomendasi", component: KCCRecommendationEngine },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const ActiveComponent = TABS.find(t => t.id === activeTab)?.component ?? KCCDashboard;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d1117",
      color: "#e2e8f0",
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
      fontSize: 14,
    }}>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d1117; }
        .kcc-nav::-webkit-scrollbar { height: 0; }
        @media (min-width: 768px) {
          .tab-label-short { display: none !important; }
          .tab-label-full  { display: inline !important; }
        }
      `}</style>

      {/* ── Top Nav ── */}
      <nav style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "#0d1117",
        borderBottom: "1px solid #1e2840",
        display: "flex",
        alignItems: "stretch",
        overflowX: "auto",
        scrollbarWidth: "none",
        WebkitOverflowScrolling: "touch",
      }} className="kcc-nav">
        {/* Brand */}
        <div style={{
          padding: "0 16px",
          display: "flex",
          alignItems: "center",
          fontSize: 15,
          fontWeight: 800,
          color: "#f97316",
          letterSpacing: "-0.02em",
          flexShrink: 0,
          borderRight: "1px solid #1e2840",
        }}>
          KCC
        </div>

        {/* Tabs */}
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: "0 14px",
              height: 48,
              fontSize: 13,
              fontWeight: activeTab === t.id ? 600 : 500,
              color: activeTab === t.id ? "#f97316" : "#64748b",
              background: "none",
              border: "none",
              borderBottom: `2px solid ${activeTab === t.id ? "#f97316" : "transparent"}`,
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
              transition: "color 0.15s, border-color 0.15s",
            }}
          >
            <span className="tab-label-full"  style={{ display: "none" }}>{t.labelFull}</span>
            <span className="tab-label-short">{t.labelShort}</span>
          </button>
        ))}
      </nav>

      {/* ── Page Content ── */}
      <div style={{
        maxWidth: 1300,
        margin: "0 auto",
        padding: "20px 16px 48px",
      }}>
        <ActiveComponent />
      </div>
    </div>
  );
}
