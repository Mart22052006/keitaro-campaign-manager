import { useEffect, useState } from "react";

type Campaign = { id: number; name: string; editor_url: string };
type Stream = {
  id: number;
  name: string;
  offers: { id: number; name: string; share: number }[];
};

export default function CampaignStreams({ createdCampaignId }: { createdCampaignId?: number }) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [campaignError, setCampaignError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [streams, setStreams] = useState<Stream[] | null>(null);
  const [streamError, setStreamError] = useState("");
  const [isLoadingStreams, setIsLoadingStreams] = useState(false);

  const selectedCampaign = campaigns?.find((campaign) => String(campaign.id) === selectedId);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCampaigns() {
      try {
        const response = await fetch("/api/campaigns", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Не удалось загрузить список кампаний");

        const loadedCampaigns: Campaign[] = await response.json();
        if (!controller.signal.aborted) {
          setCampaigns(loadedCampaigns);
          setCampaignError("");
        }
      } catch {
        if (!controller.signal.aborted) {
          setCampaignError("Не удалось загрузить список кампаний.");
        }
      }
    }

    void loadCampaigns();
    return () => controller.abort();
  }, [createdCampaignId]);

  function selectCampaign(id: string) {
    setSelectedId(id);
    setStreams(null);
    setStreamError("");
  }

  async function loadStreams() {
    if (!selectedCampaign || isLoadingStreams) return;

    setIsLoadingStreams(true);
    setStreams(null);
    setStreamError("");

    try {
      const response = await fetch(`/api/campaigns/${selectedCampaign.id}/streams`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Не удалось загрузить потоки");

      const loadedStreams: Stream[] = await response.json();
      setStreams(loadedStreams);
    } catch {
      setStreamError("Не удалось загрузить потоки. Попробуйте ещё раз.");
    } finally {
      setIsLoadingStreams(false);
    }
  }

  return (
    <section
      aria-labelledby="campaign-streams-heading"
      className="mx-auto max-w-md space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-6"
    >
      <h2 id="campaign-streams-heading" className="text-2xl font-semibold">Потоки кампании</h2>

      <label className="block">
        Кампания
        <select
          value={selectedCampaign?.id ?? ""}
          onChange={(event) => selectCampaign(event.currentTarget.value)}
          disabled={!campaigns?.length || isLoadingStreams}
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 disabled:opacity-60"
        >
          <option value="">
            {campaigns?.length === 0 ? "Кампаний пока нет" : "Выберите кампанию"}
          </option>
          {campaigns?.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              #{campaign.id} — {campaign.name}
            </option>
          ))}
        </select>
      </label>

      {campaignError && <p role="alert" className="text-sm text-red-300">{campaignError}</p>}
      {campaigns === null && !campaignError && (
        <p role="status" className="text-sm text-zinc-300">Загружаем кампании…</p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={!selectedCampaign || isLoadingStreams}
          onClick={() => void loadStreams()}
          className="rounded-md bg-violet-600 px-4 py-2 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {isLoadingStreams ? "Загружаем потоки…" : "Fetch Streams from KT"}
        </button>
        {selectedCampaign && (
          <a
            href={selectedCampaign.editor_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-violet-300 underline hover:text-violet-200"
          >
            View in KT
          </a>
        )}
      </div>

      {streamError && <p role="alert" className="text-sm text-red-300">{streamError}</p>}
      {selectedCampaign && streams?.length === 0 && (
        <p role="status" className="text-sm text-zinc-300">У кампании пока нет потоков.</p>
      )}
      {selectedCampaign && streams && streams.length > 0 && (
        <div className="space-y-3">
          {streams.map((stream) => (
            <section
              key={stream.id}
              aria-labelledby={`stream-heading-${stream.id}`}
              className="rounded-md border border-zinc-800 p-3"
            >
              <h3 id={`stream-heading-${stream.id}`} className="font-medium">
                {stream.name}
              </h3>
              {stream.offers.length > 0 && (
                <ul className="mt-2 divide-y divide-zinc-800 text-sm text-zinc-300">
                  {stream.offers.map((offer) => (
                    <li key={offer.id} className="flex justify-between gap-3 py-2">
                      <span className="min-w-0 break-words">{offer.name}</span>
                      <span className="shrink-0 tabular-nums">{offer.share}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
