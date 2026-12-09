import { useEffect, useState } from 'react';
import { DracoCyberLabSite } from './components/DracoCyberLabSite';
import { GoogleDriveDrawer, type DriveDraftPreset } from './components/GoogleDriveDrawer';
import { PortalHeader } from './components/PortalHeader';
import { RocksComputersSite } from './components/RocksComputersSite';
import { buildSiteSearch, parseSiteFromSearch, type SiteId } from './utils/portalLogic';

export default function App() {
  const [activeSite, setActiveSite] = useState<SiteId>(() => {
    if (typeof window === 'undefined') return 'rocks';
    return parseSiteFromSearch(window.location.search);
  });
  const [isDriveOpen, setIsDriveOpen] = useState(false);
  const [driveDraft, setDriveDraft] = useState<DriveDraftPreset | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setActiveSite(parseSiteFromSearch(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title =
      activeSite === 'draco'
        ? 'Draco Cyber Lab & Dracos Version | GitHub Portal'
        : 'Rocks Computers | Total Computer Support & IT Solutions';
  }, [activeSite]);

  const handleSelectSite = (nextSite: SiteId) => {
    setActiveSite(nextSite);
    const nextSearch = buildSiteSearch(nextSite);
    if (window.location.search !== nextSearch) {
      window.history.pushState({ site: nextSite }, '', `${window.location.pathname}${nextSearch}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDrive = (draft?: DriveDraftPreset) => {
    if (draft) {
      setDriveDraft(draft);
    }
    setIsDriveOpen(true);
  };

  return (
    <div className="min-h-screen" data-active-site={activeSite}>
      <PortalHeader
        activeSite={activeSite}
        onSelectSite={handleSelectSite}
        onOpenDrive={() => handleOpenDrive()}
      />
      <main>
        {activeSite === 'rocks' ? (
          <RocksComputersSite onSelectSite={handleSelectSite} onOpenDrive={handleOpenDrive} />
        ) : (
          <DracoCyberLabSite onSelectSite={handleSelectSite} onOpenDrive={handleOpenDrive} />
        )}
      </main>
      <GoogleDriveDrawer
        isOpen={isDriveOpen}
        onClose={() => setIsDriveOpen(false)}
        variant={activeSite === 'draco' ? 'dark' : 'light'}
        draftPreset={driveDraft}
      />
    </div>
  );
}
