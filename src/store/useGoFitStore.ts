import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { initialRoutine } from '../constants/appConstants';
import {
  DayPlan,
  Routine,
  UserData,
  WeightEntry,
  WeightUnit,
  WorkoutDayLog,
  WorkoutExerciseLog,
} from '../types';

export interface PendingSyncState {
  routine: boolean;
  todayWorkout: boolean;
  userProfile: boolean;
  weightLogDate: string | null;
  lastMutatedAt: number | null;
}

export const getTodayDateString = (): string => new Date().toISOString().split('T')[0];

const createEmptyTodayLog = (dateStr: string): WorkoutDayLog => ({
  date: dateStr,
  finished: false,
  exercises: {},
  waterLiters: 0,
});

const EMPTY_PENDING_SYNC: PendingSyncState = {
  routine: false,
  todayWorkout: false,
  userProfile: false,
  weightLogDate: null,
  lastMutatedAt: null,
};

const isJsonEqual = (a: unknown, b: unknown): boolean => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

const upsertWorkoutInHistory = (
  history: WorkoutDayLog[],
  updatedLog: WorkoutDayLog
): WorkoutDayLog[] => {
  if (!updatedLog.date) return history;
  const idx = history.findIndex((item) => item.date === updatedLog.date);
  if (idx === -1) {
    return [...history, updatedLog].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }
  const next = [...history];
  next[idx] = updatedLog;
  return next;
};

export interface GoFitState {
  uid: string | null;
  hasHydrated: boolean;
  isSyncInitialized: boolean;
  isSetLoggerActive: boolean;
  isRoutineDirty: boolean;

  userProfile: UserData | null;
  routine: Routine;
  todayDate: string;
  todayWorkoutLog: WorkoutDayLog;
  weightLogs: WeightEntry[];
  workoutHistory: WorkoutDayLog[];
  weightUnit: WeightUnit;
  pendingSync: PendingSyncState;

  // Lifecycle & flags
  setHasHydrated: (hydrated: boolean) => void;
  setSyncInitialized: (initialized: boolean) => void;
  setSetLoggerActive: (active: boolean) => void;
  setRoutineDirty: (dirty: boolean) => void;
  setWeightUnit: (unit: WeightUnit) => void;
  toggleWeightUnit: () => void;
  ensureTodayDate: () => string;
  resetForUser: (uid: string | null) => void;

  // Remote Firestore snapshot handlers (echo-safe)
  applyRemoteUserProfile: (profile: UserData) => void;
  applyRemoteRoutine: (routineData: Routine) => void;
  applyRemoteWeightLogs: (logs: WeightEntry[]) => void;
  applyRemoteWorkoutLogs: (logs: WorkoutDayLog[]) => void;

  // Optimistic local-first mutations (immediate state + AsyncStorage + mark pendingSync)
  setRoutineLocal: (routine: Routine) => void;
  updateRoutineDayLocal: (day: string, updates: Partial<DayPlan>) => void;
  revertRoutineLocal: (snapshot: Routine) => void;
  setTodayExerciseLogLocal: (exerciseId: string, exerciseLog: WorkoutExerciseLog) => void;
  mutateTodayExerciseLogLocal: (
    exerciseId: string,
    updater: (current: WorkoutExerciseLog | undefined) => WorkoutExerciseLog
  ) => void;
  setTodayWaterLitersLocal: (liters: number) => void;
  finishTodayWorkoutLocal: (newStreak: number, dateString: string) => void;
  updateUserProfileLocal: (updates: Partial<UserData>) => void;
  updateWeightAndGoalLocal: (profileUpdates: Partial<UserData>, weightEntry: WeightEntry) => void;

  // Sync bookkeeping
  clearPendingSync: (
    cleared: Partial<Pick<PendingSyncState, 'routine' | 'todayWorkout' | 'userProfile'>> & {
      weightLogDate?: null;
    }
  ) => void;
}

export const useGoFitStore = create<GoFitState>()(
  persist(
    (set, get) => ({
      uid: null,
      hasHydrated: false,
      isSyncInitialized: false,
      isSetLoggerActive: false,
      isRoutineDirty: false,

      userProfile: null,
      routine: initialRoutine,
      todayDate: getTodayDateString(),
      todayWorkoutLog: createEmptyTodayLog(getTodayDateString()),
      weightLogs: [],
      workoutHistory: [],
      weightUnit: 'kg',
      pendingSync: { ...EMPTY_PENDING_SYNC },

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setSyncInitialized: (initialized) => set({ isSyncInitialized: initialized }),
      setSetLoggerActive: (active) => set({ isSetLoggerActive: active }),
      setRoutineDirty: (dirty) => set({ isRoutineDirty: dirty }),
      setWeightUnit: (unit) => set({ weightUnit: unit }),
      toggleWeightUnit: () =>
        set((state) => ({ weightUnit: state.weightUnit === 'kg' ? 'lbs' : 'kg' })),

      ensureTodayDate: () => {
        const currentToday = getTodayDateString();
        const state = get();
        if (state.todayDate !== currentToday) {
          const existing = state.workoutHistory.find((l) => l.date === currentToday);
          set({
            todayDate: currentToday,
            todayWorkoutLog: existing
              ? { finished: false, exercises: {}, waterLiters: 0, ...existing }
              : createEmptyTodayLog(currentToday),
          });
        }
        return currentToday;
      },

      resetForUser: (uid) => {
        const state = get();
        if (uid === null) {
          const today = getTodayDateString();
          set({
            uid: null,
            isSyncInitialized: false,
            isSetLoggerActive: false,
            userProfile: null,
            routine: initialRoutine,
            todayDate: today,
            todayWorkoutLog: createEmptyTodayLog(today),
            weightLogs: [],
            workoutHistory: [],
            pendingSync: { ...EMPTY_PENDING_SYNC },
          });
          return;
        }
        if (state.uid !== uid) {
          const today = getTodayDateString();
          set({
            uid,
            isSyncInitialized: false,
            isSetLoggerActive: false,
            userProfile: null,
            routine: initialRoutine,
            todayDate: today,
            todayWorkoutLog: createEmptyTodayLog(today),
            weightLogs: [],
            workoutHistory: [],
            pendingSync: { ...EMPTY_PENDING_SYNC },
          });
        }
      },

      applyRemoteUserProfile: (profile) => {
        const state = get();
        if (state.pendingSync.userProfile) return;
        if (isJsonEqual(state.userProfile, profile)) return;
        set({ userProfile: profile });
      },

      applyRemoteRoutine: (routineData) => {
        const state = get();
        if (state.pendingSync.routine || state.isRoutineDirty) return;
        const merged: Routine = { ...initialRoutine, ...routineData };
        if (isJsonEqual(state.routine, merged)) return;
        set({ routine: merged });
      },

      applyRemoteWeightLogs: (logs) => {
        const state = get();
        if (state.pendingSync.weightLogDate !== null) return;
        if (isJsonEqual(state.weightLogs, logs)) return;
        set({ weightLogs: logs });
      },

      applyRemoteWorkoutLogs: (logs) => {
        const state = get();
        const today = getTodayDateString();
        const remoteToday = logs.find((l) => l.date === today);

        const nextHistory = state.pendingSync.todayWorkout
          ? upsertWorkoutInHistory(logs, state.todayWorkoutLog)
          : logs;

        const historyChanged = !isJsonEqual(state.workoutHistory, nextHistory);

        let nextTodayLog = state.todayWorkoutLog;
        let todayChanged = false;

        if (!state.pendingSync.todayWorkout && !state.isSetLoggerActive) {
          const normalizedToday: WorkoutDayLog = remoteToday
            ? { date: today, finished: false, exercises: {}, waterLiters: 0, ...remoteToday }
            : createEmptyTodayLog(today);
          if (!isJsonEqual(state.todayWorkoutLog, normalizedToday)) {
            nextTodayLog = normalizedToday;
            todayChanged = true;
          }
        }

        if (!historyChanged && !todayChanged && state.todayDate === today) return;

        set({
          todayDate: today,
          ...(historyChanged ? { workoutHistory: nextHistory } : {}),
          ...(todayChanged ? { todayWorkoutLog: nextTodayLog } : {}),
        });
      },

      setRoutineLocal: (routine) =>
        set((state) => ({
          routine,
          pendingSync: {
            ...state.pendingSync,
            routine: true,
            lastMutatedAt: Date.now(),
          },
        })),

      updateRoutineDayLocal: (day, updates) =>
        set((state) => ({
          routine: {
            ...state.routine,
            [day]: { ...state.routine[day], ...updates },
          },
          pendingSync: {
            ...state.pendingSync,
            routine: true,
            lastMutatedAt: Date.now(),
          },
        })),

      revertRoutineLocal: (snapshot) =>
        set((state) => {
          const nextPending: PendingSyncState = {
            ...state.pendingSync,
            routine: false,
          };
          const hasAnyPending =
            nextPending.todayWorkout ||
            nextPending.userProfile ||
            nextPending.weightLogDate !== null;
          return {
            routine: snapshot,
            isRoutineDirty: false,
            pendingSync: {
              ...nextPending,
              lastMutatedAt: hasAnyPending ? nextPending.lastMutatedAt : null,
            },
          };
        }),

      setTodayExerciseLogLocal: (exerciseId, exerciseLog) => {
        const today = get().ensureTodayDate();
        set((state) => {
          const updatedLog: WorkoutDayLog = {
            ...state.todayWorkoutLog,
            date: today,
            exercises: {
              ...state.todayWorkoutLog.exercises,
              [exerciseId]: exerciseLog,
            },
          };
          return {
            todayWorkoutLog: updatedLog,
            workoutHistory: upsertWorkoutInHistory(state.workoutHistory, updatedLog),
            pendingSync: {
              ...state.pendingSync,
              todayWorkout: true,
              lastMutatedAt: Date.now(),
            },
          };
        });
      },

      mutateTodayExerciseLogLocal: (exerciseId, updater) => {
        const today = get().ensureTodayDate();
        set((state) => {
          const currentExLog = state.todayWorkoutLog.exercises?.[exerciseId];
          const nextExLog = updater(currentExLog);
          const updatedLog: WorkoutDayLog = {
            ...state.todayWorkoutLog,
            date: today,
            exercises: {
              ...state.todayWorkoutLog.exercises,
              [exerciseId]: nextExLog,
            },
          };
          return {
            todayWorkoutLog: updatedLog,
            workoutHistory: upsertWorkoutInHistory(state.workoutHistory, updatedLog),
            pendingSync: {
              ...state.pendingSync,
              todayWorkout: true,
              lastMutatedAt: Date.now(),
            },
          };
        });
      },

      setTodayWaterLitersLocal: (liters) => {
        const today = get().ensureTodayDate();
        set((state) => {
          const updatedLog: WorkoutDayLog = {
            ...state.todayWorkoutLog,
            date: today,
            waterLiters: liters,
          };
          return {
            todayWorkoutLog: updatedLog,
            workoutHistory: upsertWorkoutInHistory(state.workoutHistory, updatedLog),
            pendingSync: {
              ...state.pendingSync,
              todayWorkout: true,
              lastMutatedAt: Date.now(),
            },
          };
        });
      },

      finishTodayWorkoutLocal: (newStreak, dateString) => {
        set((state) => {
          const updatedLog: WorkoutDayLog = {
            ...state.todayWorkoutLog,
            date: dateString,
            finished: true,
          };
          return {
            todayWorkoutLog: updatedLog,
            workoutHistory: upsertWorkoutInHistory(state.workoutHistory, updatedLog),
            userProfile: {
              ...(state.userProfile || {}),
              streak: newStreak,
              lastWorkoutDate: dateString,
            },
            pendingSync: {
              ...state.pendingSync,
              todayWorkout: true,
              userProfile: true,
              lastMutatedAt: Date.now(),
            },
          };
        });
      },

      updateUserProfileLocal: (updates) =>
        set((state) => ({
          userProfile: {
            ...(state.userProfile || {}),
            ...updates,
          },
          pendingSync: {
            ...state.pendingSync,
            userProfile: true,
            lastMutatedAt: Date.now(),
          },
        })),

      updateWeightAndGoalLocal: (profileUpdates, weightEntry) =>
        set((state) => {
          const filtered = state.weightLogs.filter((w) => w.date !== weightEntry.date);
          const nextWeightLogs = [...filtered, weightEntry].sort((a, b) =>
            a.date.localeCompare(b.date)
          );
          return {
            userProfile: {
              ...(state.userProfile || {}),
              ...profileUpdates,
            },
            weightLogs: nextWeightLogs,
            pendingSync: {
              ...state.pendingSync,
              userProfile: true,
              weightLogDate: weightEntry.date,
              lastMutatedAt: Date.now(),
            },
          };
        }),

      clearPendingSync: (cleared) =>
        set((state) => {
          const nextPending: PendingSyncState = {
            ...state.pendingSync,
            ...cleared,
          };
          const hasAnyPending =
            nextPending.routine ||
            nextPending.todayWorkout ||
            nextPending.userProfile ||
            nextPending.weightLogDate !== null;
          return {
            pendingSync: {
              ...nextPending,
              lastMutatedAt: hasAnyPending ? nextPending.lastMutatedAt : null,
            },
          };
        }),
    }),
    {
      name: 'gofit-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        uid: state.uid,
        userProfile: state.userProfile,
        routine: state.routine,
        todayDate: state.todayDate,
        todayWorkoutLog: state.todayWorkoutLog,
        weightLogs: state.weightLogs,
        workoutHistory: state.workoutHistory,
        weightUnit: state.weightUnit,
        pendingSync: state.pendingSync,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
