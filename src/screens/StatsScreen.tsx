import React from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

import { auth } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import { useGoFitStore } from '../store/useGoFitStore';
import { MainTabParamList } from '../types';
import { useStatsData } from '../hooks/useStatsData';
import KineticHeader from '../components/common/KineticHeader';
import ExerciseStatsModal from '../components/modals/ExerciseStatsModal';
import PRLogModal from '../components/modals/PRLogModal';
import ExerciseProgressSection from '../components/stats/ExerciseProgressSection';
import PersonalRecordsCard from '../components/stats/PersonalRecordsCard';
import BodyWeightChartCard from '../components/stats/BodyWeightChartCard';

export default function StatsScreen() {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const weightUnit = useGoFitStore((s) => s.weightUnit);
  const toggleWeightUnit = useGoFitStore((s) => s.toggleWeightUnit);

  const {
    loading,
    userData,
    weightHistory,
    weeklyData,
    timeframe,
    setTimeframe,
    routineExercises,
    selectedExerciseId,
    setSelectedExerciseId,
    isExerciseModalVisible,
    setExerciseModalVisible,
    isPRModalVisible,
    setPRModalVisible,
    prInitialExercise,
    setPrInitialExercise,
    realWeightStats,
    latestWeightVal,
    targetWeightVal,
    selectedExHistory,
    customPRsMap,
    customPRsList,
  } = useStatsData();

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator size="large" color={c.accent} />
      </View>
    );
  }

  const trainedThisWeek = weeklyData.filter((d) => d.trained).length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <KineticHeader
        userData={userData}
        fallbackName={auth.currentUser?.displayName}
        brandTitle="GoFit"
        onAvatarPress={() => navigation.navigate('Perfil')}
        rightContent={
          <TouchableOpacity
            style={[styles.unitToggle, { backgroundColor: c.surface, borderColor: c.border }]}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleWeightUnit();
            }}
          >
            <Text style={[styles.unitToggleText, { color: c.textPrimary }]}>
              {weightUnit.toUpperCase()}
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Screen Header + Compact Consistency Summary */}
        <View style={styles.titleRow}>
          <Text style={[styles.screenTitle, { color: c.textPrimary }]}>Progreso</Text>
          <View
            style={[
              styles.consistencyPill,
              { backgroundColor: c.surface, borderColor: c.border },
            ]}
          >
            <Text
              style={[
                styles.consistencyText,
                tokens.typography.tabularNums,
                { color: c.textSecondary },
              ]}
            >
              🔥 {userData?.streak || 0}d · {trainedThisWeek}/7 sem
            </Text>
          </View>
        </View>

        {/* Primary Focus: Exercise Progressive Overload */}
        <ExerciseProgressSection
          routineExercises={routineExercises}
          selectedExerciseId={selectedExerciseId}
          selectedExHistory={selectedExHistory}
          weightUnit={weightUnit}
          onSelectExercise={setSelectedExerciseId}
          onOpenFullHistory={() => setExerciseModalVisible(true)}
        />

        {/* Body Weight Trend */}
        <BodyWeightChartCard
          timeframe={timeframe}
          realWeightStats={realWeightStats}
          latestWeightVal={latestWeightVal}
          targetWeightVal={targetWeightVal}
          weightHistory={weightHistory}
          weightUnit={weightUnit}
          onChangeTimeframe={setTimeframe}
        />

        {/* Personal Records */}
        <PersonalRecordsCard
          customPRsList={customPRsList}
          weightUnit={weightUnit}
          onOpenNewPR={() => {
            setPrInitialExercise(null);
            setPRModalVisible(true);
          }}
          onEditPR={(exercise) => {
            setPrInitialExercise(exercise);
            setPRModalVisible(true);
          }}
        />
      </ScrollView>

      <ExerciseStatsModal
        visible={isExerciseModalVisible}
        routineExercises={routineExercises}
        selectedExerciseId={selectedExerciseId}
        exerciseHistory={selectedExHistory}
        onClose={() => setExerciseModalVisible(false)}
        onSelectExercise={setSelectedExerciseId}
      />

      <PRLogModal
        visible={isPRModalVisible}
        existingPRs={customPRsMap}
        initialExercise={prInitialExercise}
        onClose={() => setPRModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  consistencyPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  consistencyText: { fontSize: 12, fontWeight: '600' },
  unitToggle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  unitToggleText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
});
