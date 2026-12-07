import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { Exercise, WeightUnit } from '../../../types';

interface SetLoggerHeaderProps {
  activeExercise: Exercise | null;
  activeExIndex: number;
  totalExercisesCount: number;
  routineTitle?: string;
  weightUnit: WeightUnit;
  onToggleWeightUnit: () => void;
  onClose: () => void;
}

export default function SetLoggerHeader({
  activeExercise,
  activeExIndex,
  totalExercisesCount,
  routineTitle,
  weightUnit,
  onToggleWeightUnit,
  onClose,
}: SetLoggerHeaderProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={[styles.metaText, { color: c.textSecondary }]}>
          {activeExIndex + 1} / {totalExercisesCount || 1} · {activeExercise?.muscle || routineTitle}
        </Text>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.unitPill,
              {
                backgroundColor: c.surfaceElevated,
                borderColor: c.border,
              },
            ]}
            onPress={onToggleWeightUnit}
            activeOpacity={0.7}
          >
            <Text style={[styles.unitText, { color: c.textPrimary }]}>
              {weightUnit.toUpperCase()}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.closeBtn,
              { backgroundColor: c.surfaceElevated, borderColor: c.border },
            ]}
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={16} color={c.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={[tokens.typography.title, { color: c.textPrimary }]} numberOfLines={2}>
        {activeExercise?.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  unitText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
