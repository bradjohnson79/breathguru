import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Step } from '../engine/timeline';

// The illuminated breath counter from the Prime Mentor Explains pranayama
// long-form: a dark glass disc, a faint guide ring, a glowing arc that sweeps
// clockwise from the top through the phase, the count in the middle (counting
// up with the guru: 1, 2, 3 ...), the phase word under it and round pearls above.

const IN = '#a8f6ff';
const OUT = '#ffd690';
const HOLD = '#ffffff';

function arcPath(cx: number, cy: number, r: number, u: number) {
  const a0 = -Math.PI / 2;
  const a1 = a0 + Math.PI * 2 * Math.min(0.9999, Math.max(0.0001, u));
  const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${u > 0.5 ? 1 : 0} 1 ${x1} ${y1}`;
}

export function phaseWord(step: Step) {
  switch (step.kind) {
    case 'inhale': return 'BREATHE IN';
    case 'exhale': return 'BREATHE OUT';
    case 'hold': return 'HOLD';
    case 'holdEmpty': return 'HOLD · EMPTY';
    case 'rapid': return 'PUMP';
    default: return '';
  }
}

export function BreathCounter({ step, stepElapsed, beat, size = 150 }: { step: Step; stepElapsed: number; beat: number; size?: number }) {
  const rapid = step.kind === 'rapid';
  const cs = step.countSeconds ?? 1;
  const total = rapid ? step.beats ?? 1 : Math.max(1, Math.round(step.seconds / cs));
  // Count up, in step with the narration ("Breathe in ... two ... three"). Walking counts steps.
  const count = rapid ? Math.min(total, beat + 1) : Math.min(total, Math.floor(stepElapsed / cs) + 1);
  const u = Math.min(1, stepElapsed / Math.max(0.001, step.seconds));
  const col = step.kind === 'inhale' ? IN : step.kind === 'exhale' ? OUT : step.kind === 'rapid' ? OUT : HOLD;
  const glow = step.kind === 'inhale' ? 'rgba(120,230,255,' : 'rgba(255,180,80,';
  const age = rapid ? 1 : (stepElapsed - (count - 1) * cs) / cs;
  const pop = 1 + 0.12 * Math.max(0, 1 - age / 0.25);

  const R0 = size * 0.36;
  const c = size / 2;
  const n = step.totalRounds;

  return (
    <View style={{ alignItems: 'center' }} accessibilityLabel={`${phaseWord(step)} ${count}`}>
      {step.demo && <Text style={styles.demo}>{step.demo === 'slow' ? 'WATCH · SLOWLY' : 'WATCH · NORMAL PACE'}</Text>}
      {n > 1 && !step.demo && (
        <View style={styles.pearls}>
          {Array.from({ length: Math.min(n, 16) }, (_, i) => {
            const done = i < step.round - 1;
            const curr = i === step.round - 1;
            const d = curr ? 9 : 7;
            return (
              <View
                key={i}
                style={{
                  width: d, height: d, borderRadius: d / 2, marginHorizontal: 3,
                  backgroundColor: done ? '#fef9c2' : curr ? '#ffffff' : 'rgba(255,255,255,0.6)',
                  opacity: done ? 1 : curr ? 0.85 : 0.3,
                  shadowColor: '#f2be5a', shadowOpacity: done ? 0.9 : 0, shadowRadius: 5, shadowOffset: { width: 0, height: 0 },
                }}
              />
            );
          })}
        </View>
      )}
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={R0 * 1.35} fill="rgba(2,6,24,0.42)" />
          <Circle cx={c} cy={c} r={R0} stroke="rgba(255,240,210,0.7)" strokeOpacity={0.35} strokeWidth={2} fill="none" />
          {/* glow: wide soft strokes under the bright arc */}
          <Path d={arcPath(c, c, R0, u)} stroke={`${glow}0.12)`} strokeWidth={size * 0.16} strokeLinecap="round" fill="none" />
          <Path d={arcPath(c, c, R0, u)} stroke={`${glow}0.28)`} strokeWidth={size * 0.09} strokeLinecap="round" fill="none" />
          <Path d={arcPath(c, c, R0, u)} stroke={col} strokeWidth={size * 0.045} strokeLinecap="round" fill="none" />
        </Svg>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.center}>
            <Text
              style={[
                styles.count,
                { fontSize: size * 0.4, color: col, textShadowColor: `${glow}0.9)`, transform: [{ scale: pop }] },
              ]}
            >
              {count}
            </Text>
          </View>
        </View>
      </View>
      <Text style={styles.word}>{phaseWord(step)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  demo: { color: '#fef9c2', fontSize: 13, fontWeight: '700', letterSpacing: 2, marginBottom: 6, textShadowColor: 'rgba(242,190,90,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 },
  pearls: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  count: { fontWeight: '700', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14, includeFontPadding: false },
  word: {
    color: '#ffffff', fontSize: 17, fontWeight: '600', letterSpacing: 1.5, marginTop: 2,
    textShadowColor: 'rgba(2,6,24,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10,
  },
});
