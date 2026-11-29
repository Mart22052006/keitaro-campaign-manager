import { useEffect, useRef, useState } from "react";

type Offer = { id: number; name: string };

export default function OfferInput({ value, onChange, disabled, excludedOfferIds }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  excludedOfferIds?: number[];
}) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const activeSearch = useRef<AbortController | null>(null);
  const suggestions = value ? offers.filter((offer) => !excludedOfferIds?.includes(offer.id)) : [];

  useEffect(() => () => activeSearch.current?.abort(), []);

  async function searchOffers(query: string) {
    onChange(query);
    activeSearch.current?.abort();
    setOffers([]);

    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    const controller = new AbortController();
    activeSearch.current = controller;
    const params = new URLSearchParams({ q: trimmedQuery });

    try {
      const response = await fetch(`/api/offers?${params}`, { signal: controller.signal });
      if (!response.ok) return;

      const matches: Offer[] = await response.json();
      if (!controller.signal.aborted) setOffers(matches);
    } catch (error) {
      if (!controller.signal.aborted) console.error("Ошибка поиска офферов", error);
    }
  }

  function selectOffer(id: number) {
    activeSearch.current?.abort();
    onChange(String(id));
    setOffers([]);
  }

  return (
    <>
      <label className="block">
        ID оффера
        <input
          onChange={(event) => void searchOffers(event.currentTarget.value)}
          name="offer_id"
          type="number"
          min={1}
          step={1}
          required
          disabled={disabled}
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 disabled:opacity-50"
          value={value}
        />
      </label>
      {suggestions.length > 0 && (
        <ul className="rounded-md border border-zinc-700 bg-zinc-950">
          {suggestions.map((offer) => (
            <li key={offer.id}>
              <button
                type="button"
                disabled={disabled}
                className="w-full px-3 py-2 text-left hover:bg-zinc-800 disabled:opacity-50"
                onClick={() => selectOffer(offer.id)}
              >
                #{offer.id} — {offer.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
