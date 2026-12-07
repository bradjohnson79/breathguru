// Native Bluetooth LE transport (iOS and Android) using react-native-ble-plx.
// Web uses transport.web.ts (Web Bluetooth) instead; Metro picks it by extension.
import { PermissionsAndroid, Platform } from 'react-native';

import { base64ToBytes, HR_MEASUREMENT, HR_SERVICE, parseHeartRate, type HeartReading } from './parse';

export interface Connected {
  id: string;
  name: string;
}

export interface Transport {
  /** Null when supported, otherwise why it isn't. */
  unsupportedReason(): string | null;
  connect(rememberedId: string | null, onReading: (r: HeartReading) => void, onDisconnect: () => void): Promise<Connected>;
  disconnect(): void;
}

type BleModule = typeof import('react-native-ble-plx');
type Manager = InstanceType<BleModule['BleManager']>;
let manager: Manager | null = null;
let loadError: string | null = null;
let current: { id: string; cancel: () => void } | null = null;

function getManager(): Manager | null {
  if (manager || loadError) return manager;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ble = require('react-native-ble-plx') as BleModule;
    manager = new ble.BleManager();
  } catch {
    loadError = 'Bluetooth needs the installed 3D Prana Guru app (it is not available in Expo Go).';
  }
  return manager;
}

async function askPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Number(Platform.Version) >= 31) {
    const r = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return Object.values(r).every((v) => v === PermissionsAndroid.RESULTS.GRANTED);
  }
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

function waitPoweredOn(m: Manager): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      sub.remove();
      reject(new Error('Turn on Bluetooth to connect your heart monitor.'));
    }, 8000);
    const sub = m.onStateChange((s) => {
      if (s === 'PoweredOn') {
        clearTimeout(timer);
        sub.remove();
        resolve();
      } else if (s === 'Unauthorized') {
        clearTimeout(timer);
        sub.remove();
        reject(new Error('Allow Bluetooth for 3D Prana Guru in Settings to connect your heart monitor.'));
      }
    }, true);
  });
}

function scanForMonitor(m: Manager, rememberedId: string | null): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      m.stopDeviceScan();
      reject(new Error('No heart monitor found. Put the strap on (or start broadcasting on your watch) and try again.'));
    }, 15000);
    m.startDeviceScan([HR_SERVICE], null, (err, device) => {
      if (err) {
        clearTimeout(timer);
        m.stopDeviceScan();
        reject(new Error(err.message));
        return;
      }
      if (!device) return;
      if (rememberedId && device.id !== rememberedId) return;
      clearTimeout(timer);
      m.stopDeviceScan();
      resolve(device.id);
    });
  });
}

export const transport: Transport = {
  unsupportedReason: () => (getManager() ? null : loadError),

  async connect(rememberedId, onReading, onDisconnect) {
    const m = getManager();
    if (!m) throw new Error(loadError ?? 'Bluetooth is not available.');
    if (!(await askPermissions())) throw new Error('3D Prana Guru needs Bluetooth permission to read your heart monitor.');
    await waitPoweredOn(m);
    let id: string;
    try {
      id = rememberedId ? await scanForMonitor(m, rememberedId) : await scanForMonitor(m, null);
    } catch (e) {
      if (!rememberedId) throw e;
      id = await scanForMonitor(m, null); // the remembered one isn't around; take any monitor
    }
    const device = await m.connectToDevice(id, { autoConnect: false });
    await device.discoverAllServicesAndCharacteristics();
    const monitor = device.monitorCharacteristicForService(HR_SERVICE, HR_MEASUREMENT, (err, ch) => {
      if (err || !ch?.value) return;
      const r = parseHeartRate(base64ToBytes(ch.value));
      if (r) onReading(r);
    });
    const dis = m.onDeviceDisconnected(id, () => {
      dis.remove();
      monitor.remove();
      if (current?.id === id) current = null;
      onDisconnect();
    });
    current = {
      id,
      cancel: () => {
        dis.remove();
        monitor.remove();
        m.cancelDeviceConnection(id).catch(() => undefined);
      },
    };
    return { id, name: device.localName ?? device.name ?? 'Heart monitor' };
  },

  disconnect() {
    current?.cancel();
    current = null;
  },
};
