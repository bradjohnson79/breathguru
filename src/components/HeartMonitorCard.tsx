import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { heartMonitor, useHeartMonitor } from '../engine/hr/monitor';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { Button, Card } from './ui';

export const HEART = '#ff8fa3';

/** Pair, test and forget a Bluetooth heart rate monitor. */
export function HeartMonitorCard() {
  const { settings, update, guru } = useAppState();
  const m = useHeartMonitor();
  const unsupported = heartMonitor.unsupportedReason();
  const busy = m.status === 'connecting';
  const on = m.status === 'connected' || m.status === 'reconnecting';

  const connect = async () => {
    const dev = await heartMonitor.connect();
    if (dev) update('hrDevice', dev.id);
  };
  const simulate = () => {
    heartMonitor.connectSimulated();
    update('hrDevice', 'sim');
  };
  const forget = () => {
    heartMonitor.disconnect();
    update('hrDevice', '');
  };

  let status = settings.hrDevice ? (settings.hrDevice === 'sim' ? 'Simulated monitor paired. It starts with your next session.' : 'Monitor paired. It reconnects when a session starts.') : 'No monitor connected.';
  if (busy) status = 'Searching for your heart monitor…';
  if (m.status === 'reconnecting') status = `Reconnecting to ${m.name ?? 'your monitor'}…`;
  if (m.status === 'connected') status = m.contact ? `${m.name} connected` : `${m.name}: check the strap's skin contact`;

  return (
    <Card>
      <View style={styles.head}>
        <Text style={[styles.heart, m.status === 'connected' && { opacity: 1 }]}>♥</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.status}>{status}</Text>
          {m.status === 'error' && m.error && <Text style={styles.error}>{m.error}</Text>}
        </View>
        {m.status === 'connected' && m.bpm != null && (
          <Text style={styles.bpm}>
            {m.bpm}
            <Text style={styles.unit}> bpm</Text>
          </Text>
        )}
      </View>
      <Text style={styles.hint}>
        Works with Bluetooth heart rate chest straps, arm bands and watches that broadcast heart rate. During practice, {guru.name} notices
        when your heart slows and when it works hard, and your journal keeps each session's heart rate. Readings never leave this device.
      </Text>
      {unsupported && !on && <Text style={styles.hint}>{unsupported}</Text>}
      <View style={styles.row}>
        {on || settings.hrDevice ? (
          <Button label="Disconnect" variant="ghost" color={colors.text} onPress={forget} style={styles.btn} />
        ) : (
          <Button label={busy ? 'Searching…' : 'Connect monitor'} color={HEART} onPress={connect} disabled={busy || !!unsupported} style={[styles.btn, !!unsupported && { opacity: 0.4 }]} />
        )}
        {!on && !settings.hrDevice && <Button label="Try a simulated one" variant="ghost" color={colors.muted} onPress={simulate} style={styles.btn} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  heart: { color: HEART, fontSize: 26, marginRight: 12, opacity: 0.5 },
  status: { color: colors.text, fontSize: 16, fontWeight: '600' },
  error: { color: '#ffb4a8', fontSize: 13, marginTop: 4, lineHeight: 18 },
  bpm: { color: HEART, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 13, fontWeight: '500', color: colors.muted },
  hint: { color: colors.faint, fontSize: 13, marginTop: 10, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' },
  btn: { paddingVertical: 10, paddingHorizontal: 16 },
});
