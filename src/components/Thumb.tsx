import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { THUMBS } from '../data/thumbs';
import { colors } from '../theme';

/** The small looping 3D thumbnail of an exercise, played by the chosen guru. */
export function Thumb({ id, guruId, size = 76, radius = 18, style }: { id: string; guruId: string; size?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const key = id === 'walking-meditation' ? 'posture-standing' : id;
  const src = THUMBS[guruId]?.[key] ?? THUMBS.anadriya?.[key];
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: radius }, style]}>
      {src != null && <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" autoplay transition={150} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.cardHigh, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.08)' },
});
