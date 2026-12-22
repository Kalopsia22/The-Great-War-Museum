/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { RouterProvider, useArchiveRouter } from './context/RouterContext';
import { MuseumExperienceProvider } from './context/MuseumExperienceContext';
import { TopNav } from './components/TopNav';
import { DirectorySearchModal } from './components/DirectorySearchModal';
import { PersonalCollectionDrawer } from './components/museum/PersonalCollectionDrawer';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CollectionPage } from './pages/CollectionPage';
import { TimelinePage } from './pages/TimelinePage';
import { AtlasPage } from './pages/AtlasPage';
import { BattlesPage } from './pages/BattlesPage';
import { PeoplePage } from './pages/PeoplePage';
import { TechnologyPage } from './pages/TechnologyPage';
import { LifeDuringWarPage } from './pages/LifeDuringWarPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { VirtualMuseumPage } from './pages/VirtualMuseumPage';
import { FilmsPage } from './pages/FilmsPage';
import { AftermathPage } from './pages/AftermathPage';
import { ResearchPage } from './pages/ResearchPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { AboutCmsPage } from './pages/AboutCmsPage';
import { MedalsPage } from './pages/MedalsPage';
import { FolioPage } from './pages/FolioPage';

function ArchiveRouterShell() {
  const { pathname, navigate, reducedMotion } = useArchiveRouter();
  const normalized = pathname.replace(/\/+$/, '') || '/';

  const renderPage = () => {
    if (normalized === '/') return <VirtualMuseumPage showEntranceThreshold={false} />;
    if (normalized === '/archive') return <HomePage />;
    if (normalized === '/ww1') return <CollectionPage war="ww1" />;
    if (normalized === '/ww2') return <CollectionPage war="ww2" />;
    if (normalized === '/timeline') return <TimelinePage />;
    if (normalized === '/atlas') return <AtlasPage />;
    if (normalized === '/statistics') return <StatisticsPage />;

    if (normalized === '/battles') return <BattlesPage />;
    if (normalized.startsWith('/battles/')) {
      const battleId = decodeURIComponent(normalized.slice('/battles/'.length));
      return <BattlesPage battleId={battleId} />;
    }

    if (normalized === '/people') return <PeoplePage />;
    if (normalized.startsWith('/people/')) {
      const personId = decodeURIComponent(normalized.slice('/people/'.length));
      return <PeoplePage personId={personId} />;
    }

    if (normalized === '/medals') return <MedalsPage />;
    if (normalized === '/technology') return <TechnologyPage />;
    if (normalized === '/life') return <LifeDuringWarPage />;
    if (normalized === '/documents') return <DocumentsPage />;
    if (normalized === '/museum') return <VirtualMuseumPage showEntranceThreshold={false} />;
    if (normalized === '/films') return <FilmsPage />;
    if (normalized === '/aftermath') return <AftermathPage />;
    if (normalized === '/research') return <ResearchPage />;
    if (normalized === '/about') return <AboutCmsPage key="about" initialTab="about" />;
    if (normalized === '/cms') return <AboutCmsPage key="cms" initialTab="cms" />;
    if (normalized === '/folio') return <FolioPage />;

    return <VirtualMuseumPage showEntranceThreshold={false} />;
  };

  const isSpatialHome = normalized === '/' || normalized === '/museum';
  const pageMotionKey = isSpatialHome ? '/__spatial_museum__' : normalized;

  return (
    <MotionConfig reducedMotion="never">
      <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0B0B0B] antialiased selection:bg-[#3D6EF2]/20 selection:text-[#000000]">
        <a
          href="#main-archive-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-[#0D1B2E] focus:text-[#FAF6EC] focus:px-4 focus:py-2 focus:font-mono focus:text-xs"
        >
          Skip to main archival content
        </a>
        <TopNav />
        <main id="main-archive-content" className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageMotionKey}
              initial={reducedMotion ? false : { opacity: 0.92, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 1 } : { opacity: 0.92 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
              className="flex-1"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
        {!isSpatialHome && <Footer />}
        <DirectorySearchModal />
        {!isSpatialHome && (
          <PersonalCollectionDrawer
            onInspectArtefactIn3D={(artId) =>
              navigate(`/museum?view=chamber&autostart=1&artefact=${encodeURIComponent(artId)}`)
            }
          />
        )}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <MuseumExperienceProvider>
        <ArchiveRouterShell />
      </MuseumExperienceProvider>
    </RouterProvider>
  );
}
