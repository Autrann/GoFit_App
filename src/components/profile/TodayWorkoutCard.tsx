import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { imageMap } from '../../assets/imgs/imageMap';
import {
  DayPlan,
  Exercise,
  ExerciseStatusInfo,
  WorkoutSummary,
} from '../../types';

interface TodayWorkoutCardProps {
  todayPlan: DayPlan | null;
  tomorrowName: string;
  tomorrowPlan: DayPlan | null;
  isFinished: boolean;
  isLogging: boolean;
  totalExercisesCount: number;
  getExerciseStatus: (exerciseId: string) => ExerciseStatusInfo;
  generateSummary: () => WorkoutSummary;
  onToggleLogging: (val: boolean) => void;
  onOpenExerciseModal: (exercise: Exercise) => void;
  onFinishWorkout: () => void;
  onOpenSessionSummary?: () => void;
  onNavigateRoutine: () => void;
  onNavigateStats: () => void;
}

export default function TodayWorkoutCard({
  todayPlan,
  tomorrowName,
  tomorrowPlan,
  isFinished,
  isLogging,
  totalExercisesCount,
  getExerciseStatus,
  generateSummary,
  onToggleLogging,
  onOpenExerciseModal,
  onFinishWorkout,
  onOpenSessionSummary,
  onNavigateRoutine,
  onNavigateStats,
}: TodayWorkoutCardProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  if (!todayPlan) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
          Sin rutina hoy
        </Text>
        <Text style={[styles.cardTitle, { color: c.textPrimary }]}>
          Configura tu entrenamiento
        </Text>
        <Text style={[styles.bodyText, { color: c.textSecondary }]}>
          Agrega tus días y ejercicios en la pestaña Rutina para comenzar.
        </Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: c.accent }]}
          activeOpacity={0.85}
          onPress={onNavigateRoutine}
        >
          <Text style={[styles.primaryBtnText, { color: c.accentText }]}>
            Configurar rutina
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isFinished) {
    const summary = generateSummary();
    return (
      <View style={{ gap: 12 }}>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.accentBorder }]}>
          <Text style={[tokens.typography.sectionLabel, { color: c.accent }]}>
            Sesión completada
          </Text>
          <Text style={[styles.cardTitle, { color: c.textPrimary }]}>
            Entrenamiento finalizado
          </Text>
          <Text style={[styles.bodyText, { color: c.textSecondary }]}>
            Descansa y recupérate para la siguiente sesión.
          </Text>

          <View
            style={[
              styles.innerBox,
              { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle },
            ]}
          >
            <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
              Mañana ({tomorrowName})
            </Text>
            <Text style={[styles.innerTitle, { color: c.textPrimary }]}>
              {tomorrowPlan?.isRest
                ? 'Día de descanso'
                : tomorrowPlan?.title || 'Entrenamiento'}
            </Text>
          </View>

          {onOpenSessionSummary && (
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: c.accent }]}
              activeOpacity={0.85}
              onPress={onOpenSessionSummary}
            >
              <Ionicons name="analytics-outline" size={16} color={c.accentText} />
              <Text style={[styles.primaryBtnText, { color: c.accentText }]}>
                Ver resumen de sesión
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
            Resumen de sobrecarga
          </Text>
          <Text style={[styles.summaryTitle, { color: c.textPrimary }]}>{summary.title}</Text>
          <Text style={[styles.bodyText, { color: c.textSecondary }]}>{summary.subtitle}</Text>
          {summary.improved.length > 0 && (
            <Text style={[styles.deltaLine, { color: c.accent }]}>
              ↑ Mejoraste en: {summary.improved.join(', ')}
            </Text>
          )}
          {summary.decreased.length > 0 && (
            <Text style={[styles.deltaLine, { color: c.danger }]}>
              ↓ Menor volumen en: {summary.decreased.join(', ')}
            </Text>
          )}
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
            activeOpacity={0.8}
            onPress={onNavigateStats}
          >
            <Text style={[styles.secondaryBtnText, { color: c.textPrimary }]}>
              Ver progreso completo
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (todayPlan.isRest) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
          Recuperación
        </Text>
        <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Hoy es día de descanso</Text>
        <Text style={[styles.bodyText, { color: c.textSecondary }]}>
          El músculo crece cuando descansas. Mantén tu hidratación al día.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isLogging ? c.accent : c.textTertiary },
            ]}
          />
          <Text
            style={[
              tokens.typography.sectionLabel,
              { color: isLogging ? c.accent : c.textTertiary },
            ]}
          >
            {isLogging ? 'En curso' : 'Rutina de hoy'}
          </Text>
        </View>

        {todayPlan.muscles?.length > 0 && (
          <Text style={[styles.muscleTag, { color: c.textSecondary }]}>
            {todayPlan.muscles.slice(0, 2).join(' · ')}
          </Text>
        )}
      </View>

      <Text style={[styles.cardTitle, { color: c.textPrimary }]}>
        {todayPlan.title || 'Entrenamiento del día'}
      </Text>

      <View style={styles.metricsRow}>
        <View style={[styles.metricChip, { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle }]}>
          <Text style={[styles.metricLabel, { color: c.textTertiary }]}>Objetivo</Text>
          <Text style={[styles.metricValue, tokens.typography.tabularNums, { color: c.textPrimary }]}>
            {totalExercisesCount * 3} series
          </Text>
        </View>
        <View style={[styles.metricChip, { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle }]}>
          <Text style={[styles.metricLabel, { color: c.textTertiary }]}>Duración</Text>
          <Text style={[styles.metricValue, tokens.typography.tabularNums, { color: c.textPrimary }]}>
            {totalExercisesCount * 15}–{totalExercisesCount * 15 + 15} min
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: c.borderSubtle }]} />

      <View style={styles.listHeaderRow}>
        <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
          {totalExercisesCount} ejercicios
        </Text>
        <TouchableOpacity onPress={() => onToggleLogging(!isLogging)} activeOpacity={0.7}>
          <Text style={[styles.toggleText, { color: c.info }]}>
            {isLogging ? 'Ocultar lista' : 'Ver ejercicios'}
          </Text>
        </TouchableOpacity>
      </View>

      {!isLogging ? (
        <View style={styles.pillsWrap}>
          {todayPlan.exercises.map((ex, i) => (
            <TouchableOpacity
              key={`${ex.id}-${i}`}
              activeOpacity={0.75}
              style={[
                styles.previewPill,
                { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle },
              ]}
              onPress={() => {
                onToggleLogging(true);
                onOpenExerciseModal(ex);
              }}
            >
              <Text style={[styles.previewPillText, { color: c.textPrimary }]}>{ex.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.exList}>
          {todayPlan.exercises.map((ex, idx) => {
            const st = getExerciseStatus(ex.id);
            const isDone = st.status === 'complete';
            return (
              <TouchableOpacity
                key={`${ex.id}-${idx}`}
                activeOpacity={0.75}
                style={[
                  styles.exRow,
                  {
                    backgroundColor: isDone ? c.accentSoft : c.surfaceElevated,
                    borderColor: isDone ? c.accentBorder : c.borderSubtle,
                  },
                ]}
                onPress={() => onOpenExerciseModal(ex)}
              >
                {imageMap[ex.id as keyof typeof imageMap] ? (
                  <Image
                    source={imageMap[ex.id as keyof typeof imageMap]}
                    style={[styles.exImg, { backgroundColor: c.surface }]}
                  />
                ) : (
                  <View style={[styles.exImg, styles.exImgFallback, { backgroundColor: c.surface }]}>
                    <Ionicons name="barbell-outline" size={18} color={c.textSecondary} />
                  </View>
                )}

                <View style={styles.exInfo}>
                  <Text style={[styles.exName, { color: c.textPrimary }]} numberOfLines={1}>
                    {ex.name}
                  </Text>
                  <Text
                    style={[
                      styles.exStatus,
                      {
                        color:
                          st.status === 'complete'
                            ? c.accent
                            : st.status === 'skipped'
                            ? c.danger
                            : st.status === 'incomplete'
                            ? c.info
                            : c.textTertiary,
                      },
                    ]}
                  >
                    {st.text}
                  </Text>
                </View>

                <Ionicons
                  name={isDone ? 'checkmark-circle' : 'chevron-forward'}
                  size={18}
                  color={isDone ? c.accent : c.textTertiary}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {!isLogging ? (
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: c.accent }]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggleLogging(true);
          }}
        >
          <Ionicons name="play" size={15} color={c.accentText} />
          <Text style={[styles.primaryBtnText, { color: c.accentText }]}>
            Iniciar entrenamiento
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[styles.finishBtn, { backgroundColor: c.dangerSoft, borderColor: c.danger }]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onFinishWorkout();
          }}
        >
          <Text style={[styles.finishBtnText, { color: c.danger }]}>
            Finalizar entrenamiento
          </Text>
        </TouchableOpacity>
      )}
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
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  muscleTag: { fontSize: 12, fontWeight: '500' },
  cardTitle: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  bodyText: { fontSize: 13, lineHeight: 19 },
  innerBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  innerTitle: { fontSize: 14, fontWeight: '600' },
  summaryTitle: { fontSize: 16, fontWeight: '700' },
  deltaLine: { fontSize: 12, fontWeight: '600' },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metricChip: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  metricLabel: { fontSize: 11, fontWeight: '500' },
  metricValue: { fontSize: 14, fontWeight: '700' },
  divider: { height: 1 },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleText: { fontSize: 12, fontWeight: '600' },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  previewPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  previewPillText: { fontSize: 12, fontWeight: '500' },
  exList: { gap: 8 },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  exImg: { width: 40, height: 40, borderRadius: 8 },
  exImgFallback: { justifyContent: 'center', alignItems: 'center' },
  exInfo: { flex: 1, gap: 2 },
  exName: { fontSize: 14, fontWeight: '600' },
  exStatus: { fontSize: 12, fontWeight: '500' },
  primaryBtn: {
    height: 44,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600' },
  finishBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtnText: { fontSize: 14, fontWeight: '600' },
});
