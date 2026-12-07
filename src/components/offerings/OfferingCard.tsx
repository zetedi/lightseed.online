import { picturesOf } from '../../domain/pictures';
import { formatLight } from '../../domain/light';
import { useCoin } from '../../hooks/useCoin';
import { tabTone } from '../../utils/tabTheme';
import { CardCarousel } from '../ui/CardCarousel';
import { Icons } from '../ui/Icons';
import { LoveButton } from '../ui/LoveButton';
import { Picture } from '../ui/Picture';
import type { Pulse } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

// THE OFFERING'S CARD on the home banner (ring 2026-12-08) — the event card's sibling: the same
// solid card, the same four corners on the picture, so the two banners read as one family.
//   top-left     — what is offered (a bed, a service, a made thing), in the offerings' own tone
//   top-right    — the full view of the picture (ui/FullView, worn by the carousel)
//   bottom-left  — the offerer's face
//   bottom-right — the loves, and the suggested appreciation in light beneath them
// Title, the offerer's name and the offering's own words sit beneath.
export const OfferingCard = ({ offering, onOpen, className, isDark = false }: {
    offering: Pulse;
    onOpen: () => void;
    className?: string;   // width/shrink for the context (default w-full)
    isDark?: boolean;     // the night theme (prop-driven, like Dashboard's isDark)
}) => {
    const { t } = useLanguage();
    const coin = useCoin();
    const tone = tabTone('offerings');
    const pictures = picturesOf(offering);
    const isBed = offering.offeringKind === 'bed';
    const kind = isBed ? t('offering_kind_bed') : offering.offeringKind === 'product' ? t('offering_kind_product') : t('offering_kind_service');
    const words = offering.content || offering.body;
    const light = offering.offeringAppreciationLight || 0;

    return (
        <button onClick={onOpen} className={`group relative flex h-full flex-col self-stretch overflow-hidden rounded-xl border text-left shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg ${isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'} ${className ?? 'w-full'}`}>
            <div className={`relative aspect-[4/3] w-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {pictures.length
                    ? <CardCarousel images={pictures} alt={offering.title} />
                    : <div className="flex h-full w-full items-center justify-center text-slate-300">{isBed ? <Icons.Moon /> : <Icons.Drop />}</div>}

                {/* top-left: what is offered */}
                <span className="absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm" style={{ backgroundColor: tone }}>{kind}</span>

                {/* bottom-left: the offerer's face */}
                {offering.authorName && (
                    <span title={offering.authorName}
                        className="absolute bottom-1.5 left-1.5 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-emerald-600 text-[11px] font-bold text-white shadow-md">
                        {offering.authorPhoto
                            ? <Picture size={480} src={offering.authorPhoto} className="h-full w-full object-cover" alt={offering.authorName} referrerPolicy="no-referrer" />
                            : offering.authorName.charAt(0).toUpperCase()}
                    </span>
                )}

                {/* bottom-right: love this offering, and the appreciation it hopes for beneath. The
                    heart is rendered inline (a <span role=button>) so it never nests a <button>
                    inside the card's own button. */}
                <span className="absolute bottom-1.5 right-1.5 flex flex-col items-end gap-1">
                    <LoveButton
                        inline
                        collection="pulses"
                        id={offering.id}
                        initialCount={offering.loveCount || 0}
                        noun="love_this_offering"
                        className="rounded-full px-1.5 py-0.5 text-white"
                        activeClassName="bg-black/30 backdrop-blur-sm"
                        iconClassName="[&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-red-500 drop-shadow"
                    />
                    {light > 0 && (
                        <span title={t('offer_suggested_title')} className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-black leading-tight text-amber-950">
                            <span className="[&>svg]:h-2.5 [&>svg]:w-2.5"><Icons.Sun /></span> {formatLight(light, coin)}
                        </span>
                    )}
                </span>
            </div>

            {/* The row stretches its cards to the tallest; this block grows into what is left. */}
            <div className="min-w-0 flex-1 p-2.5">
                <p dir="auto" className={`truncate text-base font-light tracking-wide ${isDark ? 'text-slate-100' : 'text-slate-800 dark:text-slate-100'}`}>{offering.title}</p>
                {offering.authorName && (
                    <p dir="auto" className={`truncate text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{offering.authorName}</p>
                )}
                {words && (
                    <>
                        <div className={`mt-1.5 border-t ${isDark ? 'border-slate-800/60' : 'border-slate-100 dark:border-slate-800'}`} />
                        <p dir="auto" className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-slate-400">{words}</p>
                    </>
                )}
            </div>
        </button>
    );
};
