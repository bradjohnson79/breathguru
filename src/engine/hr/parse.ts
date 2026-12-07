// Bluetooth Heart Rate Measurement (GATT characteristic 0x2A37), per the
// Bluetooth SIG Heart Rate Service spec. Works for chest straps (Polar,
// Garmin HRM, Wahoo), arm bands and watches that broadcast heart rate.

export const HR_SERVICE = '0000180d-0000-1000-8000-00805f9b34fb';
export const HR_MEASUREMENT = '00002a37-0000-1000-8000-00805f9b34fb';

export interface HeartReading {
  bpm: number;
  /** Beat-to-beat intervals in milliseconds, when the sensor sends them. */
  rr: number[];
  /** False when the sensor reports poor skin contact. */
  contact: boolean;
}

export function parseHeartRate(bytes: Uint8Array): HeartReading | null {
  if (bytes.length < 2) return null;
  const flags = bytes[0];
  const wide = (flags & 0x01) !== 0;
  const contactSupported = (flags & 0x04) !== 0;
  const contact = !contactSupported || (flags & 0x02) !== 0;
  let i = 1;
  let bpm: number;
  if (wide) {
    if (bytes.length < 3) return null;
    bpm = bytes[1] | (bytes[2] << 8);
    i = 3;
  } else {
    bpm = bytes[1];
    i = 2;
  }
  if (flags & 0x08) i += 2; // energy expended
  const rr: number[] = [];
  if (flags & 0x10) for (; i + 1 < bytes.length; i += 2) rr.push(Math.round(((bytes[i] | (bytes[i + 1] << 8)) / 1024) * 1000));
  return { bpm, rr, contact };
}

/** Decodes base64 (what react-native-ble-plx hands back) without Buffer or atob. */
export function base64ToBytes(b64: string): Uint8Array {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const n = (A.indexOf(clean[i]) << 18) | (A.indexOf(clean[i + 1]) << 12) | ((A.indexOf(clean[i + 2]) & 63) << 6) | (A.indexOf(clean[i + 3]) & 63);
    out.push((n >> 16) & 255);
    if (clean[i + 2] !== undefined) out.push((n >> 8) & 255);
    if (clean[i + 3] !== undefined) out.push(n & 255);
  }
  return new Uint8Array(out);
}
