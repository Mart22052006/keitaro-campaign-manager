import type { DraftAction, Stream } from "@/types/campaign";
import AddOfferForm from "./add-offer-form";
import { smallButtonClass } from "./styles";

export default function StreamSection({ stream, disabled, onChangeOffer }: {
  stream: Stream;
  disabled: boolean;
  onChangeOffer: (action: DraftAction, offerId: number) => Promise<boolean>;
}) {
  return (
    <section
      aria-labelledby={`stream-heading-${stream.id}`}
      className={`border-t border-slate-200 ${stream.has_draft ? "bg-amber-50" : ""}`}
    >
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 ${stream.has_draft ? "bg-amber-100" : "bg-slate-100"}`}>
        <h3 id={`stream-heading-${stream.id}`} className="min-w-0 text-sm font-semibold wrap-anywhere">
          {stream.name}
        </h3>
        {stream.has_draft && (
          <span className="text-xs font-semibold text-amber-900">Черновик</span>
        )}
      </div>
      {stream.offers.length > 0 && (
        <table aria-labelledby={`stream-heading-${stream.id}`} className="w-full table-fixed border-collapse text-sm">
          <thead className="text-xs text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-2 text-left">Оффер</th>
              <th scope="col" className="w-13 px-1 py-2 text-right sm:w-16">Доля</th>
              <th scope="col" className="w-27 px-4 py-2 text-right sm:w-31">Действия</th>
            </tr>
          </thead>
          <tbody>
            {stream.offers.map((offer) => (
              <tr
                key={offer.id}
                className={`border-t border-slate-200 ${offer.removed ? "bg-slate-100 text-slate-500" : ""}`}
              >
                <th scope="row" className="px-4 py-2.5 text-left font-normal wrap-anywhere">
                  {offer.name}
                </th>
                <td className="px-1 py-2.5 text-right font-medium tabular-nums">{offer.share}%</td>
                <td className="px-4 py-2 text-right">
                  <button
                    type="button"
                    className={smallButtonClass}
                    disabled={disabled}
                    onClick={() => void onChangeOffer(offer.removed ? "restore" : "remove", offer.id)}
                  >
                    {offer.removed ? "Bring Back" : "Remove"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {stream.editable_offers && (
        <AddOfferForm
          stream={stream}
          disabled={disabled}
          onAdd={(offerId) => onChangeOffer("add", offerId)}
        />
      )}
    </section>
  );
}
