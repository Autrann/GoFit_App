import { AppState, AppStateStatus } from 'react-native';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';

import { auth, db } from '../config/firebase';
import { useGoFitStore } from '../store/useGoFitStore';
import { Routine, UserData, WeightEntry, WorkoutDayLog } from '../types';

const SYNC_DEBOUNCE_MS = 6000;

let activeUid: string | null = null;
let unsubscribeListeners: Array<() => void> = [];
let unsubscribeStore: (() => void) | null = null;
let appStateSubscription: { remove: () => void } | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export type SyncScope = 'all' | 'routine' | 'todayWorkout' | 'userProfile';

const clearDebounceTimer = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
};

export const flushPendingSync = async (scope: SyncScope = 'all'): Promise<void> => {
  const user = auth.currentUser;
  const uid = activeUid || user?.uid;
  if (!uid) return;

  const state = useGoFitStore.getState();
  const { pendingSync } = state;

  const shouldSyncRoutine =
    (scope === 'routine' && pendingSync.routine) ||
    (scope === 'all' && pendingSync.routine && !state.isRoutineDirty);
  const shouldSyncWorkout = (scope === 'all' || scope === 'todayWorkout') && pendingSync.todayWorkout;
  const shouldSyncProfile = (scope === 'all' || scope === 'userProfile') && pendingSync.userProfile;
  const shouldSyncWeight =
    (scope === 'all' || scope === 'userProfile') && pendingSync.weightLogDate !== null;

  if (!shouldSyncRoutine && !shouldSyncWorkout && !shouldSyncProfile && !shouldSyncWeight) {
    return;
  }

  if (scope === 'all') {
    clearDebounceTimer();
  }

  const mutationSnapshot = pendingSync.lastMutatedAt;
  const tasks: Array<Promise<void>> = [];

  if (shouldSyncRoutine) {
    const routineSnapshot = state.routine;
    tasks.push(
      setDoc(doc(db, 'users', uid, 'data', 'routine'), routineSnapshot).then(() => {
        if (useGoFitStore.getState().pendingSync.lastMutatedAt === mutationSnapshot) {
          useGoFitStore.getState().clearPendingSync({ routine: false });
        }
      })
    );
  }

  if (shouldSyncWorkout) {
    const workoutSnapshot = state.todayWorkoutLog;
    const dateKey = workoutSnapshot.date || state.todayDate;
    tasks.push(
      setDoc(doc(db, 'users', uid, 'workout_logs', dateKey), workoutSnapshot, { merge: true }).then(
        () => {
          if (useGoFitStore.getState().pendingSync.lastMutatedAt === mutationSnapshot) {
            useGoFitStore.getState().clearPendingSync({ todayWorkout: false });
          }
        }
      )
    );
  }

  if (shouldSyncProfile && state.userProfile) {
    const profileSnapshot = state.userProfile;
    tasks.push(
      setDoc(doc(db, 'users', uid), profileSnapshot, { merge: true }).then(() => {
        if (useGoFitStore.getState().pendingSync.lastMutatedAt === mutationSnapshot) {
          useGoFitStore.getState().clearPendingSync({ userProfile: false });
        }
      })
    );
  }

  if (shouldSyncWeight && pendingSync.weightLogDate) {
    const weightDate = pendingSync.weightLogDate;
    const entry = state.weightLogs.find((w) => w.date === weightDate);
    if (entry) {
      tasks.push(
        setDoc(
          doc(db, 'users', uid, 'weight_logs', weightDate),
          {
            weight: entry.weight,
            date: entry.date,
            updatedAt: entry.updatedAt || new Date().toISOString(),
          },
          { merge: true }
        ).then(() => {
          if (useGoFitStore.getState().pendingSync.lastMutatedAt === mutationSnapshot) {
            useGoFitStore.getState().clearPendingSync({ weightLogDate: null });
          }
        })
      );
    } else {
      useGoFitStore.getState().clearPendingSync({ weightLogDate: null });
    }
  }

  try {
    await Promise.all(tasks);
  } catch {
    // Pending flags remain true in AsyncStorage so the next flush or app start retries automatically.
  }
};

export const scheduleDebouncedSync = () => {
  clearDebounceTimer();
  debounceTimer = setTimeout(() => {
    void flushPendingSync('all');
  }, SYNC_DEBOUNCE_MS);
};

export const stopFirebaseSync = () => {
  clearDebounceTimer();
  unsubscribeListeners.forEach((unsub) => unsub());
  unsubscribeListeners = [];
  if (unsubscribeStore) {
    unsubscribeStore();
    unsubscribeStore = null;
  }
  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }
  activeUid = null;
};

export const initFirebaseSync = (uid: string) => {
  if (activeUid === uid && unsubscribeListeners.length > 0) {
    return;
  }

  stopFirebaseSync();
  activeUid = uid;

  const store = useGoFitStore.getState();
  store.resetForUser(uid);
  store.ensureTodayDate();

  // Flush any offline edits persisted in AsyncStorage from a previous session
  if (store.pendingSync.lastMutatedAt !== null) {
    void flushPendingSync('all');
  }

  // Automatically debounce-sync whenever any local mutation updates lastMutatedAt
  let lastSeenMutatedAt = useGoFitStore.getState().pendingSync.lastMutatedAt;
  unsubscribeStore = useGoFitStore.subscribe((state) => {
    const currentMutatedAt = state.pendingSync.lastMutatedAt;
    if (currentMutatedAt !== null && currentMutatedAt !== lastSeenMutatedAt) {
      lastSeenMutatedAt = currentMutatedAt;
      scheduleDebouncedSync();
    } else if (currentMutatedAt === null) {
      lastSeenMutatedAt = null;
    }
  });

  // Flush pending mutations when app goes to background
  appStateSubscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
    if (nextState === 'background' || nextState === 'inactive') {
      void flushPendingSync('all');
    }
  });

  // 1. Single listener: User profile
  const unsubUser = onSnapshot(doc(db, 'users', uid), (docSnap) => {
    if (docSnap.metadata.hasPendingWrites && useGoFitStore.getState().pendingSync.userProfile) {
      return;
    }
    if (docSnap.exists()) {
      useGoFitStore.getState().applyRemoteUserProfile(docSnap.data() as UserData);
    }
  });

  // 2. Single listener: Weekly routine
  const unsubRoutine = onSnapshot(doc(db, 'users', uid, 'data', 'routine'), (docSnap) => {
    if (docSnap.metadata.hasPendingWrites && useGoFitStore.getState().pendingSync.routine) {
      return;
    }
    if (docSnap.exists()) {
      useGoFitStore.getState().applyRemoteRoutine(docSnap.data() as Routine);
    }
  });

  // 3. Single listener: Weight logs
  const unsubWeight = onSnapshot(collection(db, 'users', uid, 'weight_logs'), (snap) => {
    if (
      snap.metadata.hasPendingWrites &&
      useGoFitStore.getState().pendingSync.weightLogDate !== null
    ) {
      return;
    }
    const entries: WeightEntry[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          date: d.id,
          weight: parseFloat(data.weight) || 0,
          updatedAt: data.updatedAt as string | undefined,
        };
      })
      .filter((e) => e.weight > 0)
      .sort((a, b) => a.date.localeCompare(b.date));

    useGoFitStore.getState().applyRemoteWeightLogs(entries);
  });

  // 4. Single listener: All workout logs (serves Stats history, lastWeekLog, and todayWorkoutLog)
  const unsubWorkouts = onSnapshot(collection(db, 'users', uid, 'workout_logs'), (snap) => {
    if (snap.metadata.hasPendingWrites && useGoFitStore.getState().pendingSync.todayWorkout) {
      return;
    }
    const logs: WorkoutDayLog[] = snap.docs
      .map((d) => ({ date: d.id, ...(d.data() as Omit<WorkoutDayLog, 'date'>) }))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    useGoFitStore.getState().applyRemoteWorkoutLogs(logs);
    if (!useGoFitStore.getState().isSyncInitialized) {
      useGoFitStore.getState().setSyncInitialized(true);
    }
  });

  unsubscribeListeners = [unsubUser, unsubRoutine, unsubWeight, unsubWorkouts];
};
