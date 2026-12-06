import React from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '../theme';

export function Pill({ label, active, onPress, color }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.pill, active && { backgroundColor: color ?? colors.text, borderColor: color ?? colors.text }]}
    >
      <Text style={[styles.pillText, active && { color: colors.bg }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  color,
  variant = 'solid',
  style,
  ...rest
}: { label: string; color?: string; variant?: 'solid' | 'ghost'; style?: StyleProp<ViewStyle> } & PressableProps) {
  const solid = variant === 'solid';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        solid ? { backgroundColor: color ?? colors.text } : { borderColor: color ?? colors.border, borderWidth: 1 },
        pressed && { opacity: 0.8 },
        style,
      ]}
      {...rest}
    >
      <Text style={[styles.buttonText, { color: solid ? colors.bg : color ?? colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Emblem({ glyph, color, size = 48 }: { glyph: string; color: string; size?: number }) {
  return (
    <View style={[styles.emblem, { width: size, height: size, borderRadius: size / 2, borderColor: color, shadowColor: color }]}>
      <Text style={{ color, fontSize: size * 0.5 }}>{glyph}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
    marginBottom: 8,
  },
  pillText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  button: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: radius.pill, alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '700', letterSpacing: 0.3 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: colors.border },
  section: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 24, marginBottom: 10 },
  emblem: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.04)',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
});
