from typing import Any

import httpx

from ..core.errors import ApiError


class KeitaroClient:
    def __init__(self, http: httpx.AsyncClient, base_url: str, api_key: str) -> None:
        self.http = http
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key

    async def request(
        self,
        method: str,
        path: str,
        *,
        payload: dict[str, object] | None = None,
        params: dict[str, int] | None = None,
    ) -> Any:
        if not self.base_url or not self.api_key:
            raise ApiError(503, "Подключение к Keitaro не настроено")

        try:
            response = await self.http.request(
                method,
                f"{self.base_url}{path}",
                headers={"Api-Key": self.api_key},
                params=params,
                json=payload,
            )
            response.raise_for_status()
            return response.json() if response.content else None
        except (httpx.HTTPError, ValueError) as error:
            raise ApiError(502, "Ошибка запроса к Keitaro") from error

    def campaign_editor_url(self, campaign_id: int) -> str:
        tracker_url = self.base_url.removesuffix("/admin_api/v1")
        return f"{tracker_url}/admin/#!/campaign.editor/{campaign_id}"
