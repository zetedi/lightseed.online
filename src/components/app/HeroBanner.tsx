import React, { useRef } from 'react';
import { useScrollEdges } from '../../hooks/useScrollEdges';
import { ScrollChevrons } from '../ui/ScrollChevrons';

// THE HOME'S BANNER (ring 2026-12-08; the events banner's frame, lifted out unchanged so the
// offerings wear the same one). Full width, half a card tall: a labelled row of cards that
// scrolls sideways over the header's own surface. The outer wrapper does NOT clip, so the nav
// arrows can overhang the banner's border; the inner banner keeps overflow-hidden for its
// rounded corners. The header-colour fill is the appearance setting, framed by only the amber
// border.
export const HeroBanner = ({ title, sub, beside, surface, children }: {
    title: string;
    sub?: string;
    // A small door beside the title (the events' calendar, ring 2026-12-09), in the title's ink.
    beside?: React.ReactNode;
    // The header's actual surface (domain/themeSurface headerSurface): light where the header is
    // light, themed where a community themes it.
    surface: { background: string; text: string; muted: string };
    children: React.ReactNode;   // the cards, each `shrink-0` with its own width
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    // Fade only the side(s) that hide a card — the same source the nav arrows read, so a fade
    // shows exactly where an arrow does (and neither when everything fits).
    const { canPrev, canNext } = useScrollEdges(scrollRef, 'x');
    const mask = canPrev && canNext
        ? 'linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent)'
        : canPrev ? 'linear-gradient(to right, transparent, #000 2rem)'
        : canNext ? 'linear-gradient(to right, #000 calc(100% - 2rem), transparent)'
        : undefined;
    return (
        <div className="relative w-full">
            <div className="relative w-full overflow-hidden rounded-2xl h-80 md:h-96 border border-amber-300/70"
                 style={{ backgroundColor: surface.background }}>
                {/* Cards float over the fill, under an explicit label. */}
                <div className="relative z-10 flex h-full flex-col px-4 py-3">
                    <div className="mb-2 flex items-baseline gap-2">
                        <span className="text-sm sm:text-lg font-bold uppercase tracking-widest" style={{ color: surface.text }}>{title}</span>
                        {beside && <span className="shrink-0 self-center" style={{ color: surface.text }}>{beside}</span>}
                        {sub && <span className="truncate text-[11px]" style={{ color: surface.muted }}>{sub}</span>}
                    </div>
                    {/* A half-seen card at a scrollable edge dissolves into the fill rather than
                        being hard-cut — but only on the side that actually hides a card. The
                        vertical padding gives each card's drop-shadow room to breathe instead of
                        being clipped by the scroller's edge. */}
                    <div ref={scrollRef} className="scroll-hide-bar flex flex-1 items-stretch gap-7 overflow-x-auto py-3"
                         style={{ maskImage: mask, WebkitMaskImage: mask }}>
                        {children}
                    </div>
                </div>
            </div>
            <ScrollChevrons scrollRef={scrollRef} axis="x" />
        </div>
    );
};
