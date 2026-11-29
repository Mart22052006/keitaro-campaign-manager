import { useState, type FormEvent } from "react";
import type { Stream } from "@/types/campaign";
import OfferInput from "./offer-input";
import { buttonClass } from "./styles";

export default function AddOfferForm({ stream, disabled, onAdd }: {
  stream: Stream;
  disabled: boolean;
  onAdd: (offerId: number) => Promise<boolean>;
}) {
  const [offerId, setOfferId] = useState("");
  const excludedOfferIds = stream.offers.map((offer) => offer.id);
  const selectedOfferId = Number(offerId);
  const canAdd = Number.isSafeInteger(selectedOfferId) && selectedOfferId > 0
    && !excludedOfferIds.includes(selectedOfferId);

  async function addOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canAdd && await onAdd(selectedOfferId)) setOfferId("");
  }

  return (
    <form
      onSubmit={addOffer}
      aria-label={`Добавить оффер в поток ${stream.name}`}
      className="flex items-end gap-2 border-t border-slate-200 px-4 py-3"
    >
      <div className="min-w-0 flex-1 sm:max-w-80">
        <OfferInput value={offerId} onChange={setOfferId} disabled={disabled} excludedOfferIds={excludedOfferIds} />
      </div>
      <button type="submit" className={buttonClass} disabled={disabled || !canAdd}>Add</button>
    </form>
  );
}
