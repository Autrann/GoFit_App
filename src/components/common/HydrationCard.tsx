import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';

interface HydrationCardProps {
  liters: number;
  goalLiters?: number;
  stepMl?: number;
  onChangeLiters: (newLiters: number) => void;
}

export default function HydrationCard({
  liters,
  goalLiters = 3.0,
  stepMl = 250,
  onChangeLiters,
}: HydrationCardProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const stepLiters = stepMl / 1000;
  const pct = Math.min(100, Math.round((liters / goalLiters) * 100));

  const handleAdjust = (deltaLiters: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextVal = Math.max(0, Math.min(6.0, parseFloat((liters + deltaLiters).toFixed(2))));
    onChangeLiters(nextVal);
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.leftRow}>
          <View style={[styles.iconBox, { backgroundColor: c.infoSoft }]}>
            <Ionicons name="water-outline" size={16} color={c.info} />
          </View>
          <View>
            <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
              Hidratación
            </Text>
            <Text style={[styles.subText, { color: c.textSecondary }]}>
              {pct}% de {goalLiters.toFixed(1)} L
            </Text>
          </View>
        </View>

        <View style={styles.valueRow}>
          <Text
            style={[
              styles.bigValue,
              tokens.typography.tabularNums,
              { color: c.textPrimary },
            ]}
          >
            {liters.toFixed(2)}
          </Text>
          <Text style={[styles.unitText, { color: c.textSecondary }]}>L</Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: c.surfaceElevated }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: c.info }]} />
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={[
            styles.stepButton,
            { backgroundColor: c.surfaceElevated, borderColor: c.border },
            liters <= 0 && { opacity: 0.4 },
          ]}
          activeOpacity={0.75}
          disabled={liters <= 0}
          onPress={() => handleAdjust(-stepLiters)}
        >
          <Ionicons name="remove" size={15} color={c.textSecondary} />
          <Text style={[styles.stepBtnText, { color: c.textSecondary }]}>-{stepMl} ml</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.stepButton,
            { backgroundColor: c.infoSoft, borderColor: c.info },
          ]}
          activeOpacity={0.75}
          onPress={() => handleAdjust(stepLiters)}
        >
          <Ionicons name="add" size={15} color={c.info} />
          <Text style={[styles.stepBtnText, { color: c.info }]}>+{stepMl} ml</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subText: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  bigValue: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  unitText: { fontSize: 12, fontWeight: '600' },
  track: { width: '100%', height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  controlsRow: { flexDirection: 'row', gap: 8 },
  stepButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  stepBtnText: { fontSize: 12, fontWeight: '600' },
});
