import { useCampaignStreams } from "@/hooks/use-campaign-streams";
import StreamSection from "./stream-section";
import { buttonClass, fieldClass, inputClass, panelClass, primaryButtonClass, sectionHeadingClass } from "./styles";

export default function CampaignStreams({ createdCampaignId }: { createdCampaignId?: number }) {
  const {
    campaigns,
    campaignError,
    selectedCampaign,
    streams,
    streamError,
    draftError,
    isLoadingStreams,
    isUpdatingDraft,
    selectCampaign,
    loadStreams,
    changeDraft,
    cancelDraft,
    publishDraft,
  } = useCampaignStreams(createdCampaignId);
  const isBusy = isLoadingStreams || isUpdatingDraft;

  return (
    <section aria-labelledby="campaign-streams-heading" className={`${panelClass} min-w-0`}>
      <div className="p-4">
        <h2 id="campaign-streams-heading" className={`${sectionHeadingClass} mb-4`}>Потоки кампании</h2>
        <div className="flex flex-wrap items-end gap-2.5">
          <label className={`${fieldClass} min-w-0 basis-full sm:max-w-80 sm:flex-1`}>
            <span>Кампания</span>
            <select
              className={inputClass}
              value={selectedCampaign?.id ?? ""}
              onChange={(event) => selectCampaign(event.currentTarget.value)}
              disabled={!campaigns?.length || isBusy}
            >
              <option value="">
                {campaigns?.length === 0 ? "Кампаний пока нет" : "Выберите кампанию"}
              </option>
              {campaigns?.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  #{campaign.id} — {campaign.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={primaryButtonClass}
            disabled={!selectedCampaign || isBusy}
            onClick={() => void loadStreams()}
          >
            {isLoadingStreams ? "Загружаем потоки…" : "Fetch Streams from KT"}
          </button>
          {selectedCampaign && (
            <a
              className={buttonClass}
              href={selectedCampaign.editor_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View in KT <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>

        {campaignError && <p role="alert" className="mt-3 text-sm text-red-700">{campaignError}</p>}
        {campaigns === null && !campaignError && (
          <p role="status" className="mt-3 text-sm text-slate-600">Загружаем кампании…</p>
        )}
        {streamError && <p role="alert" className="mt-3 text-sm text-red-700">{streamError}</p>}
        {selectedCampaign && streams?.length === 0 && (
          <p role="status" className="mt-3 text-sm text-slate-600">У кампании пока нет потоков.</p>
        )}
      </div>
      {selectedCampaign && streams?.map((stream) => (
        <StreamSection
          key={stream.id}
          stream={stream}
          disabled={isUpdatingDraft}
          error={draftError?.streamId === stream.id ? draftError.message : undefined}
          onChangeOffer={(action, offerId) => changeDraft(stream.id, action, offerId)}
          onCancel={() => cancelDraft(stream.id)}
          onPublish={() => publishDraft(stream.id)}
        />
      ))}
    </section>
  );
}
