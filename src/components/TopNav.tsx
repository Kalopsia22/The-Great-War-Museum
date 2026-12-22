import { Bookmark, Globe, Menu, Search } from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { SUPPORTED_LANGUAGES, translate, type MuseumLanguage } from '../utils/i18n';
import { MuseumBrandBar } from './MuseumBrandBar';
import { ExhibitionSoundscapeToggle } from './audio/ExhibitionSoundscapeToggle';

const PRIMARY_BAR_LINKS = [
  { key: 'navMuseum' as const, path: '/', matchPrefixes: ['/', '/museum', '/films'] },
  {
    key: 'navCollections' as const,
    path: '/ww1',
    matchPrefixes: ['/ww1', '/ww2', '/battles', '/people', '/medals', '/technology', '/life', '/archive'],
  },
  { key: 'navTimeline' as const, path: '/timeline', matchPrefixes: ['/timeline'] },
  { key: 'navAtlas' as const, path: '/atlas', matchPrefixes: ['/atlas'] },
  {
    key: 'navResearch' as const,
    path: '/research',
    matchPrefixes: ['/research', '/statistics', '/documents', '/aftermath', '/about', '/cms', '/folio'],
  },
];

export function TopNav() {
  const { pathname, navigate, setDirectoryOpen } = useArchiveRouter();
  const { language, setLanguage, savedArtefactIds, setCollectionDrawerOpen } = useMuseumExperience();
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const isSpatialHome = normalized === '/' || normalized === '/museum';

  if (isSpatialHome) {
    return (
      <header className="pointer-events-none fixed top-0 inset-x-0 z-40 font-journal-sans">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left slot spacer on desktop */}
          <div className="hidden sm:block sm:w-44 shrink-0" />

          {/* Centered Brand Bar */}
          <MuseumBrandBar
            href="/"
            title={translate(language, 'brandTitle')}
            ariaLabel={translate(language, 'brandTitle')}
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent('museum:return-to-entrance'));
              navigate('/');
            }}
          />

          {/* Right slot: Subtle dark chrome controls (Hybrid Museum Theme) */}
          <div className="pointer-events-auto sm:w-64 flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            <ExhibitionSoundscapeToggle pathname={normalized} variant="spatial" />
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="topnav-spatial-search-btn"
              onClick={() => setDirectoryOpen(true)}
              aria-label="Search archive and cross-references"
              title="Search archive (Ctrl/Cmd+K or /)"
              className="w-9 h-9 rounded-none flex items-center justify-center bg-[#111317]/88 backdrop-blur-md border border-white/20 text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setCollectionDrawerOpen(true)}
              aria-label={`${translate(language, 'personalFolio')} (${savedArtefactIds.length})`}
              title={translate(language, 'personalFolio')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-white/20 bg-[#111317]/88 backdrop-blur-md text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] text-[11px] transition-colors cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums font-medium">{savedArtefactIds.length}</span>
            </button>

            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => setDirectoryOpen(true)}
              aria-label="Open Museum Navigation Drawer"
              className="w-9 h-9 rounded-none flex items-center justify-center bg-[#111317]/88 backdrop-blur-md border border-white/20 text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/96 backdrop-blur-md border-b border-[#0B0B0B] text-[#0B0B0B] font-journal-sans">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-5">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-journal-display text-[15px] sm:text-[22px] font-normal tracking-[0.03em] sm:tracking-[0.04em] text-[#0B0B0B] hover:text-[#3D6EF2] transition-colors whitespace-nowrap min-w-0 shrink"
        >
          <span className="sm:hidden">Great War Museum</span>
          <span className="hidden sm:inline">{translate(language, 'brandTitle')}</span>
        </a>

        <nav
          aria-label="Primary museum navigation"
          className="hidden xl:flex items-center gap-6 text-[11px] uppercase tracking-[0.16em] font-medium text-[#3F3F3F]"
        >
          {PRIMARY_BAR_LINKS.map((item) => {
            const isActive = item.matchPrefixes.some(
              (p) => normalized === p || normalized.startsWith(`${p}/`)
            );
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#0B0B0B] border-[#3D6EF2] font-semibold'
                    : 'text-[#666666] border-transparent hover:text-[#0B0B0B] hover:border-[#0B0B0B]/30'
                }`}
              >
                {translate(language, item.key)}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <label className="relative inline-flex items-center">
            <span className="sr-only">Museum Language</span>
            <Globe
              className="w-3.5 h-3.5 pointer-events-none hidden sm:block mr-1 text-[#3D6EF2]"
              aria-hidden="true"
            />
            <select
              aria-label="Select museum language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as MuseumLanguage)}
              className="w-[46px] sm:w-auto px-1.5 sm:px-2 py-1.5 text-[10px] sm:text-[11px] uppercase border cursor-pointer focus:outline-none focus:border-[#3D6EF2] bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/30 hover:border-[#0B0B0B] rounded-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-[#FFFFFF] text-[#0B0B0B]">
                  {lang.shortCode} · {lang.nativeName}
                </option>
              ))}
            </select>
          </label>

          <ExhibitionSoundscapeToggle pathname={normalized} variant="editorial" />

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setCollectionDrawerOpen(true)}
            aria-label={translate(language, 'personalFolio')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#F6F8FC] hover:border-[#3D6EF2] rounded-none"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
            <span className="hidden md:inline">{translate(language, 'personalFolio')}</span>
            <span className="tabular-nums font-medium">{savedArtefactIds.length}</span>
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setDirectoryOpen(true)}
            aria-label="Open Archive Directory and Search"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[10px] sm:text-[11px] font-medium tracking-[0.12em] sm:tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 cursor-pointer text-[#FFFFFF] bg-[#0B0B0B] border-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] rounded-none"
          >
            <Search className="w-3.5 h-3.5 hidden sm:block" aria-hidden="true" />
            <Menu className="w-3.5 h-3.5 sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">{translate(language, 'navDirectory')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
