import { useSQLiteContext } from 'expo-sqlite';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getGuru, type Guru } from '../data/gurus';
import { DEFAULT_SETTINGS, loadFavorites, loadSettings, saveSetting, setFavorite, type Settings } from '../db/database';

interface AppState {
  ready: boolean;
  settings: Settings;
  guru: Guru;
  favorites: Set<string>;
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  toggleFavorite: (exerciseId: string) => void;
  /** Bumped after a session is recorded so stats screens can refresh. */
  historyVersion: number;
  bumpHistory: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [historyVersion, setHistoryVersion] = useState(0);

  useEffect(() => {
    (async () => {
      const [s, f] = await Promise.all([loadSettings(db), loadFavorites(db)]);
      setSettings(s);
      setFavorites(f);
      setReady(true);
    })().catch((e) => {
      console.warn('Failed to load user data', e);
      setReady(true);
    });
  }, [db]);

  const update = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setSettings((s) => ({ ...s, [key]: value }));
      saveSetting(db, key, value).catch((e) => console.warn('saveSetting failed', e));
    },
    [db],
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const next = new Set(prev);
        const on = !next.has(id);
        if (on) next.add(id);
        else next.delete(id);
        setFavorite(db, id, on).catch((e) => console.warn('setFavorite failed', e));
        return next;
      });
    },
    [db],
  );

  const value = useMemo<AppState>(
    () => ({
      ready,
      settings,
      guru: getGuru(settings.guruId),
      favorites,
      update,
      toggleFavorite,
      historyVersion,
      bumpHistory: () => setHistoryVersion((v) => v + 1),
    }),
    [ready, settings, favorites, update, toggleFavorite, historyVersion],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used inside AppStateProvider');
  return v;
}
