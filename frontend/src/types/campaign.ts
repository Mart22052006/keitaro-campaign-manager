export type CampaignInput = { name: string; country_code: string; offer_id: number };
export type CampaignResult = { id: number; editor_url: string };
export type Campaign = CampaignResult & { name: string };
export type DraftAction = "add" | "remove" | "restore" | "pin" | "unpin";
export type Offer = { id: number; name: string };
export type Stream = {
  id: number;
  name: string;
  editable_offers: boolean;
  has_draft: boolean;
  offers: (Offer & { share: number; removed: boolean; pinned: boolean })[];
};
