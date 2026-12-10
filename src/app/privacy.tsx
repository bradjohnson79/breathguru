import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme';

// The privacy policy, shown in the app and on the web at /privacy (the link the
// App Store and Google Play listings point to).

const UPDATED = '10 December 2026';

const SECTIONS: [string, string][] = [
  ['The short version', '3D Prana Guru does not collect, store or share any personal data. There is no account, no sign-up, no advertising and no analytics. Everything stays on your device.'],
  ['What stays on your device', 'Your profiles (a first name you choose), your practice history and streaks, your favourites and your settings are saved in a private database inside the app on your device. They never leave it, and deleting the app deletes them.'],
  ['Heart rate monitors', 'If you choose to pair a Bluetooth heart rate monitor, the app reads your heart rate during a session so your guru can respond to it, and saves a short summary (starting, ending, lowest and average beats per minute) with that session in your on-device history. Heart rate data is never sent anywhere. Bluetooth is used only to talk to the monitor you choose, never to find your location.'],
  ['Network', 'The app works fully offline. The practices, voices and 3D scenes are all built in, so the app does not need to send or receive anything over the internet.'],
  ['Children', 'The app collects no data from anyone, including children.'],
  ['Health', 'The practices are for general wellbeing and are not medical advice. Please read the health notice in the app before you practise.'],
  ['Changes', 'If this policy ever changes, the new version will be published here with a new date.'],
];

export default function Privacy() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 40 }}>
      <Text style={styles.title}>Privacy Policy</Text>
      <Text style={styles.updated}>3D Prana Guru · Last updated {UPDATED}</Text>
      {SECTIONS.map(([h, body]) => (
        <React.Fragment key={h}>
          <Text style={styles.h}>{h}</Text>
          <Text style={styles.p}>{body}</Text>
        </React.Fragment>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 28, fontWeight: '800' },
  updated: { color: colors.faint, fontSize: 13, marginTop: 4, marginBottom: 8 },
  h: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 20 },
  p: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 6 },
});
