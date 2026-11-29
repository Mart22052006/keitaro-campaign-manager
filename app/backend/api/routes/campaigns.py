from typing import Annotated

from fastapi import APIRouter, Depends

from ...schemas import CampaignInput, CampaignResult, CampaignSummary
from ...services.campaigns import CampaignService
from ..dependencies import get_campaign_service


router = APIRouter(prefix="/campaigns", tags=["campaigns"])
Service = Annotated[CampaignService, Depends(get_campaign_service)]


@router.post("", status_code=201)
async def create_campaign(campaign: CampaignInput, service: Service) -> CampaignResult:
    return await service.create(campaign)


@router.get("")
async def list_campaigns(service: Service) -> list[CampaignSummary]:
    return await service.list_campaigns()
