import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useOfferSearch } from "@/hooks/use-offer-search";
import { fieldClass, inputClass } from "./styles";

export default function OfferInput({ value, onChange, disabled, excludedOfferIds }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  excludedOfferIds?: number[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { results, searchFailed, search, clear } = useOfferSearch();
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = results?.filter((offer) => !excludedOfferIds?.includes(offer.id)) ?? [];
  const isSearching = position !== null && Boolean(value) && !disabled;
  const menuOpen = isSearching && (results !== null || searchFailed);
  const activeOffer = menuOpen ? suggestions[activeIndex] : undefined;

  const measureMenu = useCallback(() => {
    const field = input.current;
    if (field) setPosition(getMenuPosition(field));
  }, []);

  const dismissMenu = useCallback(() => {
    setPosition(null);
    setActiveIndex(-1);
    clear();
  }, [clear]);

  useEffect(() => {
    if (!isSearching) return;

    function dismissOutside(event: Event) {
      if (event.target instanceof Node && event.target !== input.current && !menu.current?.contains(event.target)) {
        dismissMenu();
      }
    }

    function handleScroll(event: Event) {
      if (event.target !== menu.current) measureMenu();
    }

    const viewport = window.visualViewport;
    window.addEventListener("resize", measureMenu);
    window.addEventListener("scroll", handleScroll, true);
    viewport?.addEventListener("resize", measureMenu);
    viewport?.addEventListener("scroll", measureMenu);
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      window.removeEventListener("resize", measureMenu);
      window.removeEventListener("scroll", handleScroll, true);
      viewport?.removeEventListener("resize", measureMenu);
      viewport?.removeEventListener("scroll", measureMenu);
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [isSearching, measureMenu, dismissMenu]);

  useEffect(() => {
    if (activeOffer) {
      document.getElementById(`${menuId}-${activeOffer.id}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeOffer, menuId]);

  function changeQuery(query: string) {
    onChange(query);
    setActiveIndex(-1);
    if (query.trim()) {
      measureMenu();
      void search(query);
    } else {
      dismissMenu();
    }
  }

  function selectOffer(offerId: number) {
    onChange(String(offerId));
    dismissMenu();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && isSearching) {
      event.preventDefault();
      dismissMenu();
    } else if (suggestions.length > 0 && menuOpen && event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (suggestions.length > 0 && menuOpen && event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => index <= 0 ? suggestions.length - 1 : index - 1);
    } else if (event.key === "Enter" && activeOffer) {
      event.preventDefault();
      selectOffer(activeOffer.id);
    }
  }

  return (
    <>
      <label className={fieldClass}>
        <span>ID оффера</span>
        <input
          ref={input}
          className={inputClass}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? menuId : undefined}
          aria-activedescendant={activeOffer ? `${menuId}-${activeOffer.id}` : undefined}
          onChange={(event) => changeQuery(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
          name="offer_id"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]*[1-9][0-9]*"
          required
          disabled={disabled}
          value={value}
        />
      </label>
      {menuOpen && createPortal(
        <div
          ref={menu}
          className="fixed z-50 overflow-y-auto overscroll-contain rounded-md border border-slate-300 bg-white p-1 shadow-lg"
          style={position ?? undefined}
        >
          <ul id={menuId} role="listbox" aria-label="Подходящие офферы">
            {suggestions.map((offer, index) => (
              <li
                key={offer.id}
                id={`${menuId}-${offer.id}`}
                role="option"
                aria-selected={index === activeIndex}
                className="cursor-pointer rounded-sm px-2 py-2 text-sm wrap-anywhere hover:bg-teal-50 aria-selected:bg-teal-50"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOffer(offer.id)}
              >
                <span className="font-medium text-slate-500">#{offer.id}</span>{" "}
                {offer.name}
              </li>
            ))}
          </ul>
          {suggestions.length === 0 && (
            <p role="status" className="px-3 py-2 text-sm text-slate-600">
              {searchFailed ? "Не удалось загрузить офферы." : "Офферы не найдены."}
            </p>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

function getMenuPosition(field: HTMLInputElement): CSSProperties | null {
  const rect = field.getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
  const gap = 5;
  const heightLimit = 256;
  const above = rect.top - viewportTop - 2 * gap;
  const below = viewportBottom - rect.bottom - 2 * gap;

  if (rect.bottom <= viewportTop || rect.top >= viewportBottom) return null;
  const openBelow = below >= heightLimit || below >= above;
  return {
    left: rect.left,
    width: rect.width,
    top: openBelow ? rect.bottom + gap : undefined,
    bottom: openBelow ? undefined : window.innerHeight - rect.top + gap,
    maxHeight: Math.max(0, Math.min(heightLimit, openBelow ? below : above)),
  };
}
