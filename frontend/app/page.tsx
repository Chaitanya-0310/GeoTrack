"use client";

import { TopBar } from "@/components/dashboard/TopBar";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { DeckGLMap } from "@/components/map/DeckGLMap";
import { LayerControls } from "@/components/map/LayerControls";

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#050A14]">
      {/* Top navigation bar */}
      <TopBar />

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Full-bleed map */}
        <div className="flex-1 relative">
          <DeckGLMap />
          {/* Floating layer controls */}
          <div className="absolute bottom-6 left-6 z-10">
            <LayerControls />
          </div>
        </div>

        {/* Right sidebar with charts and KPIs */}
        <Sidebar />
      </div>
    </div>
  );
}
