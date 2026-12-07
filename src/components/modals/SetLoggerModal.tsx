import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { Exercise, WorkoutExerciseLog } from '../../types';
import { useSetLoggerModal } from '../../hooks/useSetLoggerModal';
import GoFitBottomSheet from '../common/GoFitBottomSheet';
import RestTimerBar from './set-logger/RestTimerBar';
import SetLoggerHeader from './set-logger/SetLoggerHeader';
import SetRow from './set-logger/SetRow';

interface SetLoggerModalProps {
  visible: boolean;
  activeExercise: Exercise | null;
  activeExIndex: number;
  totalExercisesCount: number;
  routineTitle?: string;
  prevExData?: WorkoutExerciseLog | null;
  setsCount: number;
  reps: string[];
  weights: string[];
  completedSets: boolean[];
  savingExercise: boolean;
  onUpdateRep: (index: number, val: string) => void;
  onUpdateWeight: (index: number, kgVal: string) => void;
  onApplyPreviousToSet: (index: number, prevWeightKg: string, prevRepsVal: string) => void;
  onAddExtraSet: () => void;
  onRemoveLastSet: () => void;
  onToggleSetCompleted: (index: number) => boolean;
  onSaveExercise: (skipped?: boolean) => void;
}

export default function SetLoggerModal({
  visible,
  activeExercise,
  activeExIndex,
  totalExercisesCount,
  routineTitle,
  prevExData,
  setsCount,
  reps,
  weights,
  completedSets,
  savingExercise,
  onUpdateRep,
  onUpdateWeight,
  onApplyPreviousToSet,
  onAddExtraSet,
  onRemoveLastSet,
  onToggleSetCompleted,
  onSaveExercise,
}: SetLoggerModalProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const [focusedSetIndex, setFocusedSetIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!visible) {
      setFocusedSetIndex(null);
    }
  }, [visible]);

  const {
    restSeconds,
    timerRunning,
    weightUnit,
    completedSetsCount,
    allSetsCompleted,
    formatDisplayWeight,
    getWeightInputValue,
    toggleWeightUnit,
    adjustTimer,
    resetTimer,
    toggleTimer,
    handleWeightChange,
    handleWeightBlur,
    clearAllWeightDrafts,
    handleToggleCheck,
  } = useSetLoggerModal({
    visible,
    activeExercise,
    weights,
    completedSets,
    onUpdateWeight,
    onToggleSetCompleted,
  });

  return (
    <GoFitBottomSheet
      visible={visible}
      onClose={() => onSaveExercise(false)}
      backgroundColor={c.bg}
      noPadding={true}
    >
      <SetLoggerHeader
        activeExercise={activeExercise}
        activeExIndex={activeExIndex}
        totalExercisesCount={totalExercisesCount}
        routineTitle={routineTitle}
        weightUnit={weightUnit}
        onToggleWeightUnit={toggleWeightUnit}
        onClose={() => onSaveExercise(false)}
      />

      <RestTimerBar
        restSeconds={restSeconds}
        timerRunning={timerRunning}
        onAdjust={adjustTimer}
        onReset={resetTimer}
        onToggleRunning={toggleTimer}
      />

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Minimalist 5-column header */}
        <View style={styles.tableHeadRow}>
          <Text style={[styles.thText, styles.colSet, { color: c.textTertiary }]}>SET</Text>
          <Text style={[styles.thText, styles.colPrev, { color: c.textTertiary }]}>PREV</Text>
          <Text style={[styles.thText, styles.colInput, { color: c.textTertiary }]}>
            {weightUnit.toUpperCase()}
          </Text>
          <Text style={[styles.thText, styles.colInput, { color: c.textTertiary }]}>REPS</Text>
          <Text style={[styles.thText, styles.colCheck, { color: c.textTertiary }]}>✓</Text>
        </View>

        {reps.map((rep, idx) => {
          const rawPrevW = prevExData?.weights?.[idx] || prevExData?.weights?.[0] || '';
          const prevWLabel = formatDisplayWeight(rawPrevW);
          const prevRLabel = prevExData?.reps?.[idx] || prevExData?.reps?.[0] || '';

          return (
            <SetRow
              key={`set-${idx}`}
              setIndex={idx}
              isFocused={focusedSetIndex === idx}
              isCompleted={Boolean(completedSets[idx])}
              prevWeightLabel={prevWLabel}
              prevRepsLabel={prevRLabel}
              weightUnit={weightUnit}
              weightValue={getWeightInputValue(idx)}
              repValue={rep}
              onFocusRow={() => setFocusedSetIndex(idx)}
              onWeightChange={(val) => handleWeightChange(idx, val)}
              onWeightBlur={() => handleWeightBlur(idx)}
              onRepChange={(val) => onUpdateRep(idx, val)}
              onApplyPrevious={() => {
                clearAllWeightDrafts();
                onApplyPreviousToSet(idx, rawPrevW, prevRLabel);
              }}
              onToggleComplete={() => handleToggleCheck(idx)}
            />
          );
        })}

        {/* Subtle Add / Remove Set buttons */}
        <View style={styles.setModRow}>
          <TouchableOpacity
            style={[
              styles.modBtn,
              { backgroundColor: c.surface, borderColor: c.border },
            ]}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.selectionAsync();
              onAddExtraSet();
            }}
          >
            <Ionicons name="add" size={15} color={c.textPrimary} />
            <Text style={[styles.modBtnText, { color: c.textPrimary }]}>Añadir serie</Text>
          </TouchableOpacity>

          {setsCount > 1 && (
            <TouchableOpacity
              style={[
                styles.modBtn,
                { backgroundColor: c.surface, borderColor: c.border },
              ]}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.selectionAsync();
                onRemoveLastSet();
              }}
            >
              <Ionicons name="remove" size={15} color={c.textSecondary} />
              <Text style={[styles.modBtnText, { color: c.textSecondary }]}>Quitar serie</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Clean Footer */}
      <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.border }]}>
        <TouchableOpacity
          style={[
            styles.primaryBtn,
            { backgroundColor: c.accent },
            savingExercise && { opacity: 0.7 },
          ]}
          activeOpacity={0.85}
          disabled={savingExercise}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSaveExercise(false);
          }}
        >
          {savingExercise ? (
            <ActivityIndicator color={c.accentText} size="small" />
          ) : (
            <Text style={[styles.primaryBtnText, { color: c.accentText }]}>
              {allSetsCompleted
                ? `Guardar (${completedSetsCount}/${reps.length})`
                : completedSetsCount > 0
                ? `Guardar progreso (${completedSetsCount}/${reps.length})`
                : 'Listo'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipLink}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSaveExercise(true);
          }}
        >
          <Text style={[styles.skipLinkText, { color: c.textTertiary }]}>
            Omitir este ejercicio hoy
          </Text>
        </TouchableOpacity>
      </View>
    </GoFitBottomSheet>
  );
}

const styles = StyleSheet.create({
  scrollArea: {
    paddingHorizontal: 18,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  thText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  colSet: {
    width: 34,
  },
  colPrev: {
    flex: 1.25,
  },
  colInput: {
    flex: 1,
    textAlign: 'center',
  },
  colCheck: {
    width: 42,
    textAlign: 'center',
  },
  setModRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  modBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  modBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 8,
    borderTopWidth: 1,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  skipLink: {
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  skipLinkText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
