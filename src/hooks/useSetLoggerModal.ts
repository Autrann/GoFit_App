import { useState, useEffect, useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { useGoFitStore } from '../store/useGoFitStore';
import { Exercise } from '../types';
import { formatKgToUnit, convertUnitToKgString } from '../utils/weightConversion';

interface UseSetLoggerModalParams {
  visible: boolean;
  activeExercise: Exercise | null;
  weights: string[];
  completedSets: boolean[];
  onUpdateWeight: (index: number, kgVal: string) => void;
  onToggleSetCompleted: (index: number) => boolean;
}

export function useSetLoggerModal({
  visible,
  activeExercise,
  weights,
  completedSets,
  onUpdateWeight,
  onToggleSetCompleted,
}: UseSetLoggerModalParams) {
  const [restSeconds, setRestSeconds] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const weightUnit = useGoFitStore((s) => s.weightUnit);
  const toggleStoreWeightUnit = useGoFitStore((s) => s.toggleWeightUnit);

  // Raw string drafts keyed by set index so typing never loses decimals, cursor, or digits
  const [weightDrafts, setWeightDrafts] = useState<Record<number, string>>({});

  const formatDisplayWeight = useCallback(
    (kgStr?: string) => {
      if (!kgStr || kgStr.trim() === '' || kgStr.trim() === '0') return '';
      return formatKgToUnit(kgStr, weightUnit);
    },
    [weightUnit]
  );

  const getWeightInputValue = useCallback(
    (setIdx: number): string => {
      if (Object.prototype.hasOwnProperty.call(weightDrafts, setIdx)) {
        return weightDrafts[setIdx];
      }
      return formatDisplayWeight(weights[setIdx]);
    },
    [weightDrafts, weights, formatDisplayWeight]
  );

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (visible && timerRunning && restSeconds > 0) {
      interval = setInterval(() => setRestSeconds((prev) => prev - 1), 1000);
    } else if (restSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [visible, timerRunning, restSeconds]);

  useEffect(() => {
    if (!visible) {
      setTimerRunning(false);
      setWeightDrafts({});
    }
  }, [visible, activeExercise]);

  const toggleWeightUnit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWeightDrafts({});
    toggleStoreWeightUnit();
  };

  const adjustTimer = (delta: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRestSeconds((prev) => Math.max(0, prev + delta));
  };

  const resetTimer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRestSeconds(120);
    setTimerRunning(false);
  };

  const toggleTimer = () => {
    Haptics.selectionAsync();
    if (!timerRunning && restSeconds === 0) {
      setRestSeconds(120);
    }
    setTimerRunning((prev) => !prev);
  };

  const handleWeightChange = (setIdx: number, rawText: string) => {
    // Allow digits and at most one decimal separator
    const sanitized = rawText.replace(',', '.').replace(/[^0-9.]/g, '');
    const parts = sanitized.split('.');
    const cleaned = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : sanitized;

    setWeightDrafts((prev) => ({ ...prev, [setIdx]: cleaned }));

    if (cleaned === '' || cleaned === '.') {
      onUpdateWeight(setIdx, '');
    } else {
      const parsed = parseFloat(cleaned);
      if (!isNaN(parsed)) {
        onUpdateWeight(setIdx, convertUnitToKgString(cleaned, weightUnit));
      }
    }
  };

  const handleWeightBlur = (setIdx: number) => {
    setWeightDrafts((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, setIdx)) return prev;
      const next = { ...prev };
      delete next[setIdx];
      return next;
    });
  };

  const clearAllWeightDrafts = () => {
    setWeightDrafts({});
  };

  const handleToggleCheck = (setIdx: number) => {
    handleWeightBlur(setIdx);
    const becameCompleted = onToggleSetCompleted(setIdx);
    if (becameCompleted) {
      setRestSeconds(120);
      setTimerRunning(true);
    }
  };

  const completedSetsCount = completedSets.filter(Boolean).length;
  const allSetsCompleted = completedSets.length > 0 && completedSetsCount === completedSets.length;

  return {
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
  };
}
