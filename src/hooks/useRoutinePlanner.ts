import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

import { DAYS_FROM_MONDAY, defaultDayPlan } from '../constants/appConstants';
import { flushPendingSync } from '../services/firestoreSync';
import { useGoFitStore } from '../store/useGoFitStore';
import { Exercise, DayPlan, Routine } from '../types';

export function useRoutinePlanner() {
  const userData = useGoFitStore((s) => s.userProfile);
  const routine = useGoFitStore((s) => s.routine);
  const isDirty = useGoFitStore((s) => s.isRoutineDirty);
  const hasHydrated = useGoFitStore((s) => s.hasHydrated);
  const isSyncInitialized = useGoFitStore((s) => s.isSyncInitialized);

  const setRoutineLocal = useGoFitStore((s) => s.setRoutineLocal);
  const updateRoutineDayLocal = useGoFitStore((s) => s.updateRoutineDayLocal);
  const setRoutineDirty = useGoFitStore((s) => s.setRoutineDirty);
  const revertRoutineLocal = useGoFitStore((s) => s.revertRoutineLocal);

  const [activeDay, setActiveDay] = useState<string>('Lunes');
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [isCatalogVisible, setCatalogVisible] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [isSuggestionVisible, setSuggestionVisible] = useState(false);

  // Snapshot of last saved routine so "Descartar" can cleanly revert unsaved edits
  const savedSnapshotRef = useRef<Routine>(routine);

  const loading = !hasHydrated && !isSyncInitialized && !userData;

  const markDirtyWithSnapshot = () => {
    if (!useGoFitStore.getState().isRoutineDirty) {
      savedSnapshotRef.current = JSON.parse(JSON.stringify(useGoFitStore.getState().routine)) as Routine;
      setRoutineDirty(true);
    }
  };

  const handleSaveRoutine = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);
    try {
      const currentRoutine = useGoFitStore.getState().routine;
      setRoutineLocal(currentRoutine);
      setRoutineDirty(false);
      savedSnapshotRef.current = JSON.parse(JSON.stringify(currentRoutine)) as Routine;
      await flushPendingSync('routine');
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardRoutine = () => {
    revertRoutineLocal(savedSnapshotRef.current);
    setIsEditing(false);
  };

  const handleCopyFromDay = async (sourceDay: string) => {
    const sourcePlan = routine[sourceDay];
    if (!sourcePlan) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const clonedPlan: DayPlan = {
      isRest: false,
      title: sourcePlan.title || `Copia de ${sourceDay}`,
      muscles: [...(sourcePlan.muscles || [])],
      cardio: !!sourcePlan.cardio,
      exercises: [...(sourcePlan.exercises || [])],
    };

    const updatedRoutine: Routine = {
      ...routine,
      [activeDay]: clonedPlan,
    };

    setRoutineLocal(updatedRoutine);
    setRoutineDirty(false);
    savedSnapshotRef.current = JSON.parse(JSON.stringify(updatedRoutine)) as Routine;

    try {
      await flushPendingSync('routine');
    } catch {
      Alert.alert('Error', 'Se copió en pantalla pero hubo un problema al sincronizar.');
    }
  };

  const updateActiveDay = (updates: Partial<DayPlan>) => {
    markDirtyWithSnapshot();
    updateRoutineDayLocal(activeDay, updates);
  };

  const toggleMuscle = (muscle: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = routine[activeDay]?.muscles || [];
    const next = current.includes(muscle)
      ? current.filter((m) => m !== muscle)
      : [...current, muscle];
    updateActiveDay({ muscles: next });
  };

  const handleAddExercise = () => {
    if (!previewExercise) return;
    const current = routine[activeDay]?.exercises || [];
    if (!current.find((e) => e.id === previewExercise.id)) {
      updateActiveDay({ exercises: [...current, previewExercise] });
    }
    setPreviewExercise(null);
    setCatalogVisible(false);
  };

  const handleAddCustomExerciseToDay = async (newExercise: Exercise) => {
    const currentExercises = routine[activeDay]?.exercises || [];
    const currentMuscles = routine[activeDay]?.muscles || [];

    const updatedMuscles = currentMuscles.includes(newExercise.muscle)
      ? currentMuscles
      : [...currentMuscles, newExercise.muscle];

    const updatedDayPlan: DayPlan = {
      ...(routine[activeDay] || defaultDayPlan),
      isRest: false,
      muscles: updatedMuscles,
      exercises: [...currentExercises, newExercise],
    };

    const updatedRoutine: Routine = {
      ...routine,
      [activeDay]: updatedDayPlan,
    };

    setRoutineLocal(updatedRoutine);
    setRoutineDirty(false);
    savedSnapshotRef.current = JSON.parse(JSON.stringify(updatedRoutine)) as Routine;

    await flushPendingSync('routine');
  };

  const handleRemoveExercise = (exerciseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const current = routine[activeDay]?.exercises || [];
    updateActiveDay({ exercises: current.filter((e) => e.id !== exerciseId) });
  };

  const handleMoveExercise = (index: number, direction: -1 | 1) => {
    const current = [...(routine[activeDay]?.exercises || [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= current.length) return;
    Haptics.selectionAsync();
    const [moved] = current.splice(index, 1);
    current.splice(targetIndex, 0, moved);
    updateActiveDay({ exercises: current });
  };

  const currentPlan = routine[activeDay] || defaultDayPlan;
  const activeDaysCount = DAYS_FROM_MONDAY.filter(
    (d) => !routine[d]?.isRest && (routine[d]?.exercises?.length || 0) > 0
  ).length;

  const daysWithInfo = DAYS_FROM_MONDAY.filter(
    (d) =>
      d !== activeDay &&
      !routine[d]?.isRest &&
      ((routine[d]?.exercises?.length || 0) > 0 ||
        (routine[d]?.muscles?.length || 0) > 0 ||
        !!routine[d]?.title)
  );

  const isCurrentDayEmpty =
    !currentPlan.isRest && (!currentPlan.exercises || currentPlan.exercises.length === 0);

  const userCustomExercises: Exercise[] = userData?.customExercises || [];

  return {
    userData,
    routine,
    isDirty,
    activeDay,
    setActiveDay,
    loading,
    saving,
    isEditing,
    setIsEditing,
    isCatalogVisible,
    setCatalogVisible,
    previewExercise,
    setPreviewExercise,
    isSuggestionVisible,
    setSuggestionVisible,
    currentPlan,
    activeDaysCount,
    daysWithInfo,
    isCurrentDayEmpty,
    userCustomExercises,
    handleSaveRoutine,
    handleDiscardRoutine,
    handleCopyFromDay,
    updateActiveDay,
    toggleMuscle,
    handleAddExercise,
    handleAddCustomExerciseToDay,
    handleRemoveExercise,
    handleMoveExercise,
  };
}
