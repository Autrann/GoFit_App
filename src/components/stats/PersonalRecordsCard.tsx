import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { formatReadableDate } from '../../utils/analytics';
import { convertKgNumberToUnit } from '../../utils/weightConversion';
import { CustomPRItem, Exercise, WeightUnit } from '../../types';

interface PersonalRecordsCardProps {
  customPRsList: CustomPRItem[];
  weightUnit: WeightUnit;
  onOpenNewPR: () => void;
  onEditPR: (exercise: Exercise) => void;
}

export default function PersonalRecordsCard({
  customPRsList,
  weightUnit,
  onOpenNewPR,
  onEditPR,
}: PersonalRecordsCardProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.headerRow}>
        <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
          Récords personales (PR)
        </Text>

        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          onPress={() => {
            Haptics.selectionAsync();
            onOpenNewPR();
          }}
        >
          <Ionicons name="add" size={14} color={c.textPrimary} />
          <Text style={[styles.addBtnText, { color: c.textPrimary }]}>Nuevo</Text>
        </TouchableOpacity>
      </View>

      {customPRsList.length === 0 ? (
        <Text style={[tokens.typography.caption, { color: c.textSecondary }]}>
          Guarda tus mejores marcas (1RM o récords de repeticiones) para seguirlos aquí.
        </Text>
      ) : (
        <View>
          {customPRsList.map((prItem, idx) => (
            <TouchableOpacity
              key={prItem.exerciseId}
              style={[
                styles.prRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: c.borderSubtle },
              ]}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.selectionAsync();
                onEditPR({
                  id: prItem.exerciseId,
                  name: prItem.exerciseName,
                  muscle: prItem.muscle,
                  image: '',
                });
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.prName, { color: c.textPrimary }]} numberOfLines={1}>
                  {prItem.exerciseName}
                </Text>
                <Text style={[styles.prMeta, { color: c.textTertiary }]}>
                  {prItem.muscle} · {formatReadableDate(prItem.date)}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={[
                    styles.prWeight,
                    tokens.typography.tabularNums,
                    { color: c.accent },
                  ]}
                >
                  {convertKgNumberToUnit(prItem.weight, weightUnit)} {weightUnit}
                </Text>
                <Text
                  style={[
                    styles.prReps,
                    tokens.typography.tabularNums,
                    { color: c.textSecondary },
                  ]}
                >
                  × {prItem.reps} {prItem.reps === 1 ? 'rep' : 'reps'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  addBtnText: { fontSize: 12, fontWeight: '600' },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },
  prName: { fontSize: 14, fontWeight: '600' },
  prMeta: { fontSize: 12, marginTop: 2 },
  prWeight: { fontSize: 15, fontWeight: '700' },
  prReps: { fontSize: 11, fontWeight: '500', marginTop: 1 },
});
