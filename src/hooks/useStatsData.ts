import { useEffect, useMemo, useState } from 'react';
import catalog from '../assets/data/catalogo_app.json';
import { DAYS_FROM_SUNDAY, DAYS_SHORT, DAYS_LETTER } from '../constants/appConstants';
import { useGoFitStore } from '../store/useGoFitStore';
import {
  buildRealWeightChartData,
  extractExerciseHistory,
} from '../utils/analytics';
import {
  WeeklyDayStatus,
  TimeframeOption,
  OverloadViewMode,
  Exercise,
  CustomPRItem,
} from '../types';

export function useStatsData() {
  const userData = useGoFitStore((s) => s.userProfile);
  const routineData = useGoFitStore((s) => s.routine);
  const weightHistory = useGoFitStore((s) => s.weightLogs);
  const allWorkoutLogs = useGoFitStore((s) => s.workoutHistory);
  const hasHydrated = useGoFitStore((s) => s.hasHydrated);
  const isSyncInitialized = useGoFitStore((s) => s.isSyncInitialized);

  const [timeframe, setTimeframe] = useState<TimeframeOption>('3M');
  const [overloadViewMode, setOverloadViewMode] = useState<OverloadViewMode>('by_exercise');
  const [selectedMuscleFilter, setSelectedMuscleFilter] = useState<string>('Todos');

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [isExerciseModalVisible, setExerciseModalVisible] = useState(false);

  const [isPRModalVisible, setPRModalVisible] = useState(false);
  const [prInitialExercise, setPrInitialExercise] = useState<Exercise | null>(null);

  const loading = !hasHydrated && !isSyncInitialized && !userData;

  const routineExercises = useMemo(() => {
    const uniqueExercises = new Map<string, Exercise>();
    if (routineData) {
      Object.values(routineData).forEach((day) => {
        if (day.exercises && !day.isRest) {
          day.exercises.forEach((ex) => uniqueExercises.set(ex.id, ex));
        }
      });
    }
    return Array.from(uniqueExercises.values());
  }, [routineData]);

  useEffect(() => {
    if (!selectedExerciseId && routineExercises.length > 0) {
      setSelectedExerciseId(routineExercises[0].id);
    }
  }, [routineExercises, selectedExerciseId]);

  const weeklyData = useMemo<WeeklyDayStatus[]>(() => {
    const today = new Date();
    const tempWeekly: WeeklyDayStatus[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const log = allWorkoutLogs.find((l) => l.date === dateStr);

      let hasTrained = false;
      if (log?.exercises) {
        Object.values(log.exercises).forEach((ex) => {
          if (!ex.skipped && ex.reps?.some((r) => parseInt(r, 10) > 0)) {
            hasTrained = true;
          }
        });
      }

      tempWeekly.push({
        date: dateStr,
        dayName: i === 0 ? 'Hoy' : DAYS_SHORT[d.getDay()],
        fullDayName: DAYS_FROM_SUNDAY[d.getDay()],
        shortLetter: DAYS_LETTER[d.getDay()],
        trained: Boolean(log?.finished || hasTrained),
      });
    }
    return tempWeekly;
  }, [allWorkoutLogs]);

  const realWeightStats = useMemo(
    () => buildRealWeightChartData(weightHistory, userData, timeframe),
    [weightHistory, userData, timeframe]
  );

  const latestWeightVal =
    weightHistory.length > 0
      ? weightHistory[weightHistory.length - 1].weight
      : userData?.weight
      ? parseFloat(userData.weight)
      : null;

  const targetWeightVal = userData?.targetWeight ? parseFloat(userData.targetWeight) : null;

  const muscleCategories = useMemo(
    () => ['Todos', ...Array.from(new Set(routineExercises.map((e) => e.muscle).filter(Boolean)))],
    [routineExercises]
  );

  const filteredExercises = useMemo(
    () =>
      selectedMuscleFilter === 'Todos'
        ? routineExercises
        : routineExercises.filter((e) => e.muscle === selectedMuscleFilter),
    [routineExercises, selectedMuscleFilter]
  );

  const selectedExHistory = useMemo(
    () => (selectedExerciseId ? extractExerciseHistory(selectedExerciseId, allWorkoutLogs) : []),
    [selectedExerciseId, allWorkoutLogs]
  );

  const pastWorkoutDays = useMemo(
    () =>
      [...allWorkoutLogs]
        .filter((log) => {
          if (!log.exercises) return false;
          return Object.values(log.exercises).some(
            (ex) => !ex.skipped && ex.reps?.some((r) => parseInt(r, 10) > 0)
          );
        })
        .reverse()
        .slice(0, 12),
    [allWorkoutLogs]
  );

  const customPRsMap: Record<string, CustomPRItem> = userData?.customPRs || {};
  const customPRsList = useMemo(
    () => Object.values(customPRsMap).sort((a, b) => b.weight - a.weight),
    [customPRsMap]
  );

  const getExerciseNameById = (exId: string): string => {
    const fromRoutine = routineExercises.find((e) => e.id === exId);
    if (fromRoutine) return fromRoutine.name;
    const fromCatalog = (catalog as Exercise[]).find((c) => c.id === exId);
    return fromCatalog ? fromCatalog.name : exId;
  };

  return {
    loading,
    userData,
    routineData,
    weightHistory,
    weeklyData,
    timeframe,
    setTimeframe,
    overloadViewMode,
    setOverloadViewMode,
    selectedMuscleFilter,
    setSelectedMuscleFilter,
    routineExercises,
    selectedExerciseId,
    setSelectedExerciseId,
    isExerciseModalVisible,
    setExerciseModalVisible,
    allWorkoutLogs,
    isPRModalVisible,
    setPRModalVisible,
    prInitialExercise,
    setPrInitialExercise,
    realWeightStats,
    latestWeightVal,
    targetWeightVal,
    muscleCategories,
    filteredExercises,
    selectedExHistory,
    pastWorkoutDays,
    customPRsMap,
    customPRsList,
    getExerciseNameById,
  };
}
