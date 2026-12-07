import { useState } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

import {
  DAYS_FROM_MONDAY,
  defaultDayPlan,
} from '../constants/appConstants';
import { flushPendingSync } from '../services/firestoreSync';
import { useGoFitStore } from '../store/useGoFitStore';
import { Exercise, DayPlan, Routine } from '../types';

export function useRoutinePlanner() {
  const userData = useGoFitStore((s) => s.userProfile);
  const routine = useGoFitStore((s) => s.routine);
  const hasHydrated = useGoFitStore((s) => s.hasHydrated);
  const isSyncInitialized = useGoFitStore((s) => s.isSyncInitialized);
  const setRoutineLocal = useGoFitStore((s) => s.setRoutineLocal);
  const updateRoutineDayLocal = useGoFitStore((s) => s.updateRoutineDayLocal);

  const [activeDay, setActiveDay] = useState<string>('Lunes');
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [isCatalogVisible, setCatalogVisible] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [isSuggestionVisible, setSuggestionVisible] = useState(false);

  const loading = !hasHydrated && !isSyncInitialized && !userData;

  const handleSaveRoutine = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);
    try {
      await flushPendingSync('routine');
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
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

    try {
      await flushPendingSync('routine');
    } catch {
      Alert.alert('Error', 'Se copió en pantalla pero hubo un problema al sincronizar.');
    }
  };

  const updateActiveDay = (updates: Partial<DayPlan>) => {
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

    setRoutineLocal({
      ...routine,
      [activeDay]: updatedDayPlan,
    });

    await flushPendingSync('routine');
  };

  const handleRemoveExercise = (exerciseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const current = routine[activeDay]?.exercises || [];
    updateActiveDay({ exercises: current.filter((e) => e.id !== exerciseId) });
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
    handleCopyFromDay,
    updateActiveDay,
    toggleMuscle,
    handleAddExercise,
    handleAddCustomExerciseToDay,
    handleRemoveExercise,
  };
}
