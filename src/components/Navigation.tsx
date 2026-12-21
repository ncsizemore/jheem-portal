'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CIPHER_URL, PUBLICATIONS_URL } from '@/lib/site';

const MODELS = [
  { href: '/ryan-white', label: 'Ryan White: City-Level', detail: 'Metropolitan areas nationwide' },
  { href: '/ryan-white-state-level', label: 'Ryan White: State-Level', detail: 'Statewide analysis' },
  { href: '/ryan-white-costing', label: 'ADAP Costing Analysis', detail: 'Costs and outcomes of ADAP elimination' },
  { href: '/cdc-testing', label: 'CDC Testing', detail: 'CDC-funded HIV testing in 18 states' },
  { href: '/aging', label: 'HIV Age Projections', detail: 'Aging trends among people with HIV' },
];

const MODEL_SECTIONS = [
  {
    root: '/ryan-white', label: 'Ryan White',
    links: [
      { href: '/ryan-white', label: 'Study overview', shortLabel: 'Overview' },
      { href: '/ryan-white/explorer', label: 'Explore results', shortLabel: 'Results' },
      { href: '/ryan-white/custom', label: 'Custom scenarios' },
    ],
  },
  {
    root: '/ryan-white-state-level', label: 'Ryan White: State-Level',
    links: [
      { href: '/ryan-white-state-level', label: 'Study overview', shortLabel: 'Overview' },
      { href: '/ryan-white-state-level/explorer/ajph', label: '11 States (2025–2030)', shortLabel: '11 states' },
      { href: '/ryan-white-state-level/explorer/croi', label: '30 States (2026–2031)', shortLabel: '30 states' },
      { href: '/ryan-white-state-level/custom', label: 'Custom scenarios', shortLabel: 'Custom' },
    ],
  },
  {
    root: '/cdc-testing', label: 'CDC Testing',
    links: [
      { href: '/cdc-testing', label: 'Study overview', shortLabel: 'Overview' },
      { href: '/cdc-testing/explorer', label: 'Explore results', shortLabel: 'Results' },
      { href: '/cdc-testing/custom', label: 'Custom scenarios' },
    ],
  },
];

// SHIELD appears only where a release of its results is bound (see src/config/shield.ts).
export interface ShieldNavigation { modelFit: boolean }
const SHIELD_MODEL = { href: '/shield', label: 'SHIELD: Doxy-PEP', detail: 'Doxy-PEP and syphilis in 10 metropolitan areas' };
function shieldSection({ modelFit }: ShieldNavigation) {
  return {
    root: '/shield', label: 'SHIELD',
    links: [
      { href: '/shield', label: 'Study overview', shortLabel: 'Overview' },
      { href: '/shield/explorer', label: 'Explore results', shortLabel: 'Results' },
      ...(modelFit ? [{ href: '/shield/calibration', label: 'Model fit' }] : []),
    ],
  };
}

function matchesRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navigation({ shield }: { shield?: ShieldNavigation }) {
  const pathname = usePathname();
  return <NavigationForPath key={pathname} pathname={pathname} shield={shield} />;
}

function NavigationForPath({ pathname, shield }: { pathname: string; shield?: ShieldNavigation }) {
  const models = shield ? [...MODELS.slice(0, 4), SHIELD_MODEL, ...MODELS.slice(4)] : MODELS;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(false);
  const modelsButton = useRef<HTMLButtonElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const isPublicPage = ['/', '/work-with-us', '/ryan-white', '/ryan-white-state-level', '/cdc-testing', '/aging', ...(shield ? ['/shield'] : [])].includes(pathname);
  const section = [...MODEL_SECTIONS, ...(shield ? [shieldSection(shield)] : [])].find(({ root }) => matchesRoute(pathname, root))
    ?? (pathname === '/explore' ? MODEL_SECTIONS[0] : undefined);
  const activeModel = (href: string) => matchesRoute(pathname, href)
    || (href === '/ryan-white' && pathname === '/explore')
    || (href === '/cdc-testing' && pathname === '/shiny/cdc-testing');
  const closeMenus = () => {
    setMobileOpen(false);
    setModelsOpen(false);
    // Start a destination at its heading even when a long mobile menu was scrolled.
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <>
      {isPublicPage && (
        <div className="site-affiliation bg-hopkins-blue">
          <div className="site-container flex flex-wrap items-center gap-x-2 py-2 text-[0.6875rem] leading-relaxed tracking-[0.02em] text-white/85 sm:text-xs">
            <a href={CIPHER_URL} className="font-medium text-white underline-offset-4 hover:underline">CIPHER Lab</a>
            <span aria-hidden="true">/</span>
            <span className="sm:hidden">Johns Hopkins University</span>
            <span className="hidden sm:inline">Johns Hopkins Schools of Public Health and Medicine</span>
          </div>
        </div>
      )}
    <header
      className={`site-header z-50 bg-white font-sans text-ink ${isPublicPage ? 'relative lg:sticky lg:top-0' : 'sticky top-0'}`}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        if (mobileOpen) { setMobileOpen(false); mobileButton.current?.focus(); }
        if (modelsOpen) { setModelsOpen(false); modelsButton.current?.focus(); }
      }}
    >
      <a href="#main-content" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
        Skip to content
      </a>
      <div className="border-b border-rule">
        <div className="site-container flex min-h-22 items-center justify-between gap-6 py-4 lg:min-h-18 lg:py-3">
          <Link href="/" aria-label="JHEEM home" className="flex shrink-0 items-center gap-4 text-hopkins-blue max-[374px]:flex-col max-[374px]:items-start max-[374px]:gap-1 sm:gap-5" onNavigate={closeMenus}>
            <span className="font-serif text-[2.25rem] leading-none tracking-[-0.045em] sm:text-[2.6rem]">JHEEM</span>
            <span className="border-l border-rule pl-4 text-[0.6875rem] max-[374px]:border-0 max-[374px]:pl-0 leading-[1.45] text-ink sm:pl-5 sm:text-[0.8125rem]">
              Joint HIV Epidemiology<br />and Economic Model
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm lg:flex">
            <div
              className="relative"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setModelsOpen(false);
              }}
            >
              <button
                ref={modelsButton}
                type="button"
                aria-expanded={modelsOpen}
                aria-controls="model-navigation"
                onClick={() => setModelsOpen(!modelsOpen)}
                className={`flex min-h-11 items-center gap-2 hover:text-hopkins-blue ${models.some(({ href }) => activeModel(href)) ? 'text-hopkins-blue' : ''}`}
              >
                Modeling tools
                <svg aria-hidden="true" className={`h-3 w-3 transition-transform ${modelsOpen ? 'rotate-180' : ''}`} viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg>
              </button>
              {modelsOpen && (
                <div id="model-navigation" className="absolute right-0 top-full w-80 border border-rule bg-white p-2 shadow-[0_12px_32px_rgba(18,36,53,0.09)]">
                  {models.map((model) => (
                    <Link key={model.href} href={model.href} onNavigate={closeMenus} aria-current={pathname === model.href ? 'page' : undefined} className={`block px-4 py-3 hover:bg-paper focus-visible:bg-paper ${activeModel(model.href) ? 'bg-paper text-hopkins-blue' : ''}`}>
                      <span className="block font-medium">{model.label}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{model.detail}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <a href={PUBLICATIONS_URL} className="inline-flex min-h-11 items-center hover:text-hopkins-blue">Research</a>
            <Link href="/work-with-us" aria-current={pathname === '/work-with-us' ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b hover:border-hopkins-blue hover:text-hopkins-blue ${pathname === '/work-with-us' ? 'border-hopkins-blue text-hopkins-blue' : 'border-transparent'}`}>
              Work with us
            </Link>
          </nav>

          <button ref={mobileButton} type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-expanded={mobileOpen} aria-controls="mobile-navigation" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center text-hopkins-blue lg:hidden">
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d={mobileOpen ? 'M6 6l12 12M6 18 18 6' : 'M3 7h18M3 12h18M3 17h18'} />
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="max-h-[65vh] overflow-y-auto border-b border-rule bg-white lg:hidden">
          <div className="site-container py-5">
            <Link href="/" onNavigate={closeMenus} className="block py-3 text-sm">Overview</Link>
            <Link href="/work-with-us" onNavigate={closeMenus} aria-current={pathname === '/work-with-us' ? 'page' : undefined} className="block py-3 text-sm text-hopkins-blue">Work with us</Link>
            <a href={PUBLICATIONS_URL} className="block py-3 text-sm">Research</a>
            <p className="mt-4 border-t border-rule pt-5 text-xs font-medium text-muted">Modeling tools</p>
            {models.map((model) => (
              <Link key={model.href} href={model.href} onNavigate={closeMenus} aria-current={pathname === model.href ? 'page' : undefined} className={`block py-3 text-sm ${activeModel(model.href) ? 'text-hopkins-blue' : ''}`}>{model.label}</Link>
            ))}
          </div>
        </nav>
      )}

      {section && (
        <nav aria-label={`${section.label} navigation`} className="border-b border-rule bg-paper">
          <div className="site-container flex items-center gap-x-4 overflow-x-auto whitespace-nowrap py-1 text-[0.8125rem] sm:gap-x-7 sm:py-2 sm:text-sm">
            {!section.links.some(link => link.href === section.root) && <Link href={section.root} className="hidden py-2 font-medium text-hopkins-blue md:inline">{section.label}</Link>}
            {section.links.map((link) => {
              const isCurrent = link.href === section.root
                ? pathname === link.href
                : matchesRoute(pathname, link.href);
              const shortLabel = 'shortLabel' in link ? link.shortLabel : undefined;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-label={link.label}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center border-b py-2 hover:text-hopkins-blue ${isCurrent ? 'border-hopkins-blue text-hopkins-blue' : 'border-transparent text-muted'}`}
                >
                  {shortLabel ? (
                    <><span className="sm:hidden">{shortLabel}</span><span className="hidden sm:inline">{link.label}</span></>
                  ) : link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
    </>
  );
}
