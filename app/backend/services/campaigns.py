from ..clients.keitaro import KeitaroClient
from ..core.config import KeitaroSettings
from ..schemas import CampaignInput, CampaignResult, CampaignSummary


class CampaignService:
    def __init__(self, keitaro: KeitaroClient, settings: KeitaroSettings) -> None:
        self.keitaro = keitaro
        self.settings = settings

    async def create(self, campaign: CampaignInput) -> CampaignResult:
        created = await self.keitaro.request(
            "POST",
            "/campaigns",
            payload={
                "name": campaign.name,
                "domain_id": self.settings.domain_id,
                "group_id": self.settings.group_id,
                "traffic_source_id": self.settings.traffic_source_id,
                "type": "position",
                "state": "disabled",
            },
        )
        campaign_id = created["id"]

        await self.keitaro.request(
            "POST",
            "/streams",
            payload={
                "campaign_id": campaign_id,
                "name": f"Geo {campaign.country_code}",
                "type": "regular",
                "position": 1,
                "schema": "redirect",
                "action_type": "http",
                "action_payload": "https://google.com",
                "filters": [
                    {
                        "name": "country",
                        "mode": "accept",
                        "payload": [campaign.country_code],
                    }
                ],
            },
        )
        await self.keitaro.request(
            "POST",
            "/streams",
            payload={
                "campaign_id": campaign_id,
                "name": "Офферы",
                "type": "default",
                "position": 2,
                "schema": "landings",
                "offers": [
                    {"offer_id": campaign.offer_id, "share": 100, "state": "active"}
                ],
            },
        )

        await self.keitaro.request("POST", f"/campaigns/{campaign_id}/enable")
        return CampaignResult(id=campaign_id, editor_url=self.keitaro.campaign_editor_url(campaign_id))

    async def list_campaigns(self) -> list[CampaignSummary]:
        campaigns = []
        page_size = 100
        while True:
            page = await self.keitaro.request(
                "GET",
                "/campaigns",
                params={"offset": len(campaigns), "limit": page_size},
            )
            campaigns.extend(page)
            if len(page) < page_size:
                break

        return [
            CampaignSummary(
                id=campaign["id"],
                name=campaign["name"],
                editor_url=self.keitaro.campaign_editor_url(campaign["id"]),
            )
            for campaign in campaigns
        ]
