import { useSQLiteContext } from 'expo-sqlite';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getGuru, type Guru } from '../data/gurus';
import {
  addProfile as dbAddProfile,
  DEFAULT_SETTINGS,
  loadFavorites,
  loadProfiles,
  loadSettings,
  removeProfile as dbRemoveProfile,
  renameProfile as dbRenameProfile,
  saveSetting,
  setFavorite,
  type Profile,
  type Settings,
} from '../db/database';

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
  /** Local profiles (no login). `profile` is the person practising now, or null before one is made. */
  profiles: Profile[];
  profile: Profile | null;
  selectProfile: (id: number) => void;
  addProfile: (name: string) => Promise<void>;
  renameProfile: (id: number, name: string) => Promise<void>;
  removeProfile: (id: number) => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [historyVersion, setHistoryVersion] = useState(0);
  const [profiles, setProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    (async () => {
      const [s, f, p] = await Promise.all([loadSettings(db), loadFavorites(db), loadProfiles(db)]);
      setSettings(s);
      setFavorites(f);
      setProfiles(p);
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

  const selectProfile = useCallback((id: number) => update('profileId', String(id)), [update]);
  const addProfile = useCallback(
    async (name: string) => {
      const p = await dbAddProfile(db, name);
      setProfiles(await loadProfiles(db));
      update('profileId', String(p.id));
      setHistoryVersion((v) => v + 1);
    },
    [db, update],
  );
  const renameProfile = useCallback(
    async (id: number, name: string) => {
      await dbRenameProfile(db, id, name);
      setProfiles(await loadProfiles(db));
    },
    [db],
  );
  const removeProfile = useCallback(
    async (id: number) => {
      await dbRemoveProfile(db, id);
      const rest = await loadProfiles(db);
      setProfiles(rest);
      if (settings.profileId === String(id)) update('profileId', rest[0] ? String(rest[0].id) : '');
      setHistoryVersion((v) => v + 1);
    },
    [db, update, settings.profileId],
  );
  const profile = profiles.find((p) => String(p.id) === settings.profileId) ?? profiles[0] ?? null;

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
      profiles,
      profile,
      selectProfile,
      addProfile,
      renameProfile,
      removeProfile,
    }),
    [ready, settings, favorites, update, toggleFavorite, historyVersion, profiles, profile, selectProfile, addProfile, renameProfile, removeProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used inside AppStateProvider');
  return v;
}
