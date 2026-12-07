import { useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { flushPendingSync } from '../services/firestoreSync';
import { useGoFitStore } from '../store/useGoFitStore';
import { Exercise, WorkoutDayLog, WorkoutExerciseLog } from '../types';

interface UseSetLoggingSessionParams {
  lastWeekLog: WorkoutDayLog | null;
}

export function useSetLoggingSession({ lastWeekLog }: UseSetLoggingSessionParams) {
  const workoutLog = useGoFitStore((s) => s.todayWorkoutLog);
  const setTodayExerciseLogLocal = useGoFitStore((s) => s.setTodayExerciseLogLocal);
  const setSetLoggerActive = useGoFitStore((s) => s.setSetLoggerActive);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [savingExercise, setSavingExercise] = useState(false);

  const storedExData: WorkoutExerciseLog | undefined = activeExercise
    ? workoutLog.exercises?.[activeExercise.id]
    : undefined;

  const lastWeekEx: WorkoutExerciseLog | undefined = activeExercise
    ? lastWeekLog?.exercises?.[activeExercise.id]
    : undefined;

  const isFresh = !storedExData || Boolean(storedExData.skipped);

  const { tempSetsCount, tempReps, tempWeights, tempRpes } = useMemo(() => {
    if (!activeExercise) {
      return {
        tempSetsCount: '3',
        tempReps: [] as string[],
        tempWeights: [] as string[],
        tempRpes: [] as string[],
      };
    }

    if (isFresh) {
      const firstWeight = lastWeekEx?.weights?.[0] || '';
      return {
        tempSetsCount: '3',
        tempReps: ['', '', ''],
        tempWeights: [firstWeight, firstWeight, firstWeight],
        tempRpes: ['8', '8.5', '8.5'],
      };
    }

    const count = storedExData.sets || storedExData.reps?.length || 3;
    return {
      tempSetsCount: count.toString(),
      tempReps: storedExData.reps || Array(count).fill(''),
      tempWeights: storedExData.weights || Array(count).fill(''),
      tempRpes: storedExData.rpes || Array(count).fill('8.5'),
    };
  }, [activeExercise, isFresh, storedExData, lastWeekEx]);

  const persistExerciseUpdate = (next: {
    sets: number;
    reps: string[];
    weights: string[];
    rpes: string[];
  }) => {
    if (!activeExercise) return;
    setTodayExerciseLogLocal(activeExercise.id, {
      skipped: false,
      sets: next.sets,
      reps: next.reps,
      weights: next.weights,
      rpes: next.rpes,
    });
  };

  const openExerciseModal = (exercise: Exercise) => {
    Haptics.selectionAsync();
    setSetLoggerActive(true);
    setActiveExercise(exercise);

    const existingData = workoutLog.exercises?.[exercise.id];
    if (existingData && !existingData.skipped) {
      const savedReps = existingData.reps || [];
      const savedWeights = existingData.weights || [];
      const firstIncomplete = savedReps.findIndex((r) => !r || r.trim() === '' || r === '0');
      const targetIdx = firstIncomplete !== -1 ? firstIncomplete : 0;

      if (targetIdx > 0 && (!savedWeights[targetIdx] || savedWeights[targetIdx] === '')) {
        const inheritedWeights = [...savedWeights];
        inheritedWeights[targetIdx] = savedWeights[targetIdx - 1] || '';
        setTodayExerciseLogLocal(exercise.id, {
          ...existingData,
          skipped: false,
          weights: inheritedWeights,
        });
      }

      setActiveSetIndex(targetIdx);
    } else {
      setActiveSetIndex(0);
    }
  };

  const handleSetsCountChange = (count: number) => {
    if (!activeExercise) return;
    const newReps = [...tempReps];
    const newWeights = [...tempWeights];
    const newRpes = [...tempRpes];

    if (count > newReps.length) {
      const lastUsedWeight = newWeights[newWeights.length - 1] || '';
      while (newReps.length < count) {
        newReps.push('');
        newWeights.push(lastUsedWeight);
        newRpes.push('8.5');
      }
    } else {
      newReps.length = count;
      newWeights.length = count;
      newRpes.length = count;
    }

    persistExerciseUpdate({
      sets: count,
      reps: newReps,
      weights: newWeights,
      rpes: newRpes,
    });

    if (activeSetIndex >= count) setActiveSetIndex(Math.max(0, count - 1));
  };

  const updateRep = (idx: number, val: string) => {
    const newReps = [...tempReps];
    newReps[idx] = val;
    persistExerciseUpdate({
      sets: parseInt(tempSetsCount, 10) || newReps.length,
      reps: newReps,
      weights: [...tempWeights],
      rpes: [...tempRpes],
    });
  };

  const updateRpe = (idx: number, val: string) => {
    const newRpes = [...tempRpes];
    newRpes[idx] = val;
    persistExerciseUpdate({
      sets: parseInt(tempSetsCount, 10) || tempReps.length,
      reps: [...tempReps],
      weights: [...tempWeights],
      rpes: newRpes,
    });
  };

  const handleUpdateWeightWithCarryOver = (idx: number, val: string) => {
    const newWeights = [...tempWeights];
    newWeights[idx] = val;

    for (let nextIdx = idx + 1; nextIdx < newWeights.length; nextIdx++) {
      if (!tempReps[nextIdx] || tempReps[nextIdx].trim() === '') {
        newWeights[nextIdx] = val;
      }
    }

    persistExerciseUpdate({
      sets: parseInt(tempSetsCount, 10) || tempReps.length,
      reps: [...tempReps],
      weights: newWeights,
      rpes: [...tempRpes],
    });
  };

  const selectSetIndexWithCarryOver = (targetIdx: number) => {
    if (targetIdx > 0 && (!tempWeights[targetIdx] || tempWeights[targetIdx] === '')) {
      const nextWeights = [...tempWeights];
      nextWeights[targetIdx] = tempWeights[targetIdx - 1] || '';
      persistExerciseUpdate({
        sets: parseInt(tempSetsCount, 10) || tempReps.length,
        reps: [...tempReps],
        weights: nextWeights,
        rpes: [...tempRpes],
      });
    }
    setActiveSetIndex(targetIdx);
  };

  const commitActiveSet = (targetIndex?: number) => {
    if (!activeExercise) return;
    const idx = typeof targetIndex === 'number' ? targetIndex : activeSetIndex;
    const newReps = [...tempReps];
    const newWeights = [...tempWeights];
    const totalSets = parseInt(tempSetsCount, 10) || newReps.length;

    const isCurrentlyCompleted = Boolean(
      newReps[idx] && newReps[idx].trim() !== '' && newReps[idx] !== '0'
    );

    if (typeof targetIndex === 'number' && isCurrentlyCompleted && targetIndex !== activeSetIndex) {
      Haptics.selectionAsync();
      newReps[idx] = '';
      persistExerciseUpdate({
        sets: totalSets,
        reps: newReps,
        weights: newWeights,
        rpes: [...tempRpes],
      });
      setActiveSetIndex(idx);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const fallbackRep = lastWeekEx?.reps?.[idx] || lastWeekEx?.reps?.[0] || '10';

    if (!newReps[idx] || newReps[idx].trim() === '' || newReps[idx] === '0') {
      newReps[idx] = fallbackRep;
    }

    const fallbackWeight =
      (idx > 0 ? newWeights[idx - 1] : '') ||
      lastWeekEx?.weights?.[idx] ||
      lastWeekEx?.weights?.[0] ||
      '0';
    const currentWeightUsed =
      newWeights[idx] && newWeights[idx].trim() !== '' ? newWeights[idx] : fallbackWeight;
    newWeights[idx] = currentWeightUsed;

    const nextIdx = idx + 1;
    if (nextIdx < totalSets) {
      if (!newReps[nextIdx] || newReps[nextIdx].trim() === '') {
        if (!newWeights[nextIdx] || newWeights[nextIdx].trim() === '') {
          newWeights[nextIdx] = currentWeightUsed;
        }
      }
    }

    persistExerciseUpdate({
      sets: totalSets,
      reps: newReps,
      weights: newWeights,
      rpes: [...tempRpes],
    });

    const nextIncomplete = newReps.findIndex(
      (r, i) => i > idx && (!r || r.trim() === '' || r === '0')
    );
    if (nextIncomplete !== -1) {
      setActiveSetIndex(nextIncomplete);
    } else if (nextIdx < totalSets) {
      setActiveSetIndex(nextIdx);
    }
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
    tempSetsCount,
    tempReps,
    tempWeights,
    tempRpes,
    activeSetIndex,
    setActiveSetIndex,
    savingExercise,
    openExerciseModal,
    handleSetsCountChange,
    updateRep,
    updateRpe,
    handleUpdateWeightWithCarryOver,
    selectSetIndexWithCarryOver,
    commitActiveSet,
    saveExerciseLog,
  };
}
