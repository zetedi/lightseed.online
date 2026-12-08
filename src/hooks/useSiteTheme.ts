import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Community, Lightseed } from '../types';
import { isSeedShellHost, useConfig } from './useConfig';
import { normalizeTheme } from '../utils/theme';
import { PALETTE_REACH_ATTR, paletteReaches } from '../domain/paletteReach';
import { patternTile } from '../domain/patternTile';

export type ThemeModePreference = 'light' | 'dark' | null;

// The whole shell's theming, extracted from App verbatim: resolves the effective theme + dark mode
// from the node config, the (optional) impersonated community and the signed-in user's personal
// site theme; applies the CSS custom properties to <html>; persists the light/dark preference; and
// builds the sacred-geometry background. `config` is passed in (App also reads name/inviteOnly off
// it) so useConfig stays a single call in the shell.
export function useSiteTheme(params: {
  config: ReturnType<typeof useConfig>;
  impersonatedCommunity: Community | null;
  lightseed: Lightseed | null;
  personalSiteTheme: any;
  personalSiteLogoUrl: string;
  personalSiteInherit?: boolean;
}) {
  const { config, impersonatedCommunity, lightseed, personalSiteTheme, personalSiteLogoUrl, personalSiteInherit } = params;

  const [themeModePreference, setThemeModePreference] = useState<ThemeModePreference>(() => {
    const savedMode = localStorage.getItem('lifeseed_theme_mode');
    if (savedMode === 'light' || savedMode === 'dark') return savedMode;

    const legacyNightMode = localStorage.getItem('lifeseed_night_mode');
    if (legacyNightMode === 'true') return 'dark';
    if (legacyNightMode === 'false') return 'light';

    return null;
  });
  // While viewing as a community, the community's own branding wins over the
  // signed-in user's personal site theme/logo. And when the user chose to INHERIT
  // (ring 2026-08-24), the personal palette rests entirely: every garden dresses the
  // site in its own colors, wherever they stand.
  const personalActive = !impersonatedCommunity && lightseed && !personalSiteInherit;
  const configuredTheme = personalActive && personalSiteTheme
    ? normalizeTheme(personalSiteTheme, config.theme)
    : config.theme;
  const configuredLogoUrl = personalActive && personalSiteLogoUrl && isSeedShellHost(window.location.hostname)
    ? personalSiteLogoUrl
    : config.logoUrl;
  const effectiveThemeMode = themeModePreference || configuredTheme.mode || 'light';
  // A theme authored DARK keeps its own night (ring 2026-09-07): its background, surface and
  // text are what its keeper chose. The slate night is only for a LIGHT theme the viewer
  // turned down — before this, every dark view wore slate and a dark theme's background dial
  // changed nothing anyone could see.
  const authoredDark = configuredTheme.mode === 'dark';
  const effectiveTheme = effectiveThemeMode === 'dark' ? {
    ...configuredTheme,
    background: authoredDark ? configuredTheme.background : '#020617',
    surface: authoredDark ? (configuredTheme.surface || '#0f172a') : '#0f172a',
    text: authoredDark ? (configuredTheme.text || '#e2e8f0') : '#e2e8f0',
    neutral: authoredDark ? (configuredTheme.neutral || '#cbd5e1') : '#cbd5e1',
    mode: 'dark' as const,
  } : {
    ...configuredTheme,
    background: configuredTheme.mode === 'dark' ? '#ffffff' : configuredTheme.background,
    surface: configuredTheme.mode === 'dark' ? '#ffffff' : (configuredTheme.surface || '#ffffff'),
    text: configuredTheme.mode === 'dark' ? '#0f172a' : (configuredTheme.text || '#0f172a'),
    neutral: configuredTheme.mode === 'dark' ? '#334155' : configuredTheme.neutral,
    mode: 'light' as const,
  };
  const effectiveIsDark = effectiveTheme.mode === 'dark';
  // THE PALETTE REACHES THE PAGE (ring 2026-09-14): the viewed community's dial, else the
  // host's — unless a PERSONAL palette is what the page wears (a signed-in hand with a site
  // theme of its own and no inherit): a personal palette never reaches.
  const personalThemeActive = !!(personalActive && personalSiteTheme);
  const paletteReach = impersonatedCommunity ? paletteReaches(impersonatedCommunity) : (!personalThemeActive && paletteReaches(config));

  useEffect(() => {
    // effectiveTheme is a fresh object literal every render (always truthy), so the effect keys
    // on its primitive fields; only the fields read here are used.
    const root = document.documentElement;
    root.style.setProperty('--color-primary', effectiveTheme.primary);
    root.style.setProperty('--color-secondary', effectiveTheme.secondary);
    root.style.setProperty('--color-accent', effectiveTheme.accent);
    root.style.setProperty('--color-background', effectiveTheme.background);
    root.style.setProperty('--color-surface', effectiveTheme.surface || '#ffffff');
    root.style.setProperty('--color-text', effectiveTheme.text || '#0f172a');
    root.dataset.mode = effectiveIsDark ? 'dark' : 'light';
    if (paletteReach) root.dataset.palette = PALETTE_REACH_ATTR; else delete root.dataset.palette;
  }, [effectiveTheme.primary, effectiveTheme.secondary, effectiveTheme.accent, effectiveTheme.background, effectiveTheme.surface, effectiveTheme.text, effectiveIsDark, paletteReach]);

  useEffect(() => {
    if (localStorage.getItem('lifeseed_theme_mode') === null && localStorage.getItem('lifeseed_night_mode') === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs to the node's theme mode when it changes and the user has no saved preference
      setThemeModePreference(null);
    }
  }, [configuredTheme.mode]);

  const toggleNightMode = () => {
    setThemeModePreference(prev => {
      const currentMode = prev || configuredTheme.mode || 'light';
      const next = currentMode === 'dark' ? 'light' : 'dark';
      localStorage.setItem('lifeseed_theme_mode', next);
      localStorage.setItem('lifeseed_night_mode', String(next === 'dark'));
      return next;
    });
  };

  // THE GROUND'S PATTERN (ring 2026-12-08, the mark): the place's own choice, already read
  // through the law of who may wear the yantra (domain/charterMark patternOf, in useConfig);
  // domain/patternTile draws it. Plain = the ground's colour alone.
  const bgHex = effectiveTheme.background;
  const tile = patternTile(config.pattern, bgHex, effectiveIsDark);
  const backgroundStyle = tile ? {
    backgroundColor: bgHex,
    backgroundImage: `url("${tile.image}")`,
    backgroundSize: tile.size,
    backgroundRepeat: 'repeat',
    backgroundPosition: 'center center',
    backgroundAttachment: 'fixed',
  } : { backgroundColor: bgHex };

  return { effectiveTheme, effectiveIsDark, configuredLogoUrl, toggleNightMode, backgroundStyle: backgroundStyle as CSSProperties };
}
