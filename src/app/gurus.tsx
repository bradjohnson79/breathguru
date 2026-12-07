import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Emblem } from '../components/ui';
import { GURUS } from '../data';
import { joinSay, sayLine } from '../data/gurus';
import { speakAs } from '../engine/voice';
import { GuruPreview } from '../scenes/GuruPreview';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

export default function Gurus() {
  const { guru: current, update } = useAppState();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <GuruPreview guru={current} onTap={() => speakAs(current, sayLine(current, 'welcome', Date.now()), true)} />
      <Text style={styles.previewHint}>Drag to turn {current.name} around. Tap to say hello.</Text>
      <Text style={styles.intro}>Each guru has their own voice, words and colours. Your choice guides every practice.</Text>
      {GURUS.map((g) => {
        const selected = g.id === current.id;
        return (
          <Pressable
            key={g.id}
            onPress={() => update('guruId', g.id)}
          >
            <Card style={[styles.card, selected && { borderColor: g.theme.accent, backgroundColor: colors.cardHigh }]}>
              <View style={styles.row}>
                <Emblem glyph={g.emblem} color={g.theme.accent} size={64} />
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={styles.name}>{g.name}</Text>
                  <Text style={[styles.title, { color: g.theme.accent }]}>{g.title}</Text>
                  <Text style={styles.tradition}>{g.tradition}</Text>
                </View>
                {selected && <Text style={[styles.check, { color: g.theme.accent }]}>✓</Text>}
              </View>
              <Text style={styles.bio}>{g.bio}</Text>
              <Button
                label="Hear a greeting"
                variant="ghost"
                color={g.theme.accent}
                style={{ marginTop: 12, paddingVertical: 10 }}
                onPress={() => {
                  speakAs(g, joinSay(sayLine(g, 'welcome', 0), sayLine(g, 'begin', 0)), true);
                }}
              />
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  previewHint: { color: colors.faint, fontSize: 13, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  intro: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 16 },
  card: { marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: colors.text, fontSize: 22, fontWeight: '800' },
  title: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  tradition: { color: colors.faint, fontSize: 13, marginTop: 2 },
  check: { fontSize: 24, fontWeight: '800' },
  bio: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 14 },
});
