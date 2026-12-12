import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Dimensions, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import * as Haptics from 'expo-haptics';

import { useTheme } from '../../context/ThemeContext';
import { Exercise, ExerciseSessionEntry, WeightUnit } from '../../types';
import { analyzeMonthlyOverload, calculateSessionVolumeKg } from '../../utils/analytics';
import { convertKgNumberToUnit } from '../../utils/weightConversion';

const { width } = Dimensions.get('window');

interface ExerciseProgressSectionProps {
  routineExercises: Exercise[];
  selectedExerciseId: string | null;
  selectedExHistory: ExerciseSessionEntry[];
  weightUnit: WeightUnit;
  onSelectExercise: (id: string) => void;
  onOpenFullHistory: () => void;
}

const sampleChartEntries = (entries: ExerciseSessionEntry[], maxPoints = 5) => {
  if (entries.length <= maxPoints) return entries;
  const step = (entries.length - 1) / (maxPoints - 1);
  return Array.from({ length: maxPoints }, (_, i) => entries[Math.round(i * step)]);
};

export default function ExerciseProgressSection({
  routineExercises,
  selectedExerciseId,
  selectedExHistory,
  weightUnit,
  onSelectExercise,
  onOpenFullHistory,
}: ExerciseProgressSectionProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  const selectedExercise = routineExercises.find((e) => e.id === selectedExerciseId) || null;
  const summary = useMemo(() => analyzeMonthlyOverload(selectedExHistory), [selectedExHistory]);

  const formatW = (kg: number) => `${convertKgNumberToUnit(kg, weightUnit)} ${weightUnit}`;

  const deltaBadge = useMemo(() => {
    if (summary.status === 'up_weight') {
      const converted = convertKgNumberToUnit(summary.deltaWeightKg, weightUnit);
      return {
        text: `+${converted} ${weightUnit}`,
        bg: c.accentSoft,
        border: c.accentBorder,
        color: c.accent,
      };
    }
    if (summary.status === 'up_reps') {
      return {
        text: `+${summary.deltaReps} reps`,
        bg: c.accentSoft,
        border: c.accentBorder,
        color: c.accent,
      };
    }
    if (summary.status === 'same') {
      return {
        text: 'Sin cambio',
        bg: c.surfaceElevated,
        border: c.border,
        color: c.textSecondary,
      };
    }
    if (summary.status === 'down') {
      const text =
        summary.deltaWeightKg < 0
          ? `${convertKgNumberToUnit(summary.deltaWeightKg, weightUnit)} ${weightUnit}`
          : `${summary.deltaReps} reps`;
      return {
        text,
        bg: c.dangerSoft,
        border: c.danger,
        color: c.danger,
      };
    }
    return null;
  }, [summary, weightUnit, c]);

  const chartData = useMemo(() => {
    if (selectedExHistory.length === 0) return null;
    const sampled = sampleChartEntries(selectedExHistory, 5);
    if (sampled.length === 1) {
      const val = convertKgNumberToUnit(sampled[0].maxWeight, weightUnit);
      return {
        labels: [sampled[0].shortDate, 'Hoy'],
        values: [val, val],
      };
    }
    return {
      labels: sampled.map((s) => s.shortDate),
      values: sampled.map((s) => convertKgNumberToUnit(s.maxWeight, weightUnit)),
    };
  }, [selectedExHistory, weightUnit]);

  const recentSessions = useMemo(
    () => [...selectedExHistory].reverse().slice(0, 5),
    [selectedExHistory]
  );

  if (routineExercises.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[tokens.typography.body, { color: c.textSecondary, textAlign: 'center' }]}>
          Agrega ejercicios en tu rutina para ver tu progresión aquí.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      {/* Compact Exercise Selector Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        {routineExercises.map((ex) => {
          const active = ex.id === selectedExerciseId;
          return (
            <TouchableOpacity
              key={ex.id}
              activeOpacity={0.75}
              style={[
                styles.exercisePill,
                {
                  backgroundColor: active ? c.accent : c.surface,
                  borderColor: active ? c.accent : c.border,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                onSelectExercise(ex.id);
              }}
            >
              <Text
                style={[
                  styles.exercisePillText,
                  { color: active ? c.accentText : c.textSecondary },
                ]}
                numberOfLines={1}
              >
                {ex.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* At-a-Glance Overload Card */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.cardHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
              {selectedExercise?.muscle || 'Ejercicio'}
            </Text>
            <Text style={[styles.exerciseTitle, { color: c.textPrimary }]} numberOfLines={1}>
              {selectedExercise?.name}
            </Text>
          </View>

          {deltaBadge && (
            <View
              style={[
                styles.deltaBadge,
                { backgroundColor: deltaBadge.bg, borderColor: deltaBadge.border },
              ]}
            >
              <Text
                style={[
                  styles.deltaText,
                  tokens.typography.tabularNums,
                  { color: deltaBadge.color },
                ]}
              >
                {deltaBadge.text}
              </Text>
            </View>
          )}
        </View>

        {summary.latest ? (
          <>
            {/* Last Session vs 1 Month Ago */}
            <View style={styles.compareRow}>
              <View
                style={[
                  styles.compareBox,
                  { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle },
                ]}
              >
                <Text style={[styles.compareLabel, { color: c.textTertiary }]}>
                  {summary.baselineLabel}
                </Text>
                <Text
                  style={[
                    styles.compareValueMuted,
                    tokens.typography.tabularNums,
                    { color: c.textSecondary },
                  ]}
                >
                  {summary.baseline
                    ? `${formatW(summary.baseline.maxWeight)} × ${summary.baseline.bestRepsAtMax}`
                    : '—'}
                </Text>
              </View>

              <Ionicons name="arrow-forward" size={16} color={c.textTertiary} />

              <View
                style={[
                  styles.compareBox,
                  { backgroundColor: c.surfaceElevated, borderColor: c.accentBorder },
                ]}
              >
                <Text style={[styles.compareLabel, { color: c.accent }]}>
                  Última sesión ({summary.latest.shortDate})
                </Text>
                <Text
                  style={[
                    styles.compareValue,
                    tokens.typography.tabularNums,
                    { color: c.textPrimary },
                  ]}
                >
                  {formatW(summary.latest.maxWeight)} × {summary.latest.bestRepsAtMax}
                </Text>
              </View>
            </View>

            {/* Actionable Target Line */}
            <View
              style={[
                styles.goalStrip,
                { backgroundColor: c.accentSoft, borderColor: c.accentBorder },
              ]}
            >
              <Ionicons name="flag-outline" size={14} color={c.accent} />
              <Text style={[styles.goalText, { color: c.textPrimary }]}>
                Objetivo hoy:{' '}
                <Text style={{ fontWeight: '700', color: c.accent }}>
                  Supera {formatW(summary.latest.maxWeight)} × {summary.latest.bestRepsAtMax}
                </Text>
              </Text>
            </View>
          </>
        ) : (
          <Text style={[tokens.typography.caption, { color: c.textSecondary, marginTop: 4 }]}>
            Aún no hay sesiones registradas para este ejercicio.
          </Text>
        )}
      </View>

      {/* Clean Progression Chart + Recent Sessions Table */}
      {chartData && (
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.cardHeaderRow}>
            <Text style={[tokens.typography.sectionLabel, { color: c.textSecondary }]}>
              Progresión ({weightUnit})
            </Text>
            <TouchableOpacity onPress={onOpenFullHistory} activeOpacity={0.7}>
              <Text style={[styles.linkText, { color: c.info }]}>Ver todo →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chartWrap}>
            <LineChart
              data={{
                labels: chartData.labels,
                datasets: [{ data: chartData.values, strokeWidth: 2 }],
              }}
              width={width - 56}
              height={165}
              yAxisSuffix={` ${weightUnit}`}
              withVerticalLines={false}
              withOuterLines={false}
              segments={4}
              chartConfig={{
                backgroundColor: c.surface,
                backgroundGradientFrom: c.surface,
                backgroundGradientTo: c.surface,
                decimalPlaces: 0,
                color: () => c.accent,
                labelColor: () => c.textTertiary,
                propsForDots: {
                  r: '4',
                  strokeWidth: '1.5',
                  stroke: c.surface,
                  fill: c.accent,
                },
                propsForBackgroundLines: {
                  strokeWidth: 0.75,
                  stroke: c.border,
                },
                propsForLabels: {
                  fontSize: 10,
                },
              }}
              bezier
              style={styles.chart}
            />
          </View>

          {/* Recent Sessions Table: Date | Top Set | Total Volume */}
          <View style={[styles.tableDivider, { backgroundColor: c.border }]} />
          <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 1, color: c.textTertiary }]}>FECHA</Text>
            <Text style={[styles.th, { flex: 1.2, color: c.textTertiary }]}>TOP SET</Text>
            <Text style={[styles.th, { flex: 1, textAlign: 'right', color: c.textTertiary }]}>
              VOLUMEN
            </Text>
          </View>

          {recentSessions.map((session) => {
            const volConverted = Math.round(
              convertKgNumberToUnit(calculateSessionVolumeKg(session), weightUnit)
            );
            return (
              <View
                key={session.date}
                style={[styles.tableRow, { borderTopColor: c.borderSubtle }]}
              >
                <Text
                  style={[
                    styles.tdMuted,
                    tokens.typography.tabularNums,
                    { flex: 1, color: c.textSecondary },
                  ]}
                >
                  {session.fullDateLabel}
                </Text>
                <Text
                  style={[
                    styles.tdMain,
                    tokens.typography.tabularNums,
                    { flex: 1.2, color: c.textPrimary },
                  ]}
                >
                  {formatW(session.maxWeight)} × {session.bestRepsAtMax}
                </Text>
                <Text
                  style={[
                    styles.tdMuted,
                    tokens.typography.tabularNums,
                    { flex: 1, textAlign: 'right', color: c.textSecondary },
                  ]}
                >
                  {volConverted.toLocaleString()} {weightUnit}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  pillsRow: { gap: 8, paddingVertical: 2 },
  exercisePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 180,
  },
  exercisePillText: { fontSize: 13, fontWeight: '600' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  exerciseTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: 2,
  },
  deltaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  deltaText: { fontSize: 12, fontWeight: '700' },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compareBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  compareLabel: { fontSize: 11, fontWeight: '600' },
  compareValue: { fontSize: 16, fontWeight: '700' },
  compareValueMuted: { fontSize: 15, fontWeight: '600' },
  goalStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  goalText: { fontSize: 13, fontWeight: '500' },
  linkText: { fontSize: 12, fontWeight: '600' },
  chartWrap: { alignItems: 'center', marginTop: 4 },
  chart: { borderRadius: 10, marginLeft: -12 },
  tableDivider: { height: 1, marginTop: 2 },
  tableHead: { flexDirection: 'row', paddingVertical: 4 },
  th: { fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  tdMain: { fontSize: 13, fontWeight: '600' },
  tdMuted: { fontSize: 13, fontWeight: '500' },
});
