"use client";
import { useState, type FormEvent } from "react";
import CampaignStreams from "./campaign-streams";
import OfferInput from "./offer-input";
type CampaignResult = { id: number; editor_url: string };

export default function Home() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [createdCampaign, setCreatedCampaign] = useState<CampaignResult | null>(null);
  const [offerId, setOfferId] = useState("");

  async function submitCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fields = new FormData(event.currentTarget);
    const payload = {
      name: String(fields.get("name")).trim(),
      country_code: String(fields.get("country_code")).toUpperCase(),
      offer_id: Number(fields.get("offer_id")),
    };

    setIsSubmitting(true);
    setMessage("");
    setCreatedCampaign(null);

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setMessage(`Не удалось создать кампанию (${response.status}).`);
        return;
      }

      const created: CampaignResult = await response.json();
      setCreatedCampaign(created);
    } catch {
      setMessage("Не удалось связаться с сервером.");
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <main className="min-h-screen space-y-6 bg-zinc-950 px-4 py-12 text-zinc-100">
      <section className="mx-auto max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <h1 className="mb-6 text-2xl font-semibold">Создать кампанию</h1>

        <form onSubmit={submitCampaign} className="space-y-4">
          <label className="block">
            Название кампании
            <input
              name="name"
              required
              className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
            />
          </label>

          <label className="block">
            Код страны
            <input
              name="country_code"
              placeholder="AU"
              maxLength={2}
              pattern="[A-Za-z]{2}"
              required
              className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
            />
          </label>

          <OfferInput value={offerId} onChange={setOfferId} />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-violet-600 px-4 py-2 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {isSubmitting ? "Отправляем…" : "Создать"}
          </button>

          <p role="status" className="text-sm text-zinc-300">
            {createdCampaign ? (
              <>
                Кампания #{createdCampaign.id} создана. {" "}
                <a
                  href={createdCampaign.editor_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-300 underline hover:text-violet-200"
                >
                  View in KT
                </a>
              </>
            ) : (
              message
            )}
          </p>
        </form>
      </section>
      <CampaignStreams createdCampaignId={createdCampaign?.id} />
    </main>
  );
}
