import React from 'react';
import { View, ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { auth } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import { MainTabParamList } from '../types';
import { useProfileWorkout } from '../hooks/useProfileWorkout';
import KineticHeader from '../components/common/KineticHeader';
import HydrationCard from '../components/common/HydrationCard';
import SetLoggerModal from '../components/modals/SetLoggerModal';
import ProfileOptionsModal from '../components/modals/ProfileOptionsModal';
import SessionSummaryModal from '../components/modals/SessionSummaryModal';
import ProfileGreetingHeader from '../components/profile/ProfileGreetingHeader';
import TodayWorkoutCard from '../components/profile/TodayWorkoutCard';
import WeightControlCard from '../components/profile/WeightControlCard';

export default function ProfileScreen() {
  const { colors: k, tokens } = useTheme();
  const c = tokens.colors;
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const {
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
    activeExercise,
    setsCount,
    reps,
    weights,
    completedSets,
    savingExercise,
    todayPlan,
    tomorrowPlan,
    totalExercisesCount,
    activeExIndex,
    prevWeightDiff,
    stageAnalytics,
    handleSelectAvatar,
    handleUpdateWaterLiters,
    handleUpdateWeightAndGoal,
    openExerciseModal,
    handleSetsCountChange,
    updateRep,
    updateWeight,
    applyPreviousToSet,
    toggleSetCompleted,
    saveExerciseLog,
    getExerciseStatus,
    finishWorkout,
    generateSummary,
  } = useProfileWorkout(k);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator size="large" color={c.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <KineticHeader
        userData={userData}
        fallbackName={auth.currentUser?.displayName}
        brandTitle="GoFit"
        onAvatarPress={() => setProfileModalVisible(true)}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ProfileGreetingHeader
          todayName={todayName}
          today={today}
          streak={userData?.streak || 0}
          displayName={userData?.name || auth.currentUser?.displayName}
        />

        <TodayWorkoutCard
          todayPlan={todayPlan}
          tomorrowName={tomorrowName}
          tomorrowPlan={tomorrowPlan}
          isFinished={Boolean(workoutLog.finished)}
          isLogging={isLogging}
          totalExercisesCount={totalExercisesCount}
          getExerciseStatus={getExerciseStatus}
          generateSummary={generateSummary}
          onToggleLogging={setIsLogging}
          onOpenExerciseModal={openExerciseModal}
          onFinishWorkout={finishWorkout}
          onOpenSessionSummary={() => setSessionSummaryVisible(true)}
          onNavigateRoutine={() => navigation.navigate('Rutina')}
          onNavigateStats={() => navigation.navigate('Estadísticas')}
        />

        <WeightControlCard
          userData={userData}
          prevWeightDiff={prevWeightDiff}
          stageAnalytics={stageAnalytics}
          isWeightInputOpen={isWeightInputOpen}
          tempWeight={tempWeight}
          tempTargetWeight={tempTargetWeight}
          tempMaintainMode={tempMaintainMode}
          savingSettings={savingSettings}
          onToggleInputOpen={() => setIsWeightInputOpen(!isWeightInputOpen)}
          onChangeTempWeight={setTempWeight}
          onChangeTempTargetWeight={setTempTargetWeight}
          onToggleMaintainMode={setTempMaintainMode}
          onSaveWeightAndGoal={handleUpdateWeightAndGoal}
        />

        <HydrationCard
          liters={workoutLog.waterLiters || 0}
          goalLiters={3.0}
          stepMl={250}
          onChangeLiters={handleUpdateWaterLiters}
        />
      </ScrollView>

      <SetLoggerModal
        visible={!!activeExercise}
        activeExercise={activeExercise}
        activeExIndex={activeExIndex}
        totalExercisesCount={totalExercisesCount}
        routineTitle={todayPlan?.title}
        prevExData={activeExercise ? lastWeekLog?.exercises?.[activeExercise.id] : null}
        setsCount={setsCount}
        reps={reps}
        weights={weights}
        completedSets={completedSets}
        savingExercise={savingExercise}
        onUpdateRep={updateRep}
        onUpdateWeight={updateWeight}
        onApplyPreviousToSet={applyPreviousToSet}
        onAddExtraSet={() => handleSetsCountChange(setsCount + 1)}
        onRemoveLastSet={() => handleSetsCountChange(Math.max(1, setsCount - 1))}
        onToggleSetCompleted={toggleSetCompleted}
        onSaveExercise={saveExerciseLog}
      />

      <ProfileOptionsModal
        visible={isProfileModalVisible}
        currentAvatarId={userData?.avatarId}
        saving={savingSettings}
        onClose={() => setProfileModalVisible(false)}
        onSelectAvatar={handleSelectAvatar}
        onLogout={() => {
          setProfileModalVisible(false);
          auth.signOut();
        }}
      />

      <SessionSummaryModal
        visible={isSessionSummaryVisible}
        workoutLog={workoutLog}
        onClose={() => setSessionSummaryVisible(false)}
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
});
