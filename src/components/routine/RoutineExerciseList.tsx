import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Exercise } from '../../types';
import { imageMap } from '../../assets/imgs/imageMap';
import catalog from '../../assets/data/catalogo_app.json';

interface RoutineExerciseListProps {
  exercises: Exercise[];
  isEditing: boolean;
  onPreviewExercise: (exercise: Exercise) => void;
  onRemoveExercise: (exerciseId: string) => void;
  onMoveExercise: (index: number, direction: -1 | 1) => void;
  onOpenCatalog: () => void;
}

export default function RoutineExerciseList({
  exercises,
  isEditing,
  onPreviewExercise,
  onRemoveExercise,
  onMoveExercise,
  onOpenCatalog,
}: RoutineExerciseListProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={styles.wrapper}>
      {exercises.map((ex, idx) => (
        <View
          key={`${ex.id}-${idx}`}
          style={[
            styles.exRow,
            idx > 0 && { borderTopWidth: 1, borderTopColor: c.borderSubtle },
          ]}
        >
          <TouchableOpacity
            style={styles.mainTouch}
            activeOpacity={0.7}
            onPress={() => {
              const full = (catalog as Exercise[]).find((item) => item.id === ex.id) || ex;
              onPreviewExercise(full);
            }}
          >
            {imageMap[ex.id as keyof typeof imageMap] ? (
              <Image
                source={imageMap[ex.id as keyof typeof imageMap]}
                style={[styles.thumb, { backgroundColor: c.surfaceElevated }]}
              />
            ) : (
              <View style={[styles.thumb, styles.thumbFallback, { backgroundColor: c.surfaceElevated }]}>
                <Ionicons name="barbell-outline" size={18} color={c.textSecondary} />
              </View>
            )}

            <View style={styles.textCol}>
              <Text style={[styles.exName, { color: c.textPrimary }]} numberOfLines={1}>
                {ex.name}
              </Text>
              <Text style={[styles.exMeta, tokens.typography.tabularNums, { color: c.textTertiary }]}>
                {ex.muscle} · 3 × 8–12
              </Text>
            </View>
          </TouchableOpacity>

          {isEditing ? (
            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: c.surfaceElevated }]}
                disabled={idx === 0}
                onPress={() => onMoveExercise(idx, -1)}
              >
                <Ionicons
                  name="chevron-up"
                  size={15}
                  color={idx === 0 ? c.border : c.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: c.surfaceElevated }]}
                disabled={idx === exercises.length - 1}
                onPress={() => onMoveExercise(idx, 1)}
              >
                <Ionicons
                  name="chevron-down"
                  size={15}
                  color={idx === exercises.length - 1 ? c.border : c.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: c.dangerSoft }]}
                onPress={() => onRemoveExercise(ex.id)}
              >
                <Ionicons name="trash-outline" size={15} color={c.danger} />
              </TouchableOpacity>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={16} color={c.textTertiary} />
          )}
        </View>
      ))}

      <TouchableOpacity
        style={[styles.addBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
        activeOpacity={0.75}
        onPress={onOpenCatalog}
      >
        <Ionicons name="add" size={16} color={c.accent} />
        <Text style={[styles.addBtnText, { color: c.textPrimary }]}>Añadir ejercicio</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 2 },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  mainTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: { width: 40, height: 40, borderRadius: 9 },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  textCol: { flex: 1, gap: 2 },
  exName: { fontSize: 14, fontWeight: '600' },
  exMeta: { fontSize: 12, fontWeight: '500' },
  editActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  addBtnText: { fontSize: 13, fontWeight: '600' },
});
