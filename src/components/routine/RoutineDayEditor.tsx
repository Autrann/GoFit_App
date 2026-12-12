import React from 'react';
import { View, Text, TextInput, Switch, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { MUSCLE_GROUPS, muscleToImageKey } from '../../constants/appConstants';
import { imageMap } from '../../assets/imgs/imageMap';
import { DayPlan } from '../../types';

interface RoutineDayEditorProps {
  currentPlan: DayPlan;
  onUpdatePlan: (updates: Partial<DayPlan>) => void;
  onToggleMuscle: (muscle: string) => void;
}

export const MuscleChipIcon = ({ muscleName, size = 16 }: { muscleName: string; size?: number }) => {
  const { tokens } = useTheme();
  const src = imageMap[muscleToImageKey[muscleName]];
  return src ? (
    <Image source={src} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <Ionicons name="body-outline" size={size} color={tokens.colors.textTertiary} />
  );
};

export default function RoutineDayEditor({
  currentPlan,
  onUpdatePlan,
  onToggleMuscle,
}: RoutineDayEditorProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={[styles.editBox, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
      <View style={styles.switchRow}>
        <Text style={[styles.rowLabel, { color: c.textPrimary }]}>Día de descanso</Text>
        <Switch
          value={currentPlan.isRest}
          onValueChange={(val) => onUpdatePlan({ isRest: val })}
          trackColor={{ false: c.border, true: c.accent }}
          thumbColor={currentPlan.isRest ? c.accentText : c.textPrimary}
        />
      </View>

      {!currentPlan.isRest && (
        <>
          <View style={[styles.divider, { backgroundColor: c.borderSubtle }]} />

          <View style={styles.fieldGroup}>
            <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
              Nombre de la sesión
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: c.surface, color: c.textPrimary, borderColor: c.border },
              ]}
              placeholder="Ej. Push, Pull, Pierna..."
              placeholderTextColor={c.textTertiary}
              value={currentPlan.title}
              onChangeText={(val) => onUpdatePlan({ title: val })}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
              Grupos musculares
            </Text>
            <View style={styles.chipsWrap}>
              {MUSCLE_GROUPS.map((m) => {
                const active = currentPlan.muscles?.includes(m);
                return (
                  <TouchableOpacity
                    key={m}
                    activeOpacity={0.75}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? c.accentSoft : c.surface,
                        borderColor: active ? c.accentBorder : c.border,
                      },
                    ]}
                    onPress={() => onToggleMuscle(m)}
                  >
                    <MuscleChipIcon muscleName={m} size={15} />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? c.accent : c.textSecondary },
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: c.borderSubtle }]} />

          <View style={styles.switchRow}>
            <Text style={[styles.rowLabel, { color: c.textPrimary }]}>Incluir cardio</Text>
            <Switch
              value={currentPlan.cardio}
              onValueChange={(val) => onUpdatePlan({ cardio: val })}
              trackColor={{ false: c.border, true: c.info }}
              thumbColor={c.textPrimary}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  editBox: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: { fontSize: 14, fontWeight: '500' },
  divider: { height: 1 },
  fieldGroup: { gap: 8 },
  input: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
});
