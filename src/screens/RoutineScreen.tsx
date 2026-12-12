import React, { useEffect, useRef } from 'react';
import {
  Alert,
  BackHandler,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { auth } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import { MainTabParamList } from '../types';
import { useRoutinePlanner } from '../hooks/useRoutinePlanner';
import KineticHeader from '../components/common/KineticHeader';
import CatalogModal from '../components/modals/CatalogModal';
import ExerciseDetailModal from '../components/modals/ExerciseDetailModal';
import ExerciseSuggestionModal from '../components/modals/ExerciseSuggestionModal';
import RoutineDayTabs from '../components/routine/RoutineDayTabs';
import RoutineDayEditor, { MuscleChipIcon } from '../components/routine/RoutineDayEditor';
import EmptyDayCloneBox from '../components/routine/EmptyDayCloneBox';
import RoutineExerciseList from '../components/routine/RoutineExerciseList';

export default function RoutineScreen() {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const {
    userData,
    routine,
    isDirty,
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
    handleDiscardRoutine,
    handleCopyFromDay,
    updateActiveDay,
    toggleMuscle,
    handleAddExercise,
    handleAddCustomExerciseToDay,
    handleRemoveExercise,
    handleMoveExercise,
  } = useRoutinePlanner();

  const alertVisibleRef = useRef(false);

  const promptUnsavedChanges = (onStay?: () => void) => {
    if (alertVisibleRef.current) return;
    alertVisibleRef.current = true;
    Alert.alert(
      'Cambios sin guardar',
      '¿Quieres guardar los cambios en tu rutina antes de salir?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => {
            alertVisibleRef.current = false;
            onStay?.();
          },
        },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            alertVisibleRef.current = false;
            handleDiscardRoutine();
          },
        },
        {
          text: 'Guardar',
          onPress: () => {
            alertVisibleRef.current = false;
            void handleSaveRoutine();
          },
        },
      ],
      { cancelable: false }
    );
  };

  useEffect(() => {
    const unsubBlur = navigation.addListener('blur', () => {
      if (isDirty) {
        promptUnsavedChanges(() => navigation.navigate('Rutina'));
      }
    });
    return unsubBlur;
  }, [navigation, isDirty]);

  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navigation.isFocused() && isDirty) {
        promptUnsavedChanges();
        return true;
      }
      return false;
    });
    return () => backSub.remove();
  }, [navigation, isDirty]);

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
        onAvatarPress={() => navigation.navigate('Perfil')}
        rightContent={
          <TouchableOpacity
            style={[
              styles.savePill,
              {
                backgroundColor: isDirty || isEditing ? c.accent : c.surface,
                borderColor: isDirty || isEditing ? c.accent : c.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={handleSaveRoutine}
            disabled={saving}
          >
            <Text
              style={[
                styles.savePillText,
                { color: isDirty || isEditing ? c.accentText : c.textSecondary },
              ]}
            >
              {saving ? '...' : 'Guardar'}
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.screenTitle, { color: c.textPrimary }]}>Rutina</Text>
          <Text style={[styles.daysCountText, { color: c.textTertiary }]}>
            {activeDaysCount} días activos / sem
          </Text>
        </View>

        <RoutineDayTabs
          routine={routine}
          activeDay={activeDay}
          onSelectDay={(day) => {
            setActiveDay(day);
            setIsEditing(false);
          }}
        />

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
                {activeDay}
              </Text>
              <Text style={[styles.dayTitle, { color: c.textPrimary }]} numberOfLines={1}>
                {currentPlan.isRest
                  ? 'Día de descanso'
                  : currentPlan.title || 'Sesión sin título'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.editBtn,
                {
                  backgroundColor: isEditing ? c.accentSoft : c.surfaceElevated,
                  borderColor: isEditing ? c.accentBorder : c.border,
                },
              ]}
              activeOpacity={0.75}
              onPress={() => (isEditing ? handleSaveRoutine() : setIsEditing(true))}
            >
              <Ionicons
                name={isEditing ? 'checkmark' : 'create-outline'}
                size={15}
                color={isEditing ? c.accent : c.textSecondary}
              />
              <Text
                style={[
                  styles.editBtnText,
                  { color: isEditing ? c.accent : c.textSecondary },
                ]}
              >
                {isEditing ? 'Listo' : 'Editar'}
              </Text>
            </TouchableOpacity>
          </View>

          {isEditing && (
            <RoutineDayEditor
              currentPlan={currentPlan}
              onUpdatePlan={updateActiveDay}
              onToggleMuscle={toggleMuscle}
            />
          )}

          {currentPlan.isRest ? (
            <View style={styles.restBox}>
              <Ionicons name="moon-outline" size={26} color={c.textTertiary} />
              <Text style={[styles.restText, { color: c.textSecondary }]}>
                Día de recuperación y descanso muscular.
              </Text>
            </View>
          ) : (
            <View style={styles.dayBody}>
              {!isEditing && currentPlan.muscles?.length > 0 && (
                <View style={styles.musclesRow}>
                  {currentPlan.muscles.map((m) => (
                    <View
                      key={m}
                      style={[
                        styles.muscleChip,
                        { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle },
                      ]}
                    >
                      <MuscleChipIcon muscleName={m} size={14} />
                      <Text style={[styles.muscleChipText, { color: c.textSecondary }]}>
                        {m}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.divider, { backgroundColor: c.borderSubtle }]} />

              <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
                Ejercicios ({currentPlan.exercises?.length || 0})
              </Text>

              {isCurrentDayEmpty && (
                <EmptyDayCloneBox
                  activeDay={activeDay}
                  daysWithInfo={daysWithInfo}
                  routine={routine}
                  onCopyFromDay={handleCopyFromDay}
                />
              )}

              <RoutineExerciseList
                exercises={currentPlan.exercises || []}
                isEditing={isEditing}
                onPreviewExercise={setPreviewExercise}
                onRemoveExercise={handleRemoveExercise}
                onMoveExercise={handleMoveExercise}
                onOpenCatalog={() => {
                  if (!isEditing) setIsEditing(true);
                  setCatalogVisible(true);
                }}
              />
            </View>
          )}
        </View>

        {isEditing && (
          <TouchableOpacity
            style={[styles.primarySaveBtn, { backgroundColor: c.accent }]}
            activeOpacity={0.85}
            disabled={saving}
            onPress={handleSaveRoutine}
          >
            {saving ? (
              <ActivityIndicator size="small" color={c.accentText} />
            ) : (
              <Text style={[styles.primarySaveText, { color: c.accentText }]}>
                Guardar cambios de {activeDay}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>

      <CatalogModal
        visible={isCatalogVisible}
        currentDayExercises={currentPlan.exercises || []}
        userCustomExercises={userCustomExercises}
        onClose={() => setCatalogVisible(false)}
        onSelectExercise={setPreviewExercise}
        onOpenMissingExerciseModal={() => {
          setCatalogVisible(false);
          setTimeout(() => setSuggestionVisible(true), 250);
        }}
      />

      <ExerciseDetailModal
        exercise={previewExercise}
        activeDay={activeDay}
        isInRoutine={!!currentPlan.exercises?.some((e) => e.id === previewExercise?.id)}
        onClose={() => setPreviewExercise(null)}
        onAdd={handleAddExercise}
        onRemove={handleRemoveExercise}
      />

      <ExerciseSuggestionModal
        visible={isSuggestionVisible}
        activeDay={activeDay}
        existingCustomExercises={userCustomExercises}
        onClose={() => setSuggestionVisible(false)}
        onAddCustomExerciseToDay={handleAddCustomExerciseToDay}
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
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  screenTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  daysCountText: { fontSize: 12, fontWeight: '500' },
  savePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  savePillText: { fontSize: 12, fontWeight: '700' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dayTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  editBtnText: { fontSize: 12, fontWeight: '600' },
  restBox: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  restText: { fontSize: 13, textAlign: 'center' },
  dayBody: { gap: 10 },
  musclesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muscleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  muscleChipText: { fontSize: 11, fontWeight: '600' },
  divider: { height: 1 },
  primarySaveBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primarySaveText: { fontSize: 14, fontWeight: '700' },
});
