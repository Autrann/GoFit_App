import {
  SetEntry,
  ExerciseSessionEntry,
  OverloadComparison,
  WorkoutDayLog,
  WorkoutExerciseLog,
} from '../types';
import { formatReadableDate } from './weightAnalytics';

// Extrae el historial detallado (serie por serie) de un ejercicio
export const extractExerciseHistory = (
  exId: string,
  allWorkoutLogs: WorkoutDayLog[]
): ExerciseSessionEntry[] => {
  const history: ExerciseSessionEntry[] = [];

  allWorkoutLogs.forEach((log) => {
    const exData = log.exercises?.[exId];
    if (exData && !exData.skipped) {
      let maxW = 0;
      let bestRepsAtMax = 0;
      const setsDetail: SetEntry[] = [];

      const setsCount = exData.sets || exData.reps?.length || 0;
      for (let i = 0; i < setsCount; i++) {
        const w = parseFloat(exData.weights?.[i] || '0') || 0;
        const r = parseInt(exData.reps?.[i] || '0', 10) || 0;
        if (r > 0) {
          setsDetail.push({
            setNumber: i + 1,
            weight: w,
            reps: r,
            rpe: exData.rpes?.[i] || '8.5',
          });
          if (w > maxW || (w === maxW && r > bestRepsAtMax)) {
            maxW = w;
            bestRepsAtMax = r;
          }
        }
      }

      if (setsDetail.length > 0 && log.date) {
        const d = new Date(log.date + 'T12:00:00Z');
        history.push({
          date: log.date,
          shortDate: `${d.getDate()}/${d.getMonth() + 1}`,
          fullDateLabel: formatReadableDate(log.date),
          maxWeight: maxW,
          bestRepsAtMax,
          setsDetail,
        });
      }
    }
  });

  return history;
};

// Analiza la sobrecarga progresiva entre las últimas sesiones (enfoque en Peso y Reps)
export const analyzeExerciseOverload = (
  exId: string,
  allWorkoutLogs: WorkoutDayLog[]
): OverloadComparison => {
  const history = extractExerciseHistory(exId, allWorkoutLogs);

  if (history.length === 0) {
    return {
      status: 'none',
      badgeText: 'SIN REGISTROS AÚN',
      deltaWeight: 0,
      deltaReps: 0,
      prWeight: 0,
      prReps: 0,
    };
  }

  let prWeight = 0;
  let prReps = 0;
  history.forEach((h) => {
    if (h.maxWeight > prWeight || (h.maxWeight === prWeight && h.bestRepsAtMax > prReps)) {
      prWeight = h.maxWeight;
      prReps = h.bestRepsAtMax;
    }
  });

  const latest = history[history.length - 1];

  if (history.length === 1) {
    return {
      status: 'first',
      badgeText: '1ª SESIÓN REGISTRADA',
      deltaWeight: 0,
      deltaReps: 0,
      latest,
      prWeight,
      prReps,
    };
  }

  const previous = history[history.length - 2];
  const deltaWeight = parseFloat((latest.maxWeight - previous.maxWeight).toFixed(1));
  const deltaReps = latest.bestRepsAtMax - previous.bestRepsAtMax;

  if (deltaWeight > 0) {
    return {
      status: 'up_weight',
      badgeText: `🔥 +${deltaWeight} KG VS ANTERIOR`,
      deltaWeight,
      deltaReps,
      latest,
      previous,
      prWeight,
      prReps,
    };
  }

  if (deltaWeight === 0 && deltaReps > 0) {
    return {
      status: 'up_reps',
      badgeText: `⚡ +${deltaReps} REPS CON ${latest.maxWeight} KG`,
      deltaWeight: 0,
      deltaReps,
      latest,
      previous,
      prWeight,
      prReps,
    };
  }

  if (deltaWeight === 0 && deltaReps === 0) {
    return {
      status: 'same',
      badgeText: '═ MANTUVISTE MARCA',
      deltaWeight: 0,
      deltaReps: 0,
      latest,
      previous,
      prWeight,
      prReps,
    };
  }

  return {
    status: 'down',
    badgeText:
      deltaWeight < 0
        ? `${deltaWeight} KG VS ANTERIOR`
        : `${deltaReps} REPS VS ANTERIOR`,
    deltaWeight,
    deltaReps,
    latest,
    previous,
    prWeight,
    prReps,
  };
};

// Utilidad para el resumen del día en ProfileScreen
export const calculateExerciseVolume = (exLog?: WorkoutExerciseLog | null): number => {
  if (!exLog || exLog.skipped) return 0;
  let vol = 0;
  const sets = exLog.sets || 0;
  for (let i = 0; i < sets; i++) {
    vol += (parseInt(exLog.reps?.[i] || '0', 10) || 0) * (parseFloat(exLog.weights?.[i] || '1') || 1);
  }
  return vol;
};

export const calculateSessionVolumeKg = (session: ExerciseSessionEntry): number => {
  return session.setsDetail.reduce((acc, s) => acc + s.weight * s.reps, 0);
};

export interface MonthlyOverloadSummary {
  status: 'up_weight' | 'up_reps' | 'same' | 'down' | 'first' | 'none';
  latest?: ExerciseSessionEntry;
  baseline?: ExerciseSessionEntry;
  baselineLabel: string;
  deltaWeightKg: number;
  deltaReps: number;
}

// Compara la última sesión contra la sesión más cercana a hace 30 días (o la primera registrada)
export const analyzeMonthlyOverload = (
  history: ExerciseSessionEntry[]
): MonthlyOverloadSummary => {
  if (history.length === 0) {
    return {
      status: 'none',
      baselineLabel: 'Hace 1 mes',
      deltaWeightKg: 0,
      deltaReps: 0,
    };
  }

  const latest = history[history.length - 1];
  if (history.length === 1) {
    return {
      status: 'first',
      latest,
      baselineLabel: 'Hace 1 mes',
      deltaWeightKg: 0,
      deltaReps: 0,
    };
  }

  const latestTime = new Date(`${latest.date}T12:00:00Z`).getTime();
  const targetMonthAgo = latestTime - 30 * 24 * 60 * 60 * 1000;
  const candidates = history.slice(0, -1);

  let baseline = candidates[0];
  let bestDist = Math.abs(new Date(`${baseline.date}T12:00:00Z`).getTime() - targetMonthAgo);

  for (const entry of candidates) {
    const dist = Math.abs(new Date(`${entry.date}T12:00:00Z`).getTime() - targetMonthAgo);
    if (dist < bestDist) {
      bestDist = dist;
      baseline = entry;
    }
  }

  const daysApart = Math.round(
    (latestTime - new Date(`${baseline.date}T12:00:00Z`).getTime()) / (24 * 60 * 60 * 1000)
  );
  const baselineLabel = daysApart >= 20 ? 'Hace 1 mes' : `Inicio (${baseline.shortDate})`;

  const deltaWeightKg = parseFloat((latest.maxWeight - baseline.maxWeight).toFixed(1));
  const deltaReps = latest.bestRepsAtMax - baseline.bestRepsAtMax;

  let status: MonthlyOverloadSummary['status'] = 'same';
  if (deltaWeightKg > 0) status = 'up_weight';
  else if (deltaWeightKg === 0 && deltaReps > 0) status = 'up_reps';
  else if (deltaWeightKg < 0 || deltaReps < 0) status = 'down';

  return {
    status,
    latest,
    baseline,
    baselineLabel,
    deltaWeightKg,
    deltaReps,
  };
};
