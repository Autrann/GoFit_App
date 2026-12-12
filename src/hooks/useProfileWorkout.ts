import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

import { ThemeColors } from '../theme/colors';
import { DAYS_FROM_SUNDAY } from '../constants/appConstants';
import { flushPendingSync } from '../services/firestoreSync';
import { useGoFitStore } from '../store/useGoFitStore';
import { calculateWeightStageAnalytics, calculateExerciseVolume } from '../utils/analytics';
import {
  ExerciseStatusInfo,
  WorkoutSummary,
  WeightGoalType,
} from '../types';
import { useSetLoggingSession } from './useSetLoggingSession';

export function useProfileWorkout(k: ThemeColors) {
  const userData = useGoFitStore((s) => s.userProfile);
  const routine = useGoFitStore((s) => s.routine);
  const weightLogs = useGoFitStore((s) => s.weightLogs);
  const workoutLog = useGoFitStore((s) => s.todayWorkoutLog);
  const workoutHistory = useGoFitStore((s) => s.workoutHistory);
  const dateString = useGoFitStore((s) => s.todayDate);
  const hasHydrated = useGoFitStore((s) => s.hasHydrated);
  const isSyncInitialized = useGoFitStore((s) => s.isSyncInitialized);

  const setTodayWaterLitersLocal = useGoFitStore((s) => s.setTodayWaterLitersLocal);
  const updateUserProfileLocal = useGoFitStore((s) => s.updateUserProfileLocal);
  const updateWeightAndGoalLocal = useGoFitStore((s) => s.updateWeightAndGoalLocal);
  const finishTodayWorkoutLocal = useGoFitStore((s) => s.finishTodayWorkoutLocal);

  const today = useMemo(() => new Date(), [dateString]);
  const todayIndex = today.getDay();
  const todayName = DAYS_FROM_SUNDAY[todayIndex];
  const tomorrowName = DAYS_FROM_SUNDAY[(todayIndex + 1) % 7];

  const lastWeekString = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }, [today]);

  const lastWeekLog = useMemo(
    () => workoutHistory.find((l) => l.date === lastWeekString) || null,
    [workoutHistory, lastWeekString]
  );

  const [isLogging, setIsLogging] = useState(false);
  const [isProfileModalVisible, setProfileModalVisible] = useState(false);
  const [isSessionSummaryVisible, setSessionSummaryVisible] = useState(false);
  const [tempWeight, setTempWeight] = useState('');
  const [tempTargetWeight, setTempTargetWeight] = useState('');
  const [tempMaintainMode, setTempMaintainMode] = useState(false);
  const [isWeightInputOpen, setIsWeightInputOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const loading = !hasHydrated && !isSyncInitialized && !userData;

  const setLoggingSession = useSetLoggingSession({ lastWeekLog });

  // Sync weight editor drafts only when editor is closed (prevents clobbering active typing)
  useEffect(() => {
    if (isWeightInputOpen || !userData) return;
    if (userData.weight) setTempWeight(userData.weight.toString());
    if (userData.targetWeight) {
      setTempTargetWeight(userData.targetWeight.toString());
      setTempMaintainMode(false);
    } else {
      setTempTargetWeight('');
      setTempMaintainMode(userData.weightGoalType === 'maintain');
    }
  }, [userData, isWeightInputOpen]);

  useEffect(() => {
    if (workoutLog.finished) {
      setIsLogging(false);
    }
  }, [workoutLog.finished]);

  const handleSelectAvatar = async (avatarKey: string) => {
    setSavingSettings(true);
    try {
      updateUserProfileLocal({ avatarId: avatarKey });
      setProfileModalVisible(false);
      await flushPendingSync('userProfile');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el avatar.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateWaterLiters = (newLiters: number) => {
    setTodayWaterLitersLocal(newLiters);
  };

  const handleUpdateWeightAndGoal = async () => {
    const numericWeight = parseFloat(tempWeight.replace(',', '.'));
    if (isNaN(numericWeight) || numericWeight <= 0) {
      Alert.alert('Error', 'Por favor ingresa un peso actual válido (ej. 75.5).');
      return;
    }

    const numericTarget = parseFloat(tempTargetWeight.replace(',', '.'));
    if (
      !tempMaintainMode &&
      tempTargetWeight.trim() !== '' &&
      (isNaN(numericTarget) || numericTarget <= 0)
    ) {
      Alert.alert('Error', 'Ingresa un peso objetivo válido o activa "Mantener mi peso".');
      return;
    }

    setSavingSettings(true);
    try {
      const timestamp = new Date().toISOString();
      const hasValidTarget =
        !tempMaintainMode &&
        tempTargetWeight.trim() !== '' &&
        !isNaN(numericTarget) &&
        numericTarget !== numericWeight;

      const newGoalType: WeightGoalType = !hasValidTarget
        ? 'maintain'
        : numericTarget < numericWeight
        ? 'lose'
        : 'gain';

      const prevTarget = userData?.targetWeight ? parseFloat(userData.targetWeight) : null;
      const targetChanged = hasValidTarget && prevTarget !== numericTarget;
      const startWeightToSave =
        targetChanged || !userData?.startWeight
          ? (userData?.weight || numericWeight).toString()
          : userData.startWeight;

      updateWeightAndGoalLocal(
        {
          weight: numericWeight.toString(),
          startWeight: startWeightToSave,
          targetWeight: hasValidTarget ? numericTarget.toString() : null,
          weightGoalType: newGoalType,
          lastWeightUpdate: timestamp,
        },
        {
          date: dateString,
          weight: numericWeight,
          updatedAt: timestamp,
        }
      );

      setIsWeightInputOpen(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await flushPendingSync('userProfile');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar la información de peso.');
    } finally {
      setSavingSettings(false);
    }
  };

  const getExerciseStatus = (exerciseId: string): ExerciseStatusInfo => {
    const logData = workoutLog.exercises?.[exerciseId];
    if (!logData) return { status: 'pending', text: 'Toca para registrar', color: k.textMuted };
    if (logData.skipped) return { status: 'skipped', text: 'Omitido hoy', color: k.danger };

    const total = logData.sets || logData.reps?.length || 3;
    const completedCount = Array.isArray(logData.completed)
      ? logData.completed.slice(0, total).filter(Boolean).length
      : (logData.reps || []).slice(0, total).filter((r: string) => r.trim() !== '' && r.trim() !== '0').length;

    if (completedCount === 0) {
      return { status: 'incomplete', text: `0/${total} listas · Faltan ${total}`, color: k.warning };
    }
    if (completedCount < total) {
      const remaining = total - completedCount;
      return {
        status: 'incomplete',
        text: `${completedCount}/${total} listas · ${remaining === 1 ? 'Falta 1' : `Faltan ${remaining}`}`,
        color: k.warning,
      };
    }
    return { status: 'complete', text: `✓ ${completedCount}/${total} series completadas`, color: k.lime };
  };

  const finishWorkout = () => {
    const todayPlan = routine?.[todayName];
    if (!todayPlan) return;
    const warnings: string[] = [];
    todayPlan.exercises.forEach((ex) => {
      const statusInfo = getExerciseStatus(ex.id);
      if (statusInfo.status === 'pending') warnings.push(`• ${ex.name} (Sin registrar)`);
      else if (statusInfo.status === 'incomplete') warnings.push(`• ${ex.name} (Incompleto)`);
    });

    Alert.alert(
      warnings.length > 0 ? '¡Atención! Entrenamiento incompleto' : '¿Terminar registro?',
      warnings.length > 0
        ? `Te faltó registrar:\n\n${warnings.join('\n')}\n\n¿Seguro que quieres terminar?`
        : 'Ya no podrás editar tus series de hoy.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, terminar',
          onPress: async () => {
            let newStreak = userData?.streak || 0;
            const yDate = new Date(today);
            yDate.setDate(yDate.getDate() - 1);
            const yesterdayStr = yDate.toISOString().split('T')[0];

            if (userData?.lastWorkoutDate === yesterdayStr) newStreak += 1;
            else if (userData?.lastWorkoutDate !== dateString) newStreak = 1;

            finishTodayWorkoutLocal(newStreak, dateString);
            await flushPendingSync('all');
            setSessionSummaryVisible(true);
          },
        },
      ]
    );
  };

  const generateSummary = (): WorkoutSummary => {
    if (!lastWeekLog || !lastWeekLog.finished) {
      return {
        title: '¡PRIMER REGISTRO DE ESTE DÍA!',
        subtitle: 'La próxima semana compararemos tu sobrecarga progresiva.',
        improved: [],
        decreased: [],
      };
    }
    let currTotal = 0;
    let pastTotal = 0;
    const improved: string[] = [];
    const decreased: string[] = [];

    routine?.[todayName]?.exercises?.forEach((ex) => {
      const cV = calculateExerciseVolume(workoutLog.exercises?.[ex.id]);
      const pV = calculateExerciseVolume(lastWeekLog.exercises?.[ex.id]);
      currTotal += cV;
      pastTotal += pV;
      if (pV > 0 && cV > 0) {
        if (cV > pV) improved.push(ex.name);
        else if (cV < pV) decreased.push(ex.name);
      }
    });

    const pct = pastTotal > 0 ? ((currTotal - pastTotal) / pastTotal) * 100 : 0;
    return {
      title: pct >= 0 ? '¡SUBISTE TU RENDIMIENTO! 📈' : 'BAJASTE UN POCO EL RITMO 📉',
      subtitle: `Tu volumen total fue ${Math.abs(pct).toFixed(1)}% ${pct >= 0 ? 'mayor' : 'menor'} que la semana pasada.`,
      improved,
      decreased,
    };
  };

  const todayPlan = routine ? routine[todayName] : null;
  const tomorrowPlan = routine ? routine[tomorrowName] : null;
  const totalExercisesCount = todayPlan?.exercises?.length || 0;
  const activeExIndex =
    todayPlan?.exercises?.findIndex((e) => e.id === setLoggingSession.activeExercise?.id) ?? 0;

  const prevWeightDiff =
    weightLogs.length >= 2
      ? (weightLogs[weightLogs.length - 1].weight - weightLogs[weightLogs.length - 2].weight).toFixed(1)
      : null;

  const stageAnalytics = calculateWeightStageAnalytics(userData, weightLogs, k);

  return {
    today,
    todayName,
    tomorrowName,
    userData,
    loading,
    isLogging,
    setIsLogging,
    workoutLog,
    lastWeekLog,
    isProfileModalVisible,
    setProfileModalVisible,
    isSessionSummaryVisible,
    setSessionSummaryVisible,
    tempWeight,
    setTempWeight,
    tempTargetWeight,
    setTempTargetWeight,
    tempMaintainMode,
    setTempMaintainMode,
    isWeightInputOpen,
    setIsWeightInputOpen,
    savingSettings,
    todayPlan,
    tomorrowPlan,
    totalExercisesCount,
    activeExIndex,
    prevWeightDiff,
    stageAnalytics,
    handleSelectAvatar,
    handleUpdateWaterLiters,
    handleUpdateWeightAndGoal,
    getExerciseStatus,
    finishWorkout,
    generateSummary,
    ...setLoggingSession,
  };
}
