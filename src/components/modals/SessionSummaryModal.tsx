import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useTheme } from '../../context/ThemeContext';
import { useGoFitStore } from '../../store/useGoFitStore';
import { WorkoutDayLog } from '../../types';
import { buildSessionSummary } from '../../utils/sessionSummary';
import { convertKgNumberToUnit } from '../../utils/weightConversion';
import GoFitBottomSheet from '../common/GoFitBottomSheet';

interface SessionSummaryModalProps {
  visible: boolean;
  workoutLog: WorkoutDayLog | null;
  onClose: () => void;
}

type SummaryTab = 'exercise' | 'muscle';

export default function SessionSummaryModal({
  visible,
  workoutLog,
  onClose,
}: SessionSummaryModalProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  const routine = useGoFitStore((s) => s.routine);
  const customExercises = useGoFitStore((s) => s.userProfile?.customExercises || []);
  const weightUnit = useGoFitStore((s) => s.weightUnit);

  const [activeTab, setActiveTab] = useState<SummaryTab>('exercise');

  const summary = useMemo(
    () => buildSessionSummary(workoutLog, routine, customExercises),
    [workoutLog, routine, customExercises]
  );

  const formatTonnage = (kg: number) => {
    const converted = Math.round(convertKgNumberToUnit(kg, weightUnit));
    return `${converted.toLocaleString()} ${weightUnit}`;
  };

  const formatSetWeight = (kg: number) => {
    if (kg <= 0) return 'BW';
    return `${convertKgNumberToUnit(kg, weightUnit)} ${weightUnit}`;
  };

  return (
    <GoFitBottomSheet
      visible={visible}
      onClose={onClose}
      backgroundColor={c.bg}
      maxHeight="90%"
      noPadding={true}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.dateText, { color: c.textTertiary }]}>
            {summary.dateLabel}
          </Text>
          <Text style={[tokens.typography.title, { color: c.textPrimary }]} numberOfLines={1}>
            {summary.routineTitle}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          onPress={onClose}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={16} color={c.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Top KPI Row */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textTertiary }]}>Series</Text>
          <Text
            style={[
              styles.kpiValue,
              tokens.typography.tabularNums,
              { color: c.textPrimary },
            ]}
          >
            {summary.totalSets}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textTertiary }]}>Tonelaje</Text>
          <Text
            style={[
              styles.kpiValue,
              tokens.typography.tabularNums,
              { color: c.accent },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatTonnage(summary.totalTonnageKg)}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textTertiary }]}>Ejercicios</Text>
          <Text
            style={[
              styles.kpiValue,
              tokens.typography.tabularNums,
              { color: c.textPrimary },
            ]}
          >
            {summary.totalExercises}
          </Text>
        </View>
      </View>

      {/* Segmented Toggle: Por Ejercicio | Por Músculo */}
      <View style={styles.toggleWrap}>
        <View
          style={[
            styles.segmentedBar,
            { backgroundColor: c.surface, borderColor: c.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === 'exercise' && {
                backgroundColor: c.surfaceElevated,
                borderColor: c.border,
              },
            ]}
            activeOpacity={0.75}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab('exercise');
            }}
          >
            <Text
              style={[
                styles.segmentText,
                { color: activeTab === 'exercise' ? c.textPrimary : c.textTertiary },
              ]}
            >
              Por Ejercicio
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === 'muscle' && {
                backgroundColor: c.surfaceElevated,
                borderColor: c.border,
              },
            ]}
            activeOpacity={0.75}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab('muscle');
            }}
          >
            <Text
              style={[
                styles.segmentText,
                { color: activeTab === 'muscle' ? c.textPrimary : c.textTertiary },
              ]}
            >
              Por Músculo
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {summary.totalSets === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.emptyText, { color: c.textSecondary }]}>
              No hay series completadas en esta sesión.
            </Text>
          </View>
        ) : activeTab === 'exercise' ? (
          summary.exercises.map((ex) => (
            <View
              key={ex.exerciseId}
              style={[styles.itemCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={styles.itemHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: c.textPrimary }]} numberOfLines={1}>
                    {ex.name}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.textTertiary }]}>
                    {ex.muscleGroup} · {ex.totalSets} {ex.totalSets === 1 ? 'serie' : 'series'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.itemTonnage,
                    tokens.typography.tabularNums,
                    { color: c.textSecondary },
                  ]}
                >
                  {formatTonnage(ex.tonnageKg)}
                </Text>
              </View>

              <View style={styles.setsWrap}>
                {ex.sets.map((s) => (
                  <View
                    key={s.setNumber}
                    style={[
                      styles.setPill,
                      { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle },
                    ]}
                  >
                    <Text
                      style={[
                        styles.setPillText,
                        tokens.typography.tabularNums,
                        { color: c.textPrimary },
                      ]}
                    >
                      {formatSetWeight(s.weightKg)} × {s.reps}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))
        ) : (
          summary.muscles.map((m) => (
            <View
              key={m.muscleGroup}
              style={[styles.itemCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={styles.itemHeader}>
                <View>
                  <Text style={[styles.itemTitle, { color: c.textPrimary }]}>
                    {m.muscleGroup}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.textTertiary }]}>
                    {m.totalSets} {m.totalSets === 1 ? 'serie' : 'series'}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={[
                      styles.itemTonnage,
                      tokens.typography.tabularNums,
                      { color: c.textPrimary },
                    ]}
                  >
                    {formatTonnage(m.tonnageKg)}
                  </Text>
                  <Text
                    style={[
                      styles.shareText,
                      tokens.typography.tabularNums,
                      { color: c.accent },
                    ]}
                  >
                    {m.sharePct}%
                  </Text>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: c.surfaceElevated }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(4, m.sharePct)}%`, backgroundColor: c.accent },
                  ]}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </GoFitBottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 12,
  },
  dateText: { fontSize: 12, fontWeight: '500', marginBottom: 2 },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  kpiLabel: { fontSize: 11, fontWeight: '500' },
  kpiValue: { fontSize: 17, fontWeight: '700' },
  toggleWrap: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  segmentedBar: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentText: { fontSize: 13, fontWeight: '600' },
  scrollArea: { paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 32, gap: 10 },
  emptyBox: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13 },
  itemCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemSub: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  itemTonnage: { fontSize: 13, fontWeight: '600' },
  shareText: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  setsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  setPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
  },
  setPillText: { fontSize: 12, fontWeight: '600' },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
});
