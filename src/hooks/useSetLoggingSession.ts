import { useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { flushPendingSync } from '../services/firestoreSync';
import { useGoFitStore } from '../store/useGoFitStore';
import { Exercise, WorkoutDayLog, WorkoutExerciseLog } from '../types';

interface UseSetLoggingSessionParams {
  lastWeekLog: WorkoutDayLog | null;
}

const normalizeWeight = (val?: string): string => {
  if (!val) return '';
  const trimmed = val.trim();
  if (trimmed === '' || trimmed === '0') return '';
  return trimmed;
};

export function useSetLoggingSession({ lastWeekLog }: UseSetLoggingSessionParams) {
  const workoutLog = useGoFitStore((s) => s.todayWorkoutLog);
  const setTodayExerciseLogLocal = useGoFitStore((s) => s.setTodayExerciseLogLocal);
  const setSetLoggerActive = useGoFitStore((s) => s.setSetLoggerActive);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [savingExercise, setSavingExercise] = useState(false);

  const storedExData: WorkoutExerciseLog | undefined = activeExercise
    ? workoutLog.exercises?.[activeExercise.id]
    : undefined;

  const lastWeekEx: WorkoutExerciseLog | undefined = activeExercise
    ? lastWeekLog?.exercises?.[activeExercise.id]
    : undefined;

  const isFresh = !storedExData || Boolean(storedExData.skipped);

  const { setsCount, reps, weights, rpes, completedSets } = useMemo(() => {
    if (!activeExercise) {
      return {
        setsCount: 3,
        reps: [] as string[],
        weights: [] as string[],
        rpes: [] as string[],
        completedSets: [] as boolean[],
      };
    }

    if (isFresh) {
      const firstWeight = normalizeWeight(lastWeekEx?.weights?.[0]);
      return {
        setsCount: 3,
        reps: ['', '', ''],
        weights: [firstWeight, firstWeight, firstWeight],
        rpes: ['8', '8.5', '8.5'],
        completedSets: [false, false, false],
      };
    }

    const count = storedExData.sets || storedExData.reps?.length || 3;
    const savedReps = storedExData.reps || Array(count).fill('');
    const savedWeights = (storedExData.weights || Array(count).fill('')).map(normalizeWeight);
    const savedRpes = storedExData.rpes || Array(count).fill('8.5');
    const savedCompleted =
      storedExData.completed && storedExData.completed.length === count
        ? storedExData.completed
        : savedReps.map((r) => Boolean(r && r.trim() !== '' && r.trim() !== '0'));

    return {
      setsCount: count,
      reps: savedReps,
      weights: savedWeights,
      rpes: savedRpes,
      completedSets: savedCompleted,
    };
  }, [activeExercise, isFresh, storedExData, lastWeekEx]);

  const persistExerciseUpdate = (next: {
    sets: number;
    reps: string[];
    weights: string[];
    rpes: string[];
    completed: boolean[];
  }) => {
    if (!activeExercise) return;
    setTodayExerciseLogLocal(activeExercise.id, {
      skipped: false,
      sets: next.sets,
      reps: next.reps,
      weights: next.weights,
      rpes: next.rpes,
      completed: next.completed,
    });
  };

  const openExerciseModal = (exercise: Exercise) => {
    Haptics.selectionAsync();
    setSetLoggerActive(true);
    setActiveExercise(exercise);
  };

  const handleSetsCountChange = (count: number) => {
    if (!activeExercise || count < 1) return;
    const newReps = [...reps];
    const newWeights = [...weights];
    const newRpes = [...rpes];
    const newCompleted = [...completedSets];

    if (count > newReps.length) {
      const lastUsedWeight = normalizeWeight(newWeights[newWeights.length - 1]);
      while (newReps.length < count) {
        newReps.push('');
        newWeights.push(lastUsedWeight);
        newRpes.push('8.5');
        newCompleted.push(false);
      }
    } else {
      newReps.length = count;
      newWeights.length = count;
      newRpes.length = count;
      newCompleted.length = count;
    }

    persistExerciseUpdate({
      sets: count,
      reps: newReps,
      weights: newWeights,
      rpes: newRpes,
      completed: newCompleted,
    });
  };

  const updateRep = (idx: number, val: string) => {
    const newReps = [...reps];
    newReps[idx] = val;
    persistExerciseUpdate({
      sets: setsCount,
      reps: newReps,
      weights: [...weights],
      rpes: [...rpes],
      completed: [...completedSets],
    });
  };

  const updateWeight = (idx: number, kgVal: string) => {
    const newWeights = [...weights];
    newWeights[idx] = kgVal;

    // Carry weight forward to subsequent uncompleted sets that don't have reps yet
    for (let nextIdx = idx + 1; nextIdx < newWeights.length; nextIdx++) {
      if (!completedSets[nextIdx] && (!reps[nextIdx] || reps[nextIdx].trim() === '')) {
        newWeights[nextIdx] = kgVal;
      }
    }

    persistExerciseUpdate({
      sets: setsCount,
      reps: [...reps],
      weights: newWeights,
      rpes: [...rpes],
      completed: [...completedSets],
    });
  };

  const applyPreviousToSet = (idx: number, prevWeightKg: string, prevRepsVal: string) => {
    const newWeights = [...weights];
    const newReps = [...reps];
    if (prevWeightKg) newWeights[idx] = prevWeightKg;
    if (prevRepsVal) newReps[idx] = prevRepsVal;

    persistExerciseUpdate({
      sets: setsCount,
      reps: newReps,
      weights: newWeights,
      rpes: [...rpes],
      completed: [...completedSets],
    });
  };

  const toggleSetCompleted = (idx: number): boolean => {
    if (!activeExercise) return false;
    const newReps = [...reps];
    const newWeights = [...weights];
    const newCompleted = [...completedSets];
    const willComplete = !newCompleted[idx];

    if (willComplete) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const fallbackRep = lastWeekEx?.reps?.[idx] || lastWeekEx?.reps?.[0] || '10';
      if (!newReps[idx] || newReps[idx].trim() === '' || newReps[idx] === '0') {
        newReps[idx] = fallbackRep;
      }

      if (!newWeights[idx] || newWeights[idx].trim() === '') {
        const inherited =
          (idx > 0 ? normalizeWeight(newWeights[idx - 1]) : '') ||
          normalizeWeight(lastWeekEx?.weights?.[idx]) ||
          normalizeWeight(lastWeekEx?.weights?.[0]);
        newWeights[idx] = inherited;
      }

      // Carry weight to the next uncompleted set if it's still empty
      const nextIdx = idx + 1;
      if (
        nextIdx < setsCount &&
        !newCompleted[nextIdx] &&
        (!newWeights[nextIdx] || newWeights[nextIdx].trim() === '')
      ) {
        newWeights[nextIdx] = newWeights[idx];
      }

      newCompleted[idx] = true;
    } else {
      Haptics.selectionAsync();
      newCompleted[idx] = false;
    }

    // Immediate local-first persist to Zustand + AsyncStorage + queued Firestore sync
    persistExerciseUpdate({
      sets: setsCount,
      reps: newReps,
      weights: newWeights,
      rpes: [...rpes],
      completed: newCompleted,
    });

    return willComplete;
  };

  const saveExerciseLog = async (skipped = false) => {
    if (!activeExercise) return;
    setSavingExercise(true);
    try {
      if (skipped) {
        setTodayExerciseLogLocal(activeExercise.id, { skipped: true });
      }
      setSetLoggerActive(false);
      setActiveExercise(null);
      await flushPendingSync('todayWorkout');
    } finally {
      setSavingExercise(false);
    }
  };

  return {
    activeExercise,
    setsCount,
    reps,
    weights,
    completedSets,
    savingExercise,
    openExerciseModal,
    handleSetsCountChange,
    updateRep,
    updateWeight,
    applyPreviousToSet,
    toggleSetCompleted,
    saveExerciseLog,
  };
}
