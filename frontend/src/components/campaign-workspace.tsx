"use client";

import { useState } from "react";
import CampaignForm from "./campaign-form";
import CampaignStreams from "./campaign-streams";

export default function CampaignWorkspace() {
  const [createdCampaignId, setCreatedCampaignId] = useState<number>();

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6">
          <span className="font-bold tracking-tight text-teal-800">Keitaro</span>
          <span aria-hidden="true" className="h-4 border-l border-slate-300" />
          <h1 className="text-sm font-medium text-slate-700">Кампании</h1>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl items-start gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <CampaignForm onCreated={setCreatedCampaignId} />
        <CampaignStreams createdCampaignId={createdCampaignId} />
      </main>
    </>
  );
}
