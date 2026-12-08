import React, { useState, useEffect } from 'react';
import { Icons } from '../ui/Icons';
import { OutwardLink } from '../ui/OutwardLink';
import type { Community } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { headerSurface } from '../../domain/themeSurface';
import { LegalModal, type LegalDoc } from './LegalModal';
import { CharterMarkBadge } from '../community/CharterMark';
import { subscribeToNewsletter, setNewsletterSubscription, listenToUserProfile } from '@backend';
import { useSession } from '../../contexts/SessionContext';
import { charter } from '../../config/charter';
import { isSubscriberEmail, subscribedToPlace, subscribeSeatOf, canReleaseFromFooter } from '../../domain/newsletter';
import { notify } from '../ui/Toast';
import { speak } from '../../utils/translations';

// Normalise a stored value (a full URL, a @handle, or a phone number) into a link.
const toUrl = (raw: string | undefined, kind: 'instagram' | 'telegram' | 'whatsapp' | 'website'): string => {
  const v = (raw || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (kind === 'instagram') return `https://instagram.com/${v.replace(/^@/, '')}`;
  if (kind === 'telegram') return `https://t.me/${v.replace(/^@/, '')}`;
  if (kind === 'whatsapp') return `https://wa.me/${v.replace(/[^0-9]/g, '')}`;
  return `https://${v}`;
};

// The site footer. Social links come from the active/host community's settings, so each
// community (or the node) curates its own. Renders only the links that are set. Themed to match
// the navigation header (same surface colours).
export const Footer = ({ community, theme, isDark = false }: { community?: Community | null; theme?: any; isDark?: boolean }) => {
  const { t } = useLanguage();
  const surface = headerSurface(theme, isDark);
  const s = community?.socialLinks || {};
  const links: { href: string; label: string; icon: React.ReactNode }[] = [
    { href: toUrl(s.instagram, 'instagram'), label: 'Instagram', icon: <Icons.Instagram size={22} /> },
    { href: toUrl(s.telegram, 'telegram'), label: 'Telegram', icon: <Icons.Telegram size={22} /> },
    { href: toUrl(s.whatsapp, 'whatsapp'), label: 'WhatsApp', icon: <Icons.WhatsApp size={22} /> },
    { href: toUrl(s.website, 'website'), label: 'Website', icon: <Icons.Globe /> },
  ].filter(l => l.href);

  // With no community at this door, the footer names the DOOR (its hostname), never the node —
  // an unclaimed door must not wear another place's name (2026-09-09).
  const name = community?.name || (typeof window !== 'undefined' ? window.location.hostname.replace(/^www\./, '') : 'lightseed');
  const year = `2019–${new Date().getFullYear()}`;

  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);

  // THE LETTER OF A PLACE (ring 2026-09-08): the footer is where a visitor subscribes — to the
  // letter of the place they stand on (the host community's canonical domain), never to a
  // node-wide list. Unsubscribing lives in each letter (one click) and in the profile.
  const place = community?.domain || (typeof window !== 'undefined' ? window.location.hostname : '');
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  // ALREADY ON THE LIST (domain/newsletter): a page that asks someone to subscribe to a letter
  // they already receive has not read its own records. Signed out, we cannot know — so we ask.
  const { lightseed } = useSession();
  const [alreadyHere, setAlreadyHere] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the standing when signing out or moving to another door
    setAlreadyHere(false);
    if (!lightseed?.uid || !place) return;
    return listenToUserProfile(lightseed.uid, data => setAlreadyHere(subscribedToPlace(data, place, charter.domain)));
  }, [lightseed?.uid, place]);
  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubscriberEmail(email)) { notify(speak('invalid_email'), 'error'); return; }
    setSubscribing(true);
    try {
      await subscribeToNewsletter(email, place);
      notify(`🌱 ${speak('subscribed_success')} ${email.trim()}`);
      setEmail('');
    } catch {
      notify(speak('subscription_failed'), 'error');
    }
    setSubscribing(false);
  };
  // ONE LINK FOR THE SIGNED-IN (domain/newsletter subscribeSeatOf, ring 2026-10-19): the account's
  // own address subscribes, through the same hand as the profile's toggle, so the profile mirror
  // flips `alreadyHere` the moment it lands and the confirmation letter goes out.
  const seat = subscribeSeatOf({ place, subscribed: alreadyHere, accountEmail: lightseed?.email });
  // The same link the other way: a being told they receive the letter lets it go here too.
  const canRelease = canReleaseFromFooter({ subscribed: alreadyHere, accountEmail: lightseed?.email });
  const setMySubscription = async (subscribe: boolean) => {
    if (!lightseed?.uid || !lightseed.email || subscribing) return;
    setSubscribing(true);
    try {
      await setNewsletterSubscription(lightseed.uid, lightseed.email, subscribe, place);
      notify(subscribe ? `🌱 ${speak('subscribed_success')} ${lightseed.email}` : speak('newsletter_unsubscribed'));
    } catch {
      notify(speak('subscription_failed'), 'error');
    }
    setSubscribing(false);
  };
  const footerLink = 'font-bold underline decoration-dotted underline-offset-2 transition-opacity hover:opacity-100 disabled:opacity-50';
  const legal: { doc: LegalDoc; label: string }[] = [
    { doc: 'privacy', label: t('privacy') },
    { doc: 'terms', label: t('terms') },
    { doc: 'imprint', label: t('imprint') },
  ];

  return (
    // Everything centred and stacked: the socials, then the brand line, then the legal links.
    // pb-24 on mobile keeps this clear of the fixed care droplet at the bottom-left.
    <footer className="relative z-10 border-t px-6 pb-24 pt-4 sm:pb-4"
            style={{ backgroundColor: surface.background, color: surface.text, borderColor: surface.border }}>
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2.5 text-center">
        {links.length > 0 && (
          <div className="flex items-center gap-2">
            {links.map(l => (
              <OutwardLink href={l.href} key={l.label}    title={l.label} aria-label={l.label}
                 className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${surface.isDark ? 'bg-white/10 hover:bg-white/20 dark:bg-slate-900/10' : 'bg-black/5 hover:bg-black/10'}`}
                 style={{ borderColor: surface.border }}>
                {l.icon}
              </OutwardLink>
            ))}
          </div>
        )}

        {/* The letter of this place — subscribe here; unsubscribe in the letter or the profile.
            A being already on the list is simply told so, in one quiet line. */}
        {seat === 'told' && (
          <p className="text-[11px]" style={{ color: surface.muted }}>
            {t('footer_already_subscribed').replace('{place}', name)}
            {canRelease && (
              <>
                <span className="mx-1.5 opacity-40">·</span>
                <button type="button" onClick={() => setMySubscription(false)} disabled={subscribing} title={lightseed?.email || ''} className={footerLink} style={{ opacity: 0.85 }}>
                  {t('footer_unsubscribe_cta')}
                </button>
              </>
            )}
          </p>
        )}
        {seat === 'one_click' && (
          <p className="text-[11px]" style={{ color: surface.muted }}>
            {t('footer_subscribe_label').replace('{place}', name)}
            <span className="mx-1.5 opacity-40">·</span>
            <button type="button" onClick={() => setMySubscription(true)} disabled={subscribing} title={lightseed?.email || ''} className={footerLink} style={{ opacity: 0.85 }}>
              {t('footer_subscribe_cta')}
            </button>
          </p>
        )}
        {seat === 'ask_email' && (
          <form onSubmit={subscribe} className="flex w-full max-w-sm flex-col items-center gap-1.5">
            <label htmlFor="footer-subscribe" className="text-[11px]" style={{ color: surface.muted }}>{t('footer_subscribe_label').replace('{place}', name)}</label>
            <div className="flex w-full items-center gap-2">
              <input id="footer-subscribe" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t('footer_subscribe_ph')} autoComplete="email" disabled={subscribing}
                     className={`h-9 min-w-0 flex-1 rounded-full border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 ${surface.isDark ? 'bg-white/10 text-white placeholder-white/50 dark:bg-slate-900/10' : 'bg-white text-slate-800 placeholder-slate-400 dark:bg-slate-900 dark:text-slate-100'}`}
                     style={{ borderColor: surface.border }} />
              <button type="submit" disabled={subscribing || !email} className="h-9 shrink-0 rounded-full btn-theme px-4 text-xs font-bold text-white transition-colors disabled:opacity-50">{t('footer_subscribe_cta')}</button>
            </div>
          </form>
        )}

        {/* The brand line, below the socials, in the middle. */}
        <p className="text-xs leading-relaxed" style={{ color: surface.muted }}>
          <span className="italic">{t('tagline')}</span>
          <span className="mx-1.5 opacity-40">·</span>
          <span dir="ltr" className="font-bold not-italic" style={{ color: surface.border }}>.seed</span>
          <span className="mx-1.5 opacity-40">·</span>{name}
          <span className="mx-1.5 opacity-40">·</span>{year}
        </p>

        {/* The charter's mark (domain/charterMark): only where this place chose to show it and an
            attestation stands — a door to the community that gave it. */}
        <div className="text-[11px]" style={{ color: surface.muted }}>
          <CharterMarkBadge community={community} className="inline-flex items-center gap-1.5 font-bold opacity-80 transition-opacity hover:opacity-100" />
        </div>

        {/* Privacy · Terms · Imprint — each opens in a responsive modal. */}
        <div className="flex items-center gap-3 text-[11px]" style={{ color: surface.muted }}>
          {legal.map((l, i) => (
            <React.Fragment key={l.doc}>
              {i > 0 && <span className="opacity-30">·</span>}
              <button type="button" onClick={() => setLegalDoc(l.doc)} className="transition-opacity hover:opacity-100 hover:underline" style={{ opacity: 0.75 }}>{l.label}</button>
            </React.Fragment>
          ))}
        </div>
      </div>

      {legalDoc && <LegalModal doc={legalDoc} nodeName={name} onClose={() => setLegalDoc(null)} />}
    </footer>
  );
};
