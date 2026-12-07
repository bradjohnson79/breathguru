// The heart monitor connection, shared by the settings screen and sessions.
import { useSyncExternalStore } from 'react';

import type { HeartReading } from './parse';
import { transport } from './transport';

export type MonitorStatus = 'off' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface MonitorState {
  status: MonitorStatus;
  name?: string;
  id?: string;
  bpm?: number;
  contact: boolean;
  simulated: boolean;
  error?: string;
}

let state: MonitorState = { status: 'off', contact: true, simulated: false };
const listeners = new Set<() => void>();
const readingListeners = new Set<(r: HeartReading) => void>();
let wanted = false;
let simTimer: ReturnType<typeof setInterval> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function set(patch: Partial<MonitorState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function reading(r: HeartReading) {
  set({ bpm: r.bpm, contact: r.contact, status: 'connected' });
  if (r.contact) readingListeners.forEach((l) => l(r));
}

export const heartMonitor = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** Every reading with good skin contact. Returns an unsubscribe function. */
  onReading(l: (r: HeartReading) => void) {
    readingListeners.add(l);
    return () => readingListeners.delete(l);
  },
  unsupportedReason: () => transport.unsupportedReason(),

  async connect(rememberedId: string | null = null): Promise<{ id: string; name: string } | null> {
    this.disconnect();
    wanted = true;
    set({ status: 'connecting', error: undefined, simulated: false, bpm: undefined });
    try {
      const dev = await transport.connect(rememberedId, reading, () => {
        if (!wanted) return;
        set({ status: 'reconnecting', bpm: undefined });
        const retry = () => {
          if (!wanted) return;
          transport
            .connect(state.id ?? null, reading, () => wanted && set({ status: 'reconnecting', bpm: undefined }))
            .then(() => set({ status: 'connected' }))
            .catch(() => (retryTimer = setTimeout(retry, 5000)));
        };
        retryTimer = setTimeout(retry, 2000);
      });
      set({ status: 'connected', name: dev.name, id: dev.id });
      return dev;
    } catch (e) {
      wanted = false;
      const msg = e instanceof Error ? e.message : String(e);
      // The browser's device picker reports a cancel as NotFoundError; that's not an error to show.
      set({ status: /cancel/i.test(msg) ? 'off' : 'error', error: /cancel/i.test(msg) ? undefined : msg });
      return null;
    }
  },

  /** A pretend monitor, for trying the feature without a strap: starts a little high and settles. */
  connectSimulated() {
    this.disconnect();
    wanted = true;
    const t0 = Date.now();
    set({ status: 'connected', name: 'Simulated monitor', id: 'sim', simulated: true, error: undefined });
    simTimer = setInterval(() => {
      const t = (Date.now() - t0) / 1000;
      const bpm = 62 + 16 * Math.exp(-t / 90) + 2.5 * Math.sin(t / 5) + (Math.random() - 0.5) * 2;
      reading({ bpm: Math.round(bpm), rr: [], contact: true });
    }, 1000);
  },

  disconnect() {
    wanted = false;
    if (simTimer) clearInterval(simTimer);
    if (retryTimer) clearTimeout(retryTimer);
    simTimer = retryTimer = null;
    transport.disconnect();
    set({ status: 'off', bpm: undefined, simulated: false });
  },
};

export function useHeartMonitor(): MonitorState {
  return useSyncExternalStore(heartMonitor.subscribe, heartMonitor.get, heartMonitor.get);
}
