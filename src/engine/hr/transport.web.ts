// Web Bluetooth transport, for the browser preview (Chrome, Edge, Android Chrome).
import { HR_MEASUREMENT, HR_SERVICE, parseHeartRate } from './parse';
import type { Transport } from './transport';

/* eslint-disable @typescript-eslint/no-explicit-any */
const bt = (): any => (globalThis as any).navigator?.bluetooth;
let current: { device: any; onEnd: () => void } | null = null;

export const transport: Transport = {
  unsupportedReason: () => (bt() ? null : 'This browser has no Web Bluetooth. Try Chrome, or use the phone app.'),

  async connect(_remembered, onReading, onDisconnect) {
    const device = await bt().requestDevice({ filters: [{ services: [HR_SERVICE] }] });
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(HR_SERVICE);
    const ch = await service.getCharacteristic(HR_MEASUREMENT);
    const onValue = (e: any) => {
      const v: DataView = e.target.value;
      const r = parseHeartRate(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
      if (r) onReading(r);
    };
    ch.addEventListener('characteristicvaluechanged', onValue);
    await ch.startNotifications();
    const onEnd = () => {
      ch.removeEventListener('characteristicvaluechanged', onValue);
      device.removeEventListener('gattserverdisconnected', onEnd);
      current = null;
      onDisconnect();
    };
    device.addEventListener('gattserverdisconnected', onEnd);
    current = { device, onEnd };
    return { id: device.id, name: device.name ?? 'Heart monitor' };
  },

  disconnect() {
    if (!current) return;
    const { device } = current;
    current = null;
    try {
      device.gatt.disconnect();
    } catch {
      /* already gone */
    }
  },
};
