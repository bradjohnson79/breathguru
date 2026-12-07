import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';
import { Button } from './ui';

export const HEALTH_NOTICE = [
  '3D Prana Guru offers breathing and relaxation practices for general wellbeing. It is not medical advice and does not diagnose or treat any condition.',
  'Some practices are not suitable if you are pregnant, or have high blood pressure, heart or lung conditions, epilepsy, glaucoma, or a history of panic attacks. Each practice lists its cautions. Read them before you begin.',
  'Never practise while driving, in water, or anywhere it would be unsafe to feel light-headed. Stop and breathe normally if you feel dizzy or unwell, and talk to your doctor if you have any concerns.',
];

/** First-launch notice. Shown until the user accepts it. */
export function HealthNotice() {
  const { update, guru } = useAppState();
  return (
    <View style={styles.backdrop}>
      <View style={styles.sheet}>
        <Text style={styles.title}>Before you begin</Text>
        <ScrollView style={{ maxHeight: 360 }}>
          {HEALTH_NOTICE.map((p) => (
            <Text key={p} style={styles.p}>
              {p}
            </Text>
          ))}
        </ScrollView>
        <Button label="I understand" color={guru.theme.accent} onPress={() => update('acceptedNotice', true)} style={{ marginTop: 12 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,4,12,0.85)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 24, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 12 },
  p: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 12 },
});
