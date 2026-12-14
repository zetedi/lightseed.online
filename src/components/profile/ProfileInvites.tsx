import React, { useId, useState, useEffect, useCallback } from 'react';
import type { InvitePageCursor } from '@backend';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { createNetworkInvite, getSentInvites, getInviteRequests, approveInviteRequest, declineInviteRequest, triggerSystemEmail } from '@backend';
import { SectionTitle } from '../ui/SectionTitle';
import { ProfileInviteBanners } from './ProfileInviteBanners';
import { Modal, submitForm } from '../ui/Modal';
import { speak } from '../../utils/translations';
import { EmptyState } from '../ui/EmptyState';

// The invite documents are schemaless in Firestore; these are the fields this tab reads.
interface SentInvite {
  id: string;
  email: string;
  status: string;
}

interface InviteRequest {
  id: string;
  email: string;
  reason?: string;
  status: string;
}

interface ProfileInvitesProps {
  uid: string;
  isSuperAdmin: boolean;
  // Invitations unlock once the user has planted a tree (superadmins are exempt).
  hasTrees: boolean;
  // Live allotment — kept in the shell, where the profile listener writes it.
  invitesRemaining: number;
  // Surfaces notices via the shell's shared dialog modal.
  // The snackbar (ui/Toast): a saved setting says so in passing, never in a modal.
  notify: (message: string, kind?: 'success' | 'error') => void;
}

// Invitations tab — send network invites, review sent ones, and (superadmin) handle join requests.
export const ProfileInvites: React.FC<ProfileInvitesProps> = ({ uid, isSuperAdmin, hasTrees, invitesRemaining, notify }) => {
  const { t } = useLanguage();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  // The invitation's form: its id (its send sits in the modal's pinned row); it opens empty, so
  // any word in it is a pending change, and letting it go empties it.
  const inviteFormId = useId();
  const closeInvite = () => { setShowInviteModal(false); setInviteEmail(''); setInviteMessage(''); };

  const [sentInvites, setSentInvites] = useState<SentInvite[]>([]);
  const [sentCursor, setSentCursor] = useState<InvitePageCursor | null>(null);
  const [sentHasMore, setSentHasMore] = useState(false);
  const [inviteRequests, setInviteRequests] = useState<InviteRequest[]>([]);
  const [reqCursor, setReqCursor] = useState<InvitePageCursor | null>(null);
  const [reqHasMore, setReqHasMore] = useState(false);
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);
  const [showDeclinedRequests, setShowDeclinedRequests] = useState(false);

  const refreshSentInvites = useCallback(() => {
    getSentInvites(uid).then(res => { setSentInvites(res.items); setSentCursor(res.lastDoc); setSentHasMore(res.hasMore); }).catch(() => {});
  }, [uid]);
  useEffect(() => { refreshSentInvites(); }, [refreshSentInvites]);

  const loadMoreSentInvites = () => {
    if (!sentCursor) return;
    getSentInvites(uid, sentCursor).then(res => { setSentInvites(prev => [...prev, ...res.items]); setSentCursor(res.lastDoc); setSentHasMore(res.hasMore); }).catch(() => {});
  };

  const refreshInviteRequests = useCallback(() => {
    if (!isSuperAdmin) return;
    getInviteRequests().then(res => { setInviteRequests(res.items); setReqCursor(res.lastDoc); setReqHasMore(res.hasMore); }).catch(() => {});
  }, [isSuperAdmin]);
  useEffect(() => { refreshInviteRequests(); }, [refreshInviteRequests]);

  const loadMoreInviteRequests = () => {
    if (!isSuperAdmin || !reqCursor) return;
    getInviteRequests(reqCursor).then(res => { setInviteRequests(prev => [...prev, ...res.items]); setReqCursor(res.lastDoc); setReqHasMore(res.hasMore); }).catch(() => {});
  };

  const setRequestStatusLocal = (id: string, status: string) =>
    setInviteRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));

  const handleApproveRequest = async (id: string) => {
    setRequestBusyId(id);
    try { await approveInviteRequest(id, uid); setRequestStatusLocal(id, 'approved'); notify(speak('invitation_sent')); }
    catch (e: any) { notify(e?.message || t('err_invite_approve'), 'error'); }
    setRequestBusyId(null);
  };

  const handleDeclineRequest = async (req: InviteRequest) => {
    setRequestBusyId(req.id);
    try {
      // A kind rejection — they're welcome to ask again with more context.
      try {
        await triggerSystemEmail(req.email, t('invite_reject_subject'), t('invite_reject_body'), uid);
      } catch (mailErr) { console.warn('Kind rejection email failed', mailErr); }
      await declineInviteRequest(req.id);
      setRequestStatusLocal(req.id, 'declined');
    } catch (e: any) { notify(e?.message || t('err_invite_decline'), 'error'); }
    setRequestBusyId(null);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setSendingInvite(true);
    try {
      const outcome = await createNetworkInvite(inviteEmail, uid, inviteMessage, { unlimited: isSuperAdmin });
      if (outcome.alreadyMember) {
        notify('🌳 ' + t('invite_already_member'));
      } else {
        refreshSentInvites();
        notify(outcome.alreadyInvited
          ? t('invite_already_invited')
          : t('invite_sent'));
        setShowInviteModal(false);
        setInviteEmail('');
        setInviteMessage('');
      }
    } catch (e: any) {
      notify(e.message || t('err_invite_send'), 'error');
    }
    setSendingInvite(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle title={t('invitations')} sub={t('invites_sub')} />
        {/* The invitations addressed to YOU come first, under the title (Zoltán, 2026-09-29):
            tree circle seats and communities asking for one of your trees — answered here, where
            invitations live, no longer as a banner above every tab. */}
        <ProfileInviteBanners uid={uid} notify={notify} />
        {(!hasTrees && !isSuperAdmin) ? (
          <EmptyState icon={<Icons.Tree />}>{t('invites_plant_first')}</EmptyState>
        ) : (
          <div className="rounded-2xl border border-slate-100 p-5 space-y-3 dark:border-slate-800">
            <p className="text-sm text-slate-500">{t('invites_remaining')}: <span className="font-bold text-emerald-600 dark:text-emerald-300">{isSuperAdmin ? t('unlimited') : invitesRemaining}</span></p>
            <p className="text-xs text-slate-400">{t('invites_email_note')}</p>
            <button onClick={() => setShowInviteModal(true)} disabled={!isSuperAdmin && invitesRemaining <= 0} className="flex items-center gap-2 btn-theme text-white px-4 py-2 rounded-lg font-bold text-xs transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"><Icons.UserPlus /> <span>{t('send_invite')}</span></button>
          </div>
        )}
      </div>

      {/* Invitations you've sent */}
      {(hasTrees || isSuperAdmin) && (
        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">{t('sent_invitations')}</h4>
          {sentInvites.length === 0 ? (
            <p className="text-xs text-slate-400">{t('invites_none_sent')}</p>
          ) : (
            <div className="space-y-2">
              {sentInvites.map(inv => (
                <div key={inv.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{inv.email}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${inv.status === 'accepted' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'}`}>{inv.status === 'accepted' ? t('joined') : t('pending')}</span>
                </div>
              ))}
            </div>
          )}
          {sentHasMore && (
            <button onClick={loadMoreSentInvites} className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:border-slate-700">{t('load_more')}</button>
          )}
        </div>
      )}

      {/* Invite requests — people asking to join (super-admin) */}
      {isSuperAdmin && (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500">{t('invite_requests')}</h4>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-slate-500">
                <input type="checkbox" checked={showDeclinedRequests} onChange={e => setShowDeclinedRequests(e.target.checked)} className="h-3.5 w-3.5 rounded text-emerald-600 focus:ring-emerald-500 dark:text-emerald-300" />
                {t('show_declined')}
              </label>
              <button onClick={refreshInviteRequests} className="text-xs font-bold text-slate-400 hover:text-slate-700">{t('refresh')}</button>
            </div>
          </div>
          {(() => {
            const visible = inviteRequests.filter(r => r.status !== 'declined' || showDeclinedRequests);
            return visible.length === 0 ? (
              <p className="text-xs text-slate-400">{showDeclinedRequests ? t('invites_no_requests') : t('invites_no_requests_review')}</p>
            ) : (
              <div className="space-y-2">
                {visible.map(req => (
                  <div key={req.id} className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/60">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{req.email}</p>
                      {req.reason && <p className="mt-0.5 line-clamp-3 text-xs italic text-slate-500">“{req.reason}”</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {req.status === 'pending' ? (
                        <>
                          <button onClick={() => handleApproveRequest(req.id)} disabled={requestBusyId === req.id} className="rounded-full btn-theme px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">{requestBusyId === req.id ? '…' : t('invite_short')}</button>
                          <button onClick={() => handleDeclineRequest(req)} disabled={requestBusyId === req.id} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700">{t('decline')}</button>
                        </>
                      ) : (
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${req.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-slate-200 text-slate-500 dark:bg-slate-800'}`}>{req.status === 'approved' ? t('invited') : t('offering_status_declined')}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
          {reqHasMore && (
            <button onClick={loadMoreInviteRequests} className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:border-slate-700">{t('load_more')}</button>
          )}
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <Modal title={t('send_invite')} onClose={closeInvite}
          pending={() => !!(inviteEmail.trim() || inviteMessage.trim())}
          onSave={sendingInvite ? undefined : () => submitForm(inviteFormId)}
          saveLabel="send_invite"
          footer={
            <button
              disabled={sendingInvite}
              type="submit"
              form={inviteFormId}
              className="w-full btn-theme text-white font-bold py-2 rounded-lg transition-colors shadow-lg active:scale-95 disabled:opacity-50"
            >
              {sendingInvite ? t('loading') : t('send_invite')}
            </button>
          }>
          <form id={inviteFormId} onSubmit={handleSendInvite} className="space-y-4">
            <p className="text-xs text-slate-500 mb-4">{t('invites_remaining')}: {invitesRemaining}</p>
            <input
              required
              type="email"
              placeholder={t('invite_email_placeholder')}
              className="w-full border border-slate-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:border-slate-700"
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
            />
            <textarea
              placeholder={t('invite_message_placeholder')}
              className="w-full border border-slate-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none h-24 dark:border-slate-700"
              value={inviteMessage}
              onChange={e => setInviteMessage(e.target.value)}
            />
          </form>
        </Modal>
      )}
    </div>
  );
};
