import { useArchiveRouter } from '../context/RouterContext';

export function Footer() {
  const { navigate, reducedMotion, setReducedMotion } = useArchiveRouter();

  const link = (label: string, path: string) => (
    <a
      key={path}
      href={path}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className="text-sm text-[#3F3F3F] hover:text-[#3D6EF2] transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#FFFFFF] text-[#0B0B0B] border-t border-[#0B0B0B] mt-16 font-journal-sans">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#0B0B0B]/15">
          <div className="md:col-span-5">
            <p className="font-journal-display text-3xl font-normal tracking-[0.04em] text-[#0B0B0B]">
              THE GREAT WAR MUSEUM
            </p>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#3D6EF2] font-medium mt-2">
              1914–1945 &nbsp;·&nbsp; Memorial Rotunda &amp; Historical Archive
            </p>
            <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed mt-4 max-w-md">
              An independent digital museum, interactive cartographic atlas, and source-governed research archive dedicated to documentary remembrance and historical understanding.
            </p>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h3 className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium mb-1">
              Collections
            </h3>
            {link('First World War', '/ww1')}
            {link('Second World War', '/ww2')}
            {link('Battles & Campaigns', '/battles')}
            {link('People & Biographies', '/people')}
            {link('Life During War', '/life')}
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h3 className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium mb-1">
              Exploration
            </h3>
            {link('Interactive Timeline', '/timeline')}
            {link('Interactive Atlas', '/atlas')}
            {link('Campaign Statistics', '/statistics')}
            {link('Virtual Museum', '/museum')}
            {link('Simulation Films', '/films')}
            {link('Weapons & Technology', '/technology')}
          </div>

          <div className="md:col-span-3 flex flex-col gap-2.5">
            <h3 className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium mb-1">
              Scholarship
            </h3>
            {link('Documents & Photographs', '/documents')}
            {link('Printable Folio Export', '/folio')}
            {link('Aftermath & Legacy', '/aftermath')}
            {link('Research & Librarian', '/research')}
            {link('Editorial CMS', '/cms')}
            {link('About & Methodology', '/about')}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-[#666666]">
          <p>
            Historical claims reference authoritative public archives (IWM, TNA, NARA, Library of Congress, Bundesarchiv, USHMM, Yad Vashem, ICRC). Visual reconstructions are explicitly labeled.
          </p>
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => setReducedMotion(!reducedMotion)}
            className="text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] hover:text-[#3D6EF2] border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Motion: {reducedMotion ? 'Reduced' : 'Standard'}
          </button>
        </div>
      </div>
    </footer>
  );
}
