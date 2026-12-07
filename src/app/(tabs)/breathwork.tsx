import React from 'react';

import { CategoryScreen, type Filter } from '../../components/CategoryScreen';

const FILTERS: Filter[] = [
  { id: 'calming', label: 'Calming', test: (e) => e.category === 'calming' },
  { id: 'energizing', label: 'Energizing', test: (e) => e.category === 'energizing' },
  { id: 'balancing', label: 'Balancing', test: (e) => e.category === 'balancing' },
  { id: 'cooling', label: 'Cooling', test: (e) => e.category === 'cooling' },
  { id: 'focus', label: 'Focus', test: (e) => e.category === 'focus' },
  { id: 'nidra', label: 'Yoga Nidra', test: (e) => e.category === 'nidra' },
];

export default function Breathwork() {
  return (
    <CategoryScreen
      title="Breathwork"
      subtitle="Pranayama and Yoga Nidra, guided breath by breath."
      categories={['calming', 'energizing', 'balancing', 'cooling', 'focus', 'nidra']}
      filters={FILTERS}
    />
  );
}
