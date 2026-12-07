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

interface NormalizedExerciseSets {
  sets: number;
  reps: string[];
  weights: string[];
  rpes: string[];
  completed: boolean[];
}

const resolveExerciseSets = (
  stored: WorkoutExerciseLog | undefined,
  lastWeekEx: WorkoutExerciseLog | undefined
): NormalizedExerciseSets => {
  const isFresh = !stored || Boolean(stored.skipped);
  if (isFresh) {
    const firstWeight = normalizeWeight(lastWeekEx?.weights?.[0]);
    return {
      sets: 3,
      reps: ['', '', ''],
      weights: [firstWeight, firstWeight, firstWeight],
      rpes: ['8', '8.5', '8.5'],
      completed: [false, false, false],
    };
  }

  const count = stored.sets || stored.reps?.length || 3;
  const savedReps = [...(stored.reps || Array(count).fill(''))];
  const savedWeights = (stored.weights || Array(count).fill('')).map(normalizeWeight);
  const savedRpes = [...(stored.rpes || Array(count).fill('8.5'))];

  while (savedReps.length < count) savedReps.push('');
  while (savedWeights.length < count) savedWeights.push('');
  while (savedRpes.length < count) savedRpes.push('8.5');

  const savedCompleted =
    stored.completed && stored.completed.length === count
      ? [...stored.completed]
      : savedReps.map((r) => Boolean(r && r.trim() !== '' && r.trim() !== '0'));

  return {
    sets: count,
    reps: savedReps,
    weights: savedWeights,
    rpes: savedRpes,
    completed: savedCompleted,
  };
};

export function useSetLoggingSession({ lastWeekLog }: UseSetLoggingSessionParams) {
  const workoutLog = useGoFitStore((s) => s.todayWorkoutLog);
  const setTodayExerciseLogLocal = useGoFitStore((s) => s.setTodayExerciseLogLocal);
  const mutateTodayExerciseLogLocal = useGoFitStore((s) => s.mutateTodayExerciseLogLocal);
  const setSetLoggerActive = useGoFitStore((s) => s.setSetLoggerActive);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [savingExercise, setSavingExercise] = useState(false);

  const storedExData: WorkoutExerciseLog | undefined = activeExercise
    ? workoutLog.exercises?.[activeExercise.id]
    : undefined;

  const lastWeekEx: WorkoutExerciseLog | undefined = activeExercise
    ? lastWeekLog?.exercises?.[activeExercise.id]
    : undefined;

  const { setsCount, reps, weights, completedSets } = useMemo(() => {
    if (!activeExercise) {
      return {
        setsCount: 3,
        reps: [] as string[],
        weights: [] as string[],
        completedSets: [] as boolean[],
      };
    }
    const resolved = resolveExerciseSets(storedExData, lastWeekEx);
    return {
      setsCount: resolved.sets,
      reps: resolved.reps,
      weights: resolved.weights,
      completedSets: resolved.completed,
    };
  }, [activeExercise, storedExData, lastWeekEx]);

  const openExerciseModal = (exercise: Exercise) => {
    Haptics.selectionAsync();
    setSetLoggerActive(true);
    setActiveExercise(exercise);
  };

  const handleSetsCountChange = (count: number) => {
    if (!activeExercise || count < 1) return;
    const exId = activeExercise.id;
    mutateTodayExerciseLogLocal(exId, (current) => {
      const base = resolveExerciseSets(current, lastWeekEx);
      if (count > base.reps.length) {
        const lastUsedWeight = normalizeWeight(base.weights[base.weights.length - 1]);
        while (base.reps.length < count) {
          base.reps.push('');
          base.weights.push(lastUsedWeight);
          base.rpes.push('8.5');
          base.completed.push(false);
        }
      } else {
        base.reps.length = count;
        base.weights.length = count;
        base.rpes.length = count;
        base.completed.length = count;
      }
      return {
        skipped: false,
        sets: count,
        reps: base.reps,
        weights: base.weights,
        rpes: base.rpes,
        completed: base.completed,
      };
    });
  };

  const updateRep = (idx: number, val: string) => {
    if (!activeExercise) return;
    const exId = activeExercise.id;
    mutateTodayExerciseLogLocal(exId, (current) => {
      const base = resolveExerciseSets(current, lastWeekEx);
      base.reps[idx] = val;
      return {
        skipped: false,
        sets: base.sets,
        reps: base.reps,
        weights: base.weights,
        rpes: base.rpes,
        completed: base.completed,
      };
    });
  };

  const updateWeight = (idx: number, kgVal: string) => {
    if (!activeExercise) return;
    const exId = activeExercise.id;
    mutateTodayExerciseLogLocal(exId, (current) => {
      const base = resolveExerciseSets(current, lastWeekEx);
      base.weights[idx] = kgVal;

      for (let nextIdx = idx + 1; nextIdx < base.weights.length; nextIdx++) {
        if (!base.completed[nextIdx] && (!base.reps[nextIdx] || base.reps[nextIdx].trim() === '')) {
          base.weights[nextIdx] = kgVal;
        }
      }

      return {
        skipped: false,
        sets: base.sets,
        reps: base.reps,
        weights: base.weights,
        rpes: base.rpes,
        completed: base.completed,
      };
    });
  };

  const applyPreviousToSet = (idx: number, prevWeightKg: string, prevRepsVal: string) => {
    if (!activeExercise) return;
    const exId = activeExercise.id;
    mutateTodayExerciseLogLocal(exId, (current) => {
      const base = resolveExerciseSets(current, lastWeekEx);
      if (prevWeightKg) base.weights[idx] = prevWeightKg;
      if (prevRepsVal) base.reps[idx] = prevRepsVal;
      return {
        skipped: false,
        sets: base.sets,
        reps: base.reps,
        weights: base.weights,
        rpes: base.rpes,
        completed: base.completed,
      };
    });
  };

  const toggleSetCompleted = (idx: number): boolean => {
    if (!activeExercise) return false;
    const exId = activeExercise.id;
    let didComplete = false;

    mutateTodayExerciseLogLocal(exId, (current) => {
      const base = resolveExerciseSets(current, lastWeekEx);
      const willComplete = !base.completed[idx];
      didComplete = willComplete;

      if (willComplete) {
        const fallbackRep = lastWeekEx?.reps?.[idx] || lastWeekEx?.reps?.[0] || '10';
        if (!base.reps[idx] || base.reps[idx].trim() === '' || base.reps[idx] === '0') {
          base.reps[idx] = fallbackRep;
        }

        if (!base.weights[idx] || base.weights[idx].trim() === '') {
          const inherited =
            (idx > 0 ? normalizeWeight(base.weights[idx - 1]) : '') ||
            normalizeWeight(lastWeekEx?.weights?.[idx]) ||
            normalizeWeight(lastWeekEx?.weights?.[0]);
          base.weights[idx] = inherited;
        }

        const nextIdx = idx + 1;
        if (
          nextIdx < base.sets &&
          !base.completed[nextIdx] &&
          (!base.weights[nextIdx] || base.weights[nextIdx].trim() === '')
        ) {
          base.weights[nextIdx] = base.weights[idx];
        }

        base.completed[idx] = true;
      } else {
        base.completed[idx] = false;
      }

      return {
        skipped: false,
        sets: base.sets,
        reps: base.reps,
        weights: base.weights,
        rpes: base.rpes,
        completed: base.completed,
      };
    });

    if (didComplete) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.selectionAsync();
    }

    return didComplete;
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
