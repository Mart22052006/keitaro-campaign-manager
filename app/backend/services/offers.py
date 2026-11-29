from ..clients.keitaro import KeitaroClient
from ..schemas import Offer


class OfferService:
    def __init__(self, keitaro: KeitaroClient) -> None:
        self.keitaro = keitaro

    async def search(self, query: str) -> list[Offer]:
        query = query.strip()
        if not query:
            return []

        offers = await self.keitaro.request("GET", "/offers")
        return [
            Offer(id=offer["id"], name=offer["name"])
            for offer in offers
            if str(offer["id"]).startswith(query)
        ]

    async def names(self) -> dict[int, str]:
        offers = await self.keitaro.request("GET", "/offers")
        return {offer["id"]: offer["name"] for offer in offers}
