import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

import { auth } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import { useGoFitStore } from '../store/useGoFitStore';
import { MainTabParamList, WorkoutDayLog } from '../types';
import { buildSessionSummary, hasLoggedWorkoutSets } from '../utils/sessionSummary';
import { convertKgNumberToUnit } from '../utils/weightConversion';
import KineticHeader from '../components/common/KineticHeader';
import WorkoutCalendar from '../components/history/WorkoutCalendar';
import SessionSummaryModal from '../components/modals/SessionSummaryModal';

export default function HistoryScreen() {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();

  const userProfile = useGoFitStore((s) => s.userProfile);
  const routine = useGoFitStore((s) => s.routine);
  const workoutHistory = useGoFitStore((s) => s.workoutHistory);
  const todayWorkoutLog = useGoFitStore((s) => s.todayWorkoutLog);
  const todayDate = useGoFitStore((s) => s.todayDate);
  const weightUnit = useGoFitStore((s) => s.weightUnit);

  const initialParts = todayDate.split('-').map((n) => parseInt(n, 10));
  const [viewYear, setViewYear] = useState(initialParts[0] || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(
    (initialParts[1] ? initialParts[1] - 1 : new Date().getMonth())
  );
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [summaryModalVisible, setSummaryModalVisible] = useState(false);

  // Merge workoutHistory + todayWorkoutLog without extra Firestore reads
  const logsByDate = useMemo(() => {
    const map: Record<string, WorkoutDayLog> = {};
    workoutHistory.forEach((log) => {
      if (log.date && (hasLoggedWorkoutSets(log) || log.finished)) {
        map[log.date] = log;
      }
    });
    const todayKey = todayWorkoutLog.date || todayDate;
    if (hasLoggedWorkoutSets(todayWorkoutLog) || todayWorkoutLog.finished) {
      map[todayKey] = { ...todayWorkoutLog, date: todayKey };
    }
    return map;
  }, [workoutHistory, todayWorkoutLog, todayDate]);

  const loggedDates = useMemo(() => new Set(Object.keys(logsByDate)), [logsByDate]);

  const monthWorkoutCount = useMemo(() => {
    const prefix = `${viewYear}-${(viewMonth + 1).toString().padStart(2, '0')}-`;
    return Object.keys(logsByDate).filter((d) => d.startsWith(prefix)).length;
  }, [logsByDate, viewYear, viewMonth]);

  const selectedLog = logsByDate[selectedDate] || null;
  const selectedPreview = useMemo(() => {
    if (!selectedLog) return null;
    return buildSessionSummary(selectedLog, routine, userProfile?.customExercises || []);
  }, [selectedLog, routine, userProfile?.customExercises]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formatTonnage = (kg: number) => {
    const converted = Math.round(convertKgNumberToUnit(kg, weightUnit));
    return `${converted.toLocaleString()} ${weightUnit}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <KineticHeader
        userData={userProfile}
        fallbackName={auth.currentUser?.displayName}
        brandTitle="GoFit"
        onAvatarPress={() => navigation.navigate('Perfil')}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.screenTitle, { color: c.textPrimary }]}>Historial</Text>
          <View style={[styles.monthBadge, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text
              style={[
                styles.monthBadgeText,
                tokens.typography.tabularNums,
                { color: c.textSecondary },
              ]}
            >
              {monthWorkoutCount} {monthWorkoutCount === 1 ? 'sesión' : 'sesiones'} este mes
            </Text>
          </View>
        </View>

        <WorkoutCalendar
          year={viewYear}
          month={viewMonth}
          selectedDate={selectedDate}
          todayDate={todayDate}
          loggedDates={loggedDates}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onSelectDate={setSelectedDate}
        />

        {/* Selected Day Preview Card */}
        {selectedPreview && selectedPreview.totalSets > 0 ? (
          <TouchableOpacity
            style={[styles.previewCard, { backgroundColor: c.surface, borderColor: c.border }]}
            activeOpacity={0.78}
            onPress={() => {
              Haptics.selectionAsync();
              setSummaryModalVisible(true);
            }}
          >
            <View style={styles.previewHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[tokens.typography.sectionLabel, { color: c.accent }]}>
                  {selectedPreview.dateLabel}
                </Text>
                <Text style={[styles.previewTitle, { color: c.textPrimary }]} numberOfLines={1}>
                  {selectedPreview.routineTitle}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textTertiary} />
            </View>

            <View style={styles.previewMetricsRow}>
              <View style={[styles.metricBox, { backgroundColor: c.surfaceElevated }]}>
                <Text style={[styles.metricLabel, { color: c.textTertiary }]}>Series</Text>
                <Text
                  style={[
                    styles.metricValue,
                    tokens.typography.tabularNums,
                    { color: c.textPrimary },
                  ]}
                >
                  {selectedPreview.totalSets}
                </Text>
              </View>

              <View style={[styles.metricBox, { backgroundColor: c.surfaceElevated }]}>
                <Text style={[styles.metricLabel, { color: c.textTertiary }]}>Tonelaje</Text>
                <Text
                  style={[
                    styles.metricValue,
                    tokens.typography.tabularNums,
                    { color: c.accent },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatTonnage(selectedPreview.totalTonnageKg)}
                </Text>
              </View>

              <View style={[styles.metricBox, { backgroundColor: c.surfaceElevated }]}>
                <Text style={[styles.metricLabel, { color: c.textTertiary }]}>Ejercicios</Text>
                <Text
                  style={[
                    styles.metricValue,
                    tokens.typography.tabularNums,
                    { color: c.textPrimary },
                  ]}
                >
                  {selectedPreview.totalExercises}
                </Text>
              </View>
            </View>

            <Text style={[styles.tapHint, { color: c.info }]}>
              Toca para ver el desglose por ejercicio y músculo →
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="calendar-clear-outline" size={24} color={c.textTertiary} />
            <Text style={[styles.emptyText, { color: c.textSecondary }]}>
              Sin entrenamiento registrado este día
            </Text>
          </View>
        )}
      </ScrollView>

      <SessionSummaryModal
        visible={summaryModalVisible}
        workoutLog={selectedLog}
        onClose={() => setSummaryModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 110,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  monthBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  monthBadgeText: { fontSize: 12, fontWeight: '600' },
  previewCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewTitle: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  previewMetricsRow: { flexDirection: 'row', gap: 8 },
  metricBox: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
  },
  metricLabel: { fontSize: 11, fontWeight: '500' },
  metricValue: { fontSize: 15, fontWeight: '700' },
  tapHint: { fontSize: 12, fontWeight: '600' },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 13, fontWeight: '500' },
});
