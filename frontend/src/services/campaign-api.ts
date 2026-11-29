import type { Campaign, CampaignInput, CampaignResult, DraftAction, Offer, Stream } from "@/types/campaign";

export function createCampaign(payload: CampaignInput) {
  return request<CampaignResult>("/campaigns", jsonPost(payload));
}

export function listCampaigns(signal: AbortSignal) {
  return request<Campaign[]>("/campaigns", { cache: "no-store", signal });
}

export function listStreams(campaignId: number) {
  return request<Stream[]>(`/campaigns/${campaignId}/streams`, { cache: "no-store" });
}

export function updateDraft(streamId: number, action: DraftAction, offerId: number) {
  return request<Stream>(`/streams/${streamId}/draft`, jsonPost({ action, offer_id: offerId }));
}

export function discardDraft(streamId: number) {
  return request<Stream>(`/streams/${streamId}/draft`, { method: "DELETE" });
}

export function pushDraft(streamId: number) {
  return request<Stream>(`/streams/${streamId}/draft/publish`, { method: "POST" });
}

export function searchOffers(query: string, signal: AbortSignal) {
  return request<Offer[]>(`/offers?${new URLSearchParams({ q: query })}`, { signal });
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly detail?: string) {
    super(detail ?? `Ошибка запроса (${status}).`);
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(response.status, typeof error?.detail === "string" ? error.detail : undefined);
  }
  return response.json();
}

function jsonPost(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
