import { useState, useEffect, useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { Exercise, WeightUnit } from '../types';
import { formatKgToUnit, convertUnitToKgString } from '../utils/weightConversion';

interface UseSetLoggerModalParams {
  visible: boolean;
  activeExercise: Exercise | null;
  tempReps: string[];
  tempWeights: string[];
  activeSetIndex: number;
  onUpdateRep: (index: number, val: string) => void;
  onUpdateWeight: (index: number, val: string) => void;
  onCommitActiveSet: (targetIndex?: number) => void;
}

export function useSetLoggerModal({
  visible,
  activeExercise,
  tempReps,
  tempWeights,
  activeSetIndex,
  onUpdateRep,
  onUpdateWeight,
  onCommitActiveSet,
}: UseSetLoggerModalParams) {
  const [restSeconds, setRestSeconds] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showRpePicker, setShowRpePicker] = useState(false);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');

  // Minimal draft only for the currently typed TextInput (preserves trailing decimal like "60.")
  const [weightDraft, setWeightDraft] = useState<{ idx: number; text: string } | null>(null);

  const formatDisplayWeight = useCallback(
    (kgStr?: string) => formatKgToUnit(kgStr, weightUnit),
    [weightUnit]
  );

  const getDisplayWeightForSet = useCallback(
    (setIdx: number) => {
      if (weightDraft && weightDraft.idx === setIdx) {
        return weightDraft.text;
      }
      return formatDisplayWeight(tempWeights[setIdx]);
    },
    [weightDraft, tempWeights, formatDisplayWeight]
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
      setShowRpePicker(false);
      setTimerRunning(false);
      setWeightDraft(null);
    }
  }, [visible, activeExercise]);

  const toggleWeightUnit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWeightDraft(null);
    setWeightUnit((prev) => (prev === 'kg' ? 'lbs' : 'kg'));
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

  const handleWeightTextChangeForSet = (setIdx: number, text: string) => {
    const cleaned = text.replace(',', '.').replace(/[^0-9.]/g, '');
    setWeightDraft({ idx: setIdx, text: cleaned });
    onUpdateWeight(setIdx, convertUnitToKgString(cleaned, weightUnit));
  };

  const stepWeightForSet = (setIdx: number, deltaInActiveUnit: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const currentDisplay = parseFloat(getDisplayWeightForSet(setIdx) || '0') || 0;
    const nextDisplay = Math.max(0, parseFloat((currentDisplay + deltaInActiveUnit).toFixed(2)));
    const nextDisplayStr = nextDisplay.toString();
    setWeightDraft(null);
    onUpdateWeight(setIdx, convertUnitToKgString(nextDisplayStr, weightUnit));
  };

  const stepRepsForSet = (setIdx: number, delta: number, fallbackRep = 10) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = parseInt(tempReps[setIdx], 10) || fallbackRep;
    const next = Math.max(1, current + delta);
    onUpdateRep(setIdx, next.toString());
  };

  const handleToggleOrCommitSet = (setIdx: number) => {
    setWeightDraft(null);
    const isAlreadyCompleted = Boolean(
      tempReps[setIdx] && tempReps[setIdx].trim() !== '' && tempReps[setIdx] !== '0'
    );

    const isUncheckingOtherRow = isAlreadyCompleted && setIdx !== activeSetIndex;
    if (!isUncheckingOtherRow) {
      setRestSeconds(120);
      setTimerRunning(true);
    }

    // Always commit/persist to store (fixes silent persistence bug when reps were typed manually)
    onCommitActiveSet(setIdx);
  };

  const completedSetsCount = tempReps.filter(
    (r) => r && r.trim() !== '' && r.trim() !== '0'
  ).length;
  const allSetsCompleted = tempReps.length > 0 && completedSetsCount === tempReps.length;
  const mainStepDelta = weightUnit === 'kg' ? 2.5 : 5;

  return {
    restSeconds,
    timerRunning,
    showRpePicker,
    setShowRpePicker,
    weightUnit,
    completedSetsCount,
    allSetsCompleted,
    mainStepDelta,
    formatDisplayWeight,
    getDisplayWeightForSet,
    clearWeightDraft: () => setWeightDraft(null),
    toggleWeightUnit,
    adjustTimer,
    resetTimer,
    toggleTimer,
    handleWeightTextChangeForSet,
    stepWeightForSet,
    stepRepsForSet,
    handleToggleOrCommitSet,
  };
}
