import catalog from '../assets/data/catalogo_app.json';
import { DAYS_FROM_SUNDAY } from '../constants/appConstants';
import { Exercise, Routine, WorkoutDayLog } from '../types';
import { formatReadableDate } from './weightAnalytics';

export interface SessionSetDetail {
  setNumber: number;
  weightKg: number;
  reps: number;
}

export interface SessionExerciseSummary {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  sets: SessionSetDetail[];
  totalSets: number;
  tonnageKg: number;
}

export interface SessionMuscleSummary {
  muscleGroup: string;
  totalSets: number;
  tonnageKg: number;
  sharePct: number;
}

export interface SessionSummaryData {
  date: string;
  dateLabel: string;
  routineTitle: string;
  totalSets: number;
  totalTonnageKg: number;
  totalExercises: number;
  exercises: SessionExerciseSummary[];
  muscles: SessionMuscleSummary[];
}

const ANATOMICAL_TO_GROUP: Record<string, string> = {
  'pectoral mayor': 'Pecho',
  pecho: 'Pecho',
  'dorsal ancho': 'Espalda',
  trapecio: 'Espalda',
  'erector espinal': 'Espalda',
  espalda: 'Espalda',
  'deltoides anterior': 'Hombro',
  'deltoides lateral': 'Hombro',
  'deltoides posterior': 'Hombro',
  hombro: 'Hombro',
  bíceps: 'Bíceps',
  biceps: 'Bíceps',
  braquial: 'Bíceps',
  tríceps: 'Tríceps',
  triceps: 'Tríceps',
  'extensores del antebrazo': 'Antebrazo',
  'flexores del antebrazo': 'Antebrazo',
  antebrazo: 'Antebrazo',
  cuádriceps: 'Pierna',
  cuadriceps: 'Pierna',
  isquiotibiales: 'Pierna',
  gemelos: 'Pierna',
  sóleo: 'Pierna',
  soleo: 'Pierna',
  aductores: 'Pierna',
  abductores: 'Pierna',
  'flexores de cadera': 'Pierna',
  pierna: 'Pierna',
  'glúteo mayor': 'Glúteo',
  'glúteo medio': 'Glúteo',
  glúteo: 'Glúteo',
  gluteo: 'Glúteo',
  'recto abdominal': 'Abdomen',
  oblicuos: 'Abdomen',
  abdomen: 'Abdomen',
};

export const normalizeMuscleGroup = (rawMuscle?: string): string => {
  if (!rawMuscle || !rawMuscle.trim()) return 'Otros';
  const key = rawMuscle.trim().toLowerCase();
  return ANATOMICAL_TO_GROUP[key] || rawMuscle.trim();
};

export const hasLoggedWorkoutSets = (log?: WorkoutDayLog | null): boolean => {
  if (!log || !log.exercises) return false;
  return Object.values(log.exercises).some((ex) => {
    if (!ex || ex.skipped) return false;
    const total = ex.sets || ex.reps?.length || 0;
    if (Array.isArray(ex.completed)) {
      return ex.completed.slice(0, total).some(Boolean);
    }
    return (ex.reps || []).some((r) => parseInt(r, 10) > 0);
  });
};

export const buildSessionSummary = (
  log: WorkoutDayLog | null,
  routine: Routine,
  customExercises: Exercise[] = []
): SessionSummaryData => {
  const dateStr = log?.date || new Date().toISOString().split('T')[0];
  const dateObj = new Date(`${dateStr}T12:00:00Z`);
  const dayName = DAYS_FROM_SUNDAY[dateObj.getDay()] || '';
  const routineTitle = routine?.[dayName]?.title || 'Entrenamiento';
  const dateLabel = `${dayName}, ${formatReadableDate(dateStr)}`;

  // Build quick lookup map across routine, customExercises, and base catalog
  const exerciseMeta = new Map<string, { name: string; muscle?: string }>();
  (catalog as Exercise[]).forEach((ex) => {
    exerciseMeta.set(ex.id, { name: ex.name, muscle: ex.muscle });
  });
  customExercises.forEach((ex) => {
    exerciseMeta.set(ex.id, { name: ex.name, muscle: ex.muscle });
  });
  Object.values(routine || {}).forEach((dayPlan) => {
    dayPlan?.exercises?.forEach((ex) => {
      exerciseMeta.set(ex.id, { name: ex.name, muscle: ex.muscle });
    });
  });

  const exercisesSummary: SessionExerciseSummary[] = [];
  const muscleAccumulator = new Map<string, { totalSets: number; tonnageKg: number }>();

  let totalSets = 0;
  let totalTonnageKg = 0;

  if (log?.exercises) {
    Object.entries(log.exercises).forEach(([exId, exLog]) => {
      if (!exLog || exLog.skipped) return;
      const count = exLog.sets || exLog.reps?.length || 0;
      const completedSetsList: SessionSetDetail[] = [];

      for (let i = 0; i < count; i++) {
        const repsNum = parseInt(exLog.reps?.[i] || '0', 10) || 0;
        const isDone = Array.isArray(exLog.completed)
          ? Boolean(exLog.completed[i])
          : repsNum > 0;

        if (isDone) {
          const weightNum = parseFloat(exLog.weights?.[i] || '0') || 0;
          completedSetsList.push({
            setNumber: i + 1,
            weightKg: weightNum,
            reps: repsNum > 0 ? repsNum : 10,
          });
        }
      }

      if (completedSetsList.length === 0) return;

      const meta = exerciseMeta.get(exId);
      const name = meta?.name || exId;
      const muscleGroup = normalizeMuscleGroup(meta?.muscle);
      const exTonnage = completedSetsList.reduce((acc, s) => acc + s.weightKg * s.reps, 0);

      exercisesSummary.push({
        exerciseId: exId,
        name,
        muscleGroup,
        sets: completedSetsList,
        totalSets: completedSetsList.length,
        tonnageKg: exTonnage,
      });

      totalSets += completedSetsList.length;
      totalTonnageKg += exTonnage;

      const prevMuscle = muscleAccumulator.get(muscleGroup) || { totalSets: 0, tonnageKg: 0 };
      muscleAccumulator.set(muscleGroup, {
        totalSets: prevMuscle.totalSets + completedSetsList.length,
        tonnageKg: prevMuscle.tonnageKg + exTonnage,
      });
    });
  }

  const musclesSummary: SessionMuscleSummary[] = Array.from(muscleAccumulator.entries())
    .map(([muscleGroup, stats]) => {
      const sharePct =
        totalTonnageKg > 0
          ? Math.round((stats.tonnageKg / totalTonnageKg) * 100)
          : totalSets > 0
          ? Math.round((stats.totalSets / totalSets) * 100)
          : 0;
      return {
        muscleGroup,
        totalSets: stats.totalSets,
        tonnageKg: stats.tonnageKg,
        sharePct,
      };
    })
    .sort((a, b) => b.totalSets - a.totalSets || b.tonnageKg - a.tonnageKg);

  return {
    date: dateStr,
    dateLabel,
    routineTitle,
    totalSets,
    totalTonnageKg,
    totalExercises: exercisesSummary.length,
    exercises: exercisesSummary,
    muscles: musclesSummary,
  };
};
