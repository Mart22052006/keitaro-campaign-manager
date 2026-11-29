from typing import Annotated

from fastapi import APIRouter, Depends, Path

from ...schemas import StreamDraftChange, StreamView
from ...services.streams import StreamService
from ..dependencies import get_stream_service


router = APIRouter(tags=["streams"])
Service = Annotated[StreamService, Depends(get_stream_service)]
PositiveId = Annotated[int, Path(gt=0)]


@router.get("/campaigns/{campaign_id}/streams")
async def list_campaign_streams(campaign_id: PositiveId, service: Service) -> list[StreamView]:
    return await service.list_streams(campaign_id)


@router.post("/streams/{stream_id}/draft")
async def change_stream_draft(stream_id: PositiveId, change: StreamDraftChange, service: Service) -> StreamView:
    return await service.change_draft(stream_id, change)


@router.delete("/streams/{stream_id}/draft")
async def cancel_stream_draft(stream_id: PositiveId, service: Service) -> StreamView:
    return await service.cancel_draft(stream_id)


@router.post("/streams/{stream_id}/draft/publish")
async def publish_stream_draft(stream_id: PositiveId, service: Service) -> StreamView:
    return await service.publish_draft(stream_id)
