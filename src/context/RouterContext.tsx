import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import type { EditorialDraft } from '../data/types';

interface RouterContextValue {
  pathname: string;
  search: string;
  params: URLSearchParams;
  navigate: (to: string) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  isDirectoryOpen: boolean;
  setDirectoryOpen: (v: boolean) => void;
  initialSearchQuery: string;
  openSearchWithQuery: (q: string) => void;
  editorialDrafts: EditorialDraft[];
  addEditorialDraft: (draft: Omit<EditorialDraft, 'id' | 'updatedAt'>) => void;
  updateDraftStatus: (id: string, status: EditorialDraft['status']) => void;
  deleteEditorialDraft: (id: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

const DRAFTS_STORAGE_KEY = 'gwa_editorial_drafts_v1';

const SEED_DRAFTS: EditorialDraft[] = [
  {
    id: 'draft-seed-1',
    entityType: 'Archival Document',
    title: 'Battle of Vimy Ridge — Canadian Corps Trench Map Study (April 1917)',
    dateLabel: '9–12 April 1917',
    theatre: 'Western Front',
    period: 'ww1',
    summary: 'Editorial dossier preparing cartographic annotations of the four Canadian divisions’ coordinated assault on Vimy Ridge using sound-ranging artillery intelligence.',
    sourceReference: 'Canadian War Museum / Library and Archives Canada (RG 9)',
    status: 'Under Review',
    updatedAt: '2026-12-09',
    aiAssistedFlag: false,
  },
  {
    id: 'draft-seed-2',
    entityType: 'Timeline Event',
    title: 'Siege of Tobruk — Garrison Relief & Mediterranean Supply (1941)',
    dateLabel: '10 April – 27 November 1941',
    theatre: 'North Africa & Mediterranean',
    period: 'ww2',
    summary: 'Draft historical entry documenting the 241-day defence of Tobruk by Australian, British, Polish, and Czechoslovak forces supplied by Royal Navy destroyers.',
    sourceReference: 'Australian War Memorial Official History Series',
    status: 'Under Research',
    updatedAt: '2026-12-10',
    aiAssistedFlag: true,
  },
];

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));
  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gwa_reduced_motion');
      if (saved === 'true') return true;
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });
  const [isDirectoryOpen, setDirectoryOpen] = useState(false);
  const [initialSearchQuery, setInitialSearchQuery] = useState('');

  const [editorialDrafts, setEditorialDrafts] = useState<EditorialDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return SEED_DRAFTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(editorialDrafts));
    } catch {
      // ignore
    }
  }, [editorialDrafts]);

  const setReducedMotion = useCallback((v: boolean) => {
    setReducedMotionState(v);
    try {
      localStorage.setItem('gwa_reduced_motion', String(v));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDirectoryOpen((prev) => !prev);
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setDirectoryOpen(true);
      } else if (e.key === 'Escape' && isDirectoryOpen) {
        setDirectoryOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDirectoryOpen]);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setLocationState({
      pathname: url.pathname,
      search: url.search,
    });
    setDirectoryOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openSearchWithQuery = useCallback((q: string) => {
    setInitialSearchQuery(q);
    setDirectoryOpen(true);
  }, []);

  const addEditorialDraft = useCallback((draft: Omit<EditorialDraft, 'id' | 'updatedAt'>) => {
    const newDraft: EditorialDraft = {
      ...draft,
      id: `draft-${Date.now()}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setEditorialDrafts((prev) => [newDraft, ...prev]);
  }, []);

  const updateDraftStatus = useCallback((id: string, status: EditorialDraft['status']) => {
    setEditorialDrafts((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, status, updatedAt: new Date().toISOString().slice(0, 10) } : d
      )
    );
  }, []);

  const deleteEditorialDraft = useCallback((id: string) => {
    setEditorialDrafts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const params = useMemo(
    () => new URLSearchParams(locationState.search),
    [locationState.search]
  );

  return (
    <RouterContext.Provider
      value={{
        pathname: locationState.pathname,
        search: locationState.search,
        params,
        navigate,
        reducedMotion,
        setReducedMotion,
        isDirectoryOpen,
        setDirectoryOpen,
        initialSearchQuery,
        openSearchWithQuery,
        editorialDrafts,
        addEditorialDraft,
        updateDraftStatus,
        deleteEditorialDraft,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useArchiveRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useArchiveRouter must be used inside RouterProvider');
  return ctx;
}
