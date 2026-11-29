import { useState, type FormEvent } from "react";
import { ApiError, createCampaign } from "@/services/campaign-api";
import type { CampaignResult } from "@/types/campaign";
import OfferInput from "./offer-input";
import { fieldClass, inputClass, panelClass, primaryButtonClass, sectionHeadingClass } from "./styles";

export default function CampaignForm({ onCreated }: { onCreated: (id: number) => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdCampaign, setCreatedCampaign] = useState<CampaignResult | null>(null);
  const [offerId, setOfferId] = useState("");

  async function submitCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const payload = {
      name: String(fields.get("name")).trim(),
      country_code: String(fields.get("country_code")).toUpperCase(),
      offer_id: Number(offerId),
    };

    setIsSubmitting(true);
    setError("");
    setCreatedCampaign(null);

    try {
      const created = await createCampaign(payload);
      setCreatedCampaign(created);
      onCreated(created.id);
    } catch (error) {
      setError(error instanceof ApiError
        ? `Не удалось создать кампанию (${error.status}).`
        : "Не удалось связаться с сервером.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className={`${panelClass} p-4`} aria-labelledby="create-campaign-heading">
      <h2 id="create-campaign-heading" className={`${sectionHeadingClass} mb-4`}>Создать кампанию</h2>
      <form onSubmit={submitCampaign} className="space-y-3.5">
        <label className={fieldClass}>
          <span>Название кампании</span>
          <input className={inputClass} name="name" required />
        </label>
        <label className={fieldClass}>
          <span>Код страны</span>
          <input
            className={`${inputClass} uppercase`}
            name="country_code"
            placeholder="AU"
            maxLength={2}
            pattern="[A-Za-z]{2}"
            required
          />
        </label>
        <OfferInput value={offerId} onChange={setOfferId} disabled={isSubmitting} />
        <button type="submit" className={primaryButtonClass} disabled={isSubmitting}>
          {isSubmitting ? "Создаём…" : "Создать"}
        </button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {createdCampaign && (
          <p role="status" className="border-t border-slate-200 pt-3 text-sm text-teal-900">
            Кампания #{createdCampaign.id} создана.{" "}
            <a
              href={createdCampaign.editor_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-2"
            >
              View in KT
            </a>
          </p>
        )}
      </form>
    </section>
  );
}
