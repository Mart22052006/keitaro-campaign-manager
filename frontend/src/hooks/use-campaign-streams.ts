import { useEffect, useState } from "react";
import { ApiError, listCampaigns, listStreams, updateDraft } from "@/services/campaign-api";
import type { Campaign, DraftAction, Stream } from "@/types/campaign";

export function useCampaignStreams(createdCampaignId?: number) {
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
        const loadedCampaigns = await listCampaigns(controller.signal);
        if (!controller.signal.aborted) {
          setCampaigns(loadedCampaigns);
          setCampaignError("");
        }
      } catch {
        if (!controller.signal.aborted) setCampaignError("Не удалось загрузить список кампаний.");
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
    if (!selectedCampaign || isLoadingStreams || isUpdatingDraft) return;
    setIsLoadingStreams(true);
    setStreams(null);
    setStreamError("");

    try {
      setStreams(await listStreams(selectedCampaign.id));
    } catch {
      setStreamError("Не удалось загрузить потоки. Попробуйте ещё раз.");
    } finally {
      setIsLoadingStreams(false);
    }
  }

  async function changeDraft(streamId: number, action: DraftAction, offerId: number) {
    if (isUpdatingDraft || isLoadingStreams) return false;
    setIsUpdatingDraft(true);
    setStreamError("");

    try {
      const updated = await updateDraft(streamId, action, offerId);
      setStreams((current) => current?.map((stream) => stream.id === updated.id ? updated : stream) ?? null);
      return true;
    } catch (error) {
      setStreamError(error instanceof ApiError && error.detail
        ? error.detail
        : "Не удалось сохранить черновик.");
      return false;
    } finally {
      setIsUpdatingDraft(false);
    }
  }

  return {
    campaigns, campaignError, selectedCampaign, streams, streamError,
    isLoadingStreams, isUpdatingDraft, selectCampaign, loadStreams, changeDraft,
  };
}
