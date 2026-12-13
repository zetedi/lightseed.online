import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPersonName } from '@backend';
import {
  getMyPaidMembership, getNodePaidPlan, getPaidMembersOf, getPaidPaymentsOf, managePaidMembership, refreshPaidMembership,
  setCommunityPaidPlan, setNodePaidPlan, startPaidMembership,
} from '@backend/paidMembership';
import {
  PAID_RETURN_PARAM, nodePaidPlanOf, paidPlanDraft, paidPlanOf, paidReturnOf, paidStands, paidYearRanOut,
  type PaidLevel, type PaidMembership, type PaidPayment, type PaidPlan,
} from '../domain/paidMembership';
import type { Community } from '../types';
import { showAlert } from '../services/dialogBus';
import { isTranslationKey } from '../utils/translations';

// THE PAID MEMBERSHIP, FOR THE FACES (domain/paidMembership, ring 2026-12-13). The community's
// panel and the node's settings read and act through these hooks, never by their own hand
// (eslint.faces-ratchet). Nothing here decides anything: the plan is read through the law, a
// standing is what the node holds, and taking a level only asks the node for the rail's page.

export type PaidDraft = Parameters<typeof paidPlanDraft>[0];
export interface PaidMemberRow extends PaidMembership { name: string }

// A refusal arrives as an Error whose message is a dictionary key; anything else is said plainly.
const sayFailure = (e: unknown, fallback: 'err_paid' | 'err_paid_save') => {
  const message = e instanceof Error ? e.message : '';
  void showAlert(isTranslationKey(message) ? message : fallback);
};

// Where the being came from: READ from the address while the page is drawn (a reading only: a
// drawing may be thrown away and made again), and TAKEN OFF it once the page stands, so a reload
// does not ask again. It names only the way back; what stands is asked of the node.
const readReturn = () => (typeof window === 'undefined' ? null : paidReturnOf(window.location.search));
const forgetReturn = () => {
  if (!paidReturnOf(window.location.search)) return;
  const params = new URLSearchParams(window.location.search);
  params.delete(PAID_RETURN_PARAM);
  const rest = params.toString();
  window.history.replaceState(window.history.state, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash);
};
// Did the address bring the being back from the rail's page? (The profile opens on the members' room then.)
export const cameBackFromPaying = (): boolean => typeof window !== 'undefined' && paidReturnOf(window.location.search) !== null;

const RETURN_ASKS = 6;          // how often the node is asked again after the way back
const RETURN_ASK_EVERY_MS = 2500;

export const usePaidMembership = (community: Community, uid: string | undefined, keeps: boolean, onCommunityUpdate?: (updates: Partial<Community>) => void) => {
  const [nodeRaw, setNodeRaw] = useState<unknown>(undefined); // undefined until read
  const [mine, setMine] = useState<{ communityId: string; uid: string; membership: PaidMembership | null } | null>(null);
  const [kept, setKept] = useState<{ communityId: string; members: PaidMemberRow[]; payments: PaidPayment[] } | null>(null);
  const [busy, setBusy] = useState<'take' | 'manage' | 'save' | null>(null);
  const [taking, setTaking] = useState<PaidLevel | null>(null); // which level's page is being opened
  const [returned] = useState(readReturn);
  const [confirming, setConfirming] = useState(returned === 'paid');
  const [nonce, setNonce] = useState(0);
  const reasked = useRef(false);
  useEffect(() => { if (returned) forgetReturn(); }, [returned]);

  useEffect(() => {
    let alive = true;
    getNodePaidPlan().then(raw => { if (alive) setNodeRaw(raw ?? null); }).catch(() => { if (alive) setNodeRaw(null); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getMyPaidMembership(community.id, uid)
      .then(membership => { if (alive) setMine({ communityId: community.id, uid, membership }); })
      .catch(() => { if (alive) setMine({ communityId: community.id, uid, membership: null }); });
    return () => { alive = false; };
  }, [community.id, uid, nonce]);

  // THE WAY BACK: the node is asked to ask the rail, a few times, until the standing it holds stands.
  useEffect(() => {
    if (returned !== 'paid' || !uid) return;
    let alive = true;
    (async () => {
      for (let asked = 0; alive && asked < RETURN_ASKS; asked++) {
        try {
          await refreshPaidMembership(community.id);
          const membership = await getMyPaidMembership(community.id, uid);
          if (!alive) return;
          setMine({ communityId: community.id, uid, membership });
          if (paidStands(membership)) break;
        } catch { /* asked again below */ }
        await new Promise(resolve => setTimeout(resolve, RETURN_ASK_EVERY_MS));
      }
      if (alive) setConfirming(false);
    })();
    return () => { alive = false; };
  }, [returned, community.id, uid]);

  // The keepers' reading: who holds a level here, and what the rail's account received for it.
  useEffect(() => {
    if (!keeps || !uid) return;
    let alive = true;
    Promise.all([getPaidMembersOf(community.id), getPaidPaymentsOf(community.id)])
      .then(async ([members, payments]) => {
        const rows = await Promise.all(members.map(async m => ({ ...m, name: (await getPersonName(m.uid).catch(() => undefined)) || m.uid })));
        if (alive) setKept({ communityId: community.id, members: rows, payments });
      })
      .catch(() => { if (alive) setKept({ communityId: community.id, members: [], payments: [] }); });
    return () => { alive = false; };
  }, [community.id, keeps, uid, nonce]);

  const nodePlan: PaidPlan = useMemo(() => nodePaidPlanOf(nodeRaw), [nodeRaw]);
  const plan: PaidPlan = useMemo(() => paidPlanOf(nodeRaw, community.membership), [nodeRaw, community.membership]);
  const leave = useCallback(async (ask: () => Promise<string>, what: 'take' | 'manage') => {
    setBusy(what);
    try { window.location.assign(await ask()); } // the rail's own page; the being comes back by its link
    // A refusal may mean the node has just learned what stands (a payment settled in the asking): read again.
    catch (e) { sayFailure(e, 'err_paid'); setBusy(null); setTaking(null); setNonce(n => n + 1); }
  }, []);
  // A BEING WHO STEPS BACK from the rail's page with the browser's own arrow may be shown this page
  // as it was left (kept whole in memory), its buttons still waiting. They are freed, and the
  // standing is read again: the way back by the arrow carries no word of what happened there.
  useEffect(() => {
    const shown = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(null); setTaking(null); setNonce(n => n + 1); } };
    window.addEventListener('pageshow', shown);
    return () => window.removeEventListener('pageshow', shown);
  }, []);
  const take = useCallback((level: PaidLevel) => { setTaking(level); return leave(() => startPaidMembership(community.id, level), 'take'); }, [community.id, leave]);
  const manage = useCallback(() => leave(() => managePaidMembership(community.id), 'manage'), [community.id, leave]);
  const save = useCallback(async (draft: PaidDraft): Promise<boolean> => {
    setBusy('save');
    try {
      const stored = paidPlanDraft(draft);
      await setCommunityPaidPlan(community.id, stored);
      onCommunityUpdate?.({ membership: stored });
      return true;
    } catch (e) { sayFailure(e, 'err_paid_save'); return false; } finally { setBusy(null); }
  }, [community.id, onCommunityUpdate]);

  const own = mine && mine.communityId === community.id && mine.uid === uid ? mine : null;
  // WHAT THE NODE HOLDS MAY BE OLDER THAN THE RAIL'S TRUTH. Once per visit the node is asked to
  // ask the rail again: on the way back from the page where a standing is managed, and when a
  // standing's year has run out with no word of renewal or ending heard (an event that never came).
  const held = own?.membership ?? null;
  useEffect(() => {
    if (!uid || reasked.current) return;
    if (returned !== 'back' && !paidYearRanOut(held, Date.now())) return;
    reasked.current = true;
    refreshPaidMembership(community.id).then(() => setNonce(n => n + 1)).catch(() => { /* the record shown is the node's, as before */ });
  }, [returned, held, community.id, uid]);
  const ofHere = kept && kept.communityId === community.id ? kept : null;
  return {
    read: nodeRaw !== undefined,                       // the node's plan has been read
    nodeOffers: nodePlan.enabled, nodePlan, plan,
    membership: own ? own.membership : null,
    membershipRead: !uid || own !== null,
    returned, confirming,
    members: ofHere ? ofHere.members : null, payments: ofHere ? ofHere.payments : null,
    busy, taking, take, manage, save,
    reload: useCallback(() => setNonce(n => n + 1), []),
  };
};

// THE NODE'S PLAN, for its keeper's settings (staff-written: rules config/membership, the node's seed.rule_config).
export const useNodePaidPlan = () => {
  const [raw, setRaw] = useState<unknown>(undefined);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let alive = true;
    getNodePaidPlan().then(r => { if (alive) setRaw(r ?? null); }).catch(() => { if (alive) setRaw(null); });
    return () => { alive = false; };
  }, []);
  const save = useCallback(async (draft: PaidDraft): Promise<boolean> => {
    setSaving(true);
    try {
      const stored = paidPlanDraft(draft);
      await setNodePaidPlan(stored);
      setRaw(stored);
      return true;
    } catch (e) { sayFailure(e, 'err_paid_save'); return false; } finally { setSaving(false); }
  }, []);
  return { read: raw !== undefined, plan: useMemo(() => nodePaidPlanOf(raw), [raw]), saving, save };
};
