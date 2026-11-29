import { useEffect, useState } from "react";
import { ApiError, discardDraft, listCampaigns, listStreams, pushDraft, updateDraft } from "@/services/campaign-api";
import type { Campaign, DraftAction, Stream } from "@/types/campaign";

export function useCampaignStreams(createdCampaignId?: number) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [campaignError, setCampaignError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [streams, setStreams] = useState<Stream[] | null>(null);
  const [streamError, setStreamError] = useState("");
  const [draftError, setDraftError] = useState<{ streamId: number; message: string } | null>(null);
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
    setDraftError(null);
  }

  async function loadStreams() {
    if (!selectedCampaign || isLoadingStreams || isUpdatingDraft) return;
    setIsLoadingStreams(true);
    setStreams(null);
    setStreamError("");
    setDraftError(null);

    try {
      setStreams(await listStreams(selectedCampaign.id));
    } catch {
      setStreamError("Не удалось загрузить потоки. Попробуйте ещё раз.");
    } finally {
      setIsLoadingStreams(false);
    }
  }

  function changeDraft(streamId: number, action: DraftAction, offerId: number) {
    return runDraftAction(streamId, () => updateDraft(streamId, action, offerId), "Не удалось сохранить черновик.");
  }

  function cancelDraft(streamId: number) {
    return runDraftAction(streamId, () => discardDraft(streamId), "Не удалось отменить черновик.");
  }

  function publishDraft(streamId: number) {
    return runDraftAction(streamId, () => pushDraft(streamId), "Не удалось опубликовать черновик в Keitaro.");
  }

  async function runDraftAction(streamId: number, request: () => Promise<Stream>, fallbackMessage: string) {
    if (isUpdatingDraft || isLoadingStreams) return false;
    setIsUpdatingDraft(true);
    setDraftError(null);

    try {
      const updated = await request();
      setStreams((current) => current?.map((stream) => stream.id === updated.id ? updated : stream) ?? null);
      return true;
    } catch (error) {
      setDraftError({
        streamId,
        message: error instanceof ApiError && error.detail ? error.detail : fallbackMessage,
      });
      return false;
    } finally {
      setIsUpdatingDraft(false);
    }
  }

  return {
    campaigns, campaignError, selectedCampaign, streams, streamError, draftError,
    isLoadingStreams, isUpdatingDraft, selectCampaign, loadStreams, changeDraft, cancelDraft, publishDraft,
  };
}
