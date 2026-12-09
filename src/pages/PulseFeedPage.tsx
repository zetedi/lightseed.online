import React from 'react';
import { SectionHeader } from '../components/ui/SectionHeader';
import { PulseCard } from '../components/pulse/PulseCard';
import { Loading } from '../components/ui/Loading';
import { ViewDensityToggle } from '../components/ui/ViewDensityToggle';
import { ListBox } from '../components/ui/ListBox';
import { useListDensity, densityGridClass } from '../hooks/useListDensity';
import type { Pulse, Lightseed } from '../types';
import { EmptyLine } from '../components/ui/EmptyState';

// A presentational feed of PulseCards under the coloured header band. Shared by the Events and
// Pulses tabs — the shell supplies data + handlers; the page owns its reading density (rows /
// cards / mini), remembered per tab.
interface PulseFeedPageProps {
  title: string;            // screen-reader name; shown in the mobile nav, not here
  tone: string;             // the active menu item's colour — band and pill are one surface
  densityKey: string;       // localStorage slot ('events' | 'pulses')
  searchBox?: React.ReactNode;
  action?: React.ReactNode;
  items: Pulse[];
  emptyText: string;
  loadingMore: boolean;
  lightseed: Lightseed | null;
  onMatch: (p: Pulse) => void;
  onView: (p: Pulse) => void;
  pattern?: boolean;
  // At the BIG-CARDS density only ('cards'), an override card per item — the events tab
  // renders the shared EventCard here; the smaller densities keep the PulseCard.
  renderBigCard?: (item: Pulse) => React.ReactNode;
  tabs?: React.ReactNode;   // a full-width tab strip above the band (offerings ⇄ beds)
  searchOnTablet?: boolean; // unfold the full search from tablet (roomy pages)
  besideSearch?: React.ComponentProps<typeof SectionHeader>['besideSearch']; // a chip beside the folded search (phones)
  fg?: string;              // the band's text/icon colour (tabFg); dark on the solar gold
  // The same items as a calendar (the events tab, ring 2026-12-09): when given it stands in the
  // list's place, and the density switch rests — a month has one density.
  calendar?: React.ReactNode;
}

export const PulseFeedPage = ({
  title, tone, densityKey, searchBox, action, items, emptyText, loadingMore, lightseed, onMatch, onView, pattern, renderBigCard, tabs, searchOnTablet, fg, besideSearch, calendar,
}: PulseFeedPageProps) => {
  const [density, setDensity] = useListDensity(densityKey);
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      <SectionHeader
        title={title}
        tone={tone}
        footer={searchBox}
        besideSearch={besideSearch}
        toggle={calendar ? undefined : <ViewDensityToggle value={density} onChange={setDensity} dark={!!fg && fg !== '#ffffff'} />}
        action={action}
        pattern={pattern}
        tabs={tabs}
        searchOnTablet={searchOnTablet}
        fg={fg}
      >
        <ListBox tone={tone}>
          {calendar ?? <>
          <div className={densityGridClass(density)}>
            {items.length === 0 && !loadingMore ? (
              <EmptyLine>{emptyText}</EmptyLine>
            ) : (
              items.map(item => (
                <div key={item.id}>
                  {density === 'cards' && renderBigCard
                    ? renderBigCard(item)
                    : <PulseCard pulse={item} lightseed={lightseed} onMatch={onMatch} onView={onView} density={density} />}
                </div>
              ))
            )}
          </div>
          {loadingMore && <div className="mt-6 flex justify-center"><Loading /></div>}
          </>}
        </ListBox>
      </SectionHeader>
    </div>
  );
};
