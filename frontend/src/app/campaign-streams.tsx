import { useEffect, useState, type FormEvent } from "react";
import OfferInput from "./offer-input";

type Campaign = { id: number; name: string; editor_url: string };
type DraftAction = "add" | "remove" | "restore";
type Stream = {
  id: number;
  name: string;
  editable_offers: boolean;
  has_draft: boolean;
  offers: { id: number; name: string; share: number; removed: boolean }[];
};

export default function CampaignStreams({ createdCampaignId }: { createdCampaignId?: number }) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [campaignError, setCampaignError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [streams, setStreams] = useState<Stream[] | null>(null);
  const [streamError, setStreamError] = useState("");
  const [isLoadingStreams, setIsLoadingStreams] = useState(false);
  const [isUpdatingDraft, setIsUpdatingDraft] = useState(false);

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

  async function changeDraft(streamId: number, action: DraftAction, offerId: number) {
    setIsUpdatingDraft(true);
    setStreamError("");

    try {
      const response = await fetch(`/api/streams/${streamId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, offer_id: offerId }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        setStreamError(typeof error?.detail === "string" ? error.detail : "Не удалось сохранить черновик.");
        return false;
      }

      const updated: Stream = await response.json();
      setStreams((current) => current?.map((stream) => stream.id === updated.id ? updated : stream) ?? null);
      return true;
    } catch {
      setStreamError("Не удалось сохранить черновик.");
      return false;
    } finally {
      setIsUpdatingDraft(false);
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
          disabled={!campaigns?.length || isLoadingStreams || isUpdatingDraft}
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
          disabled={!selectedCampaign || isLoadingStreams || isUpdatingDraft}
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
              className={`rounded-md border p-3 ${
                stream.has_draft ? "border-amber-400/70 bg-amber-950/40" : "border-zinc-800"
              }`}
            >
              <h3 id={`stream-heading-${stream.id}`} className="font-medium">
                {stream.name}
                {stream.has_draft && (
                  <span className="ml-3 text-xs text-amber-200">Черновик</span>
                )}
              </h3>
              {stream.offers.length > 0 && (
                <ul className="mt-2 divide-y divide-zinc-800 text-sm text-zinc-300">
                  {stream.offers.map((offer) => (
                    <li
                      key={offer.id}
                      className={`flex items-start justify-between gap-3 px-2 py-2 ${
                        offer.removed ? "bg-zinc-800/60 text-zinc-400" : "text-zinc-100"
                      }`}
                    >
                      <span className="min-w-0 flex-1 break-words">{offer.name}</span>
                      <span className="shrink-0 tabular-nums">{offer.share}%</span>
                      <button
                        type="button"
                        disabled={isUpdatingDraft}
                        onClick={() => void changeDraft(stream.id, offer.removed ? "restore" : "remove", offer.id)}
                        className="shrink-0 rounded border border-zinc-700 px-2 py-1 hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {offer.removed ? "Bring Back" : "Remove"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {stream.editable_offers && (
                <AddOfferForm
                  stream={stream}
                  disabled={isUpdatingDraft}
                  onAdd={(offerId) => changeDraft(stream.id, "add", offerId)}
                />
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function AddOfferForm({ stream, disabled, onAdd }: {
  stream: Stream;
  disabled: boolean;
  onAdd: (offerId: number) => Promise<boolean>;
}) {
  const [offerId, setOfferId] = useState("");
  const excludedOfferIds = stream.offers.map((offer) => offer.id);
  const selectedOfferId = Number(offerId);
  const canAdd = Number.isSafeInteger(selectedOfferId) && selectedOfferId > 0 && !excludedOfferIds.includes(selectedOfferId);

  async function addOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canAdd && await onAdd(selectedOfferId)) setOfferId("");
  }

  return (
    <form onSubmit={addOffer} aria-label={`Добавить оффер в поток ${stream.name}`} className="mt-3 space-y-2">
      <OfferInput value={offerId} onChange={setOfferId} disabled={disabled} excludedOfferIds={excludedOfferIds} />
      <button
        type="submit"
        disabled={disabled || !canAdd}
        className="rounded border border-zinc-700 px-3 py-1 text-sm hover:bg-zinc-800 disabled:opacity-50"
      >
        Add
      </button>
    </form>
  );
}
