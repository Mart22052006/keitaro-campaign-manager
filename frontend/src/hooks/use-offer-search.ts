import { useCallback, useEffect, useRef, useState } from "react";
import { searchOffers } from "@/services/campaign-api";
import type { Offer } from "@/types/campaign";

export function useOfferSearch() {
  const activeSearch = useRef<AbortController | null>(null);
  const [results, setResults] = useState<Offer[] | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);

  useEffect(() => () => activeSearch.current?.abort(), []);

  const clear = useCallback(() => {
    activeSearch.current?.abort();
    setResults(null);
    setSearchFailed(false);
  }, []);

  async function search(query: string) {
    clear();
    const controller = new AbortController();
    activeSearch.current = controller;

    try {
      const matches = await searchOffers(query.trim(), controller.signal);
      if (!controller.signal.aborted) setResults(matches);
    } catch {
      if (!controller.signal.aborted) setSearchFailed(true);
    }
  }

  return { results, searchFailed, search, clear };
}
