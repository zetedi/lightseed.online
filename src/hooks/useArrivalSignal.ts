import { useState } from 'react';
import { arrivalOf, firstPresence } from '../domain/arrival';

// A view's sense of being RETURNED TO (domain/arrival): a counter that bumps each time `here`
// turns true after having been false. Put it in a fetch effect's dependency list and the view
// reads again when someone comes back to it. (State adjusted during render — React's pattern
// for following a value — so no effect sets it and no frame shows the old count.)
export const useArrivalSignal = (here: boolean): number => {
  const [seen, setSeen] = useState(() => firstPresence(here));
  const now = arrivalOf(seen, here);
  if (now !== seen) setSeen(now);
  return now.arrivals;
};
