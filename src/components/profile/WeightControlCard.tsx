import React from 'react';
import { View, Text, TouchableOpacity, TextInput, Switch, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { UserData, WeightStageAnalytics } from '../../types';

interface WeightControlCardProps {
  userData: UserData | null;
  prevWeightDiff: string | null;
  stageAnalytics: WeightStageAnalytics;
  isWeightInputOpen: boolean;
  tempWeight: string;
  tempTargetWeight: string;
  tempMaintainMode: boolean;
  savingSettings: boolean;
  onToggleInputOpen: () => void;
  onChangeTempWeight: (val: string) => void;
  onChangeTempTargetWeight: (val: string) => void;
  onToggleMaintainMode: (val: boolean) => void;
  onSaveWeightAndGoal: () => void;
}

export default function WeightControlCard({
  userData,
  prevWeightDiff,
  stageAnalytics,
  isWeightInputOpen,
  tempWeight,
  tempTargetWeight,
  tempMaintainMode,
  savingSettings,
  onToggleInputOpen,
  onChangeTempWeight,
  onChangeTempTargetWeight,
  onToggleMaintainMode,
  onSaveWeightAndGoal,
}: WeightControlCardProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
            Peso corporal
          </Text>
          <Text style={[styles.subText, { color: c.textSecondary }]}>
            {userData?.lastWeightUpdate
              ? `Actualizado ${new Date(userData.lastWeightUpdate).toLocaleDateString('es-ES')}`
              : 'Registra tu peso actual'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.actionPill, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          activeOpacity={0.75}
          onPress={() => {
            Haptics.selectionAsync();
            onToggleInputOpen();
          }}
        >
          <Ionicons name={isWeightInputOpen ? 'close' : 'add'} size={14} color={c.textPrimary} />
          <Text style={[styles.actionPillText, { color: c.textPrimary }]}>
            {isWeightInputOpen ? 'Cerrar' : 'Actualizar'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.valueRow}>
        <View style={styles.weightDisplay}>
          <Text
            style={[
              styles.bigWeight,
              tokens.typography.tabularNums,
              { color: c.textPrimary },
            ]}
          >
            {userData?.weight || '--'}
          </Text>
          <Text style={[styles.unitLabel, { color: c.textSecondary }]}>kg</Text>
        </View>

        <View style={[styles.trendChip, { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle }]}>
          <Text
            style={[
              styles.trendText,
              tokens.typography.tabularNums,
              { color: c.accent },
            ]}
          >
            {prevWeightDiff !== null
              ? `${parseFloat(prevWeightDiff) > 0 ? '+' : ''}${prevWeightDiff} kg`
              : 'Punto base'}
          </Text>
        </View>
      </View>

      <View style={styles.progressSection}>
        <View style={styles.progressLabels}>
          <Text style={[styles.progressLabel, { color: c.textSecondary }]}>
            {stageAnalytics.leftLabel}
          </Text>
          <Text style={[styles.progressPct, { color: c.accent }]}>
            {stageAnalytics.rightLabel}
          </Text>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: c.surfaceElevated }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${stageAnalytics.progressPct}%`, backgroundColor: c.accent },
            ]}
          />
        </View>
      </View>

      {isWeightInputOpen && (
        <View style={[styles.editorContainer, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
          <View style={styles.inputsRow}>
            <View style={styles.inputCol}>
              <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
                Peso hoy (kg)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  tokens.typography.numberInput,
                  { backgroundColor: c.surface, color: c.textPrimary, borderColor: c.border },
                ]}
                keyboardType="decimal-pad"
                placeholder="75.0"
                placeholderTextColor={c.textTertiary}
                value={tempWeight}
                onChangeText={(val) => onChangeTempWeight(val.replace(/[^0-9.,]/g, ''))}
                maxLength={6}
              />
            </View>

            {!tempMaintainMode && (
              <View style={styles.inputCol}>
                <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
                  Meta (kg)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    tokens.typography.numberInput,
                    { backgroundColor: c.surface, color: c.textPrimary, borderColor: c.border },
                  ]}
                  keyboardType="decimal-pad"
                  placeholder="72.0"
                  placeholderTextColor={c.textTertiary}
                  value={tempTargetWeight}
                  onChangeText={(val) => onChangeTempTargetWeight(val.replace(/[^0-9.,]/g, ''))}
                  maxLength={6}
                />
              </View>
            )}
          </View>

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: c.textSecondary }]}>
              Solo mantener mi peso actual
            </Text>
            <Switch
              value={tempMaintainMode}
              onValueChange={(val) => {
                Haptics.selectionAsync();
                onToggleMaintainMode(val);
                if (val) onChangeTempTargetWeight('');
              }}
              trackColor={{ false: c.border, true: c.accent }}
              thumbColor={tempMaintainMode ? c.accentText : c.textPrimary}
            />
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: c.accent }]}
            activeOpacity={0.85}
            disabled={savingSettings}
            onPress={onSaveWeightAndGoal}
          >
            {savingSettings ? (
              <ActivityIndicator size="small" color={c.accentText} />
            ) : (
              <Text style={[styles.saveBtnText, { color: c.accentText }]}>Guardar peso</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subText: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionPillText: { fontSize: 12, fontWeight: '600' },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weightDisplay: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  bigWeight: { fontSize: 30, fontWeight: '700', letterSpacing: -0.6 },
  unitLabel: { fontSize: 13, fontWeight: '600' },
  trendChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  trendText: { fontSize: 12, fontWeight: '600' },
  progressSection: { gap: 6 },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { fontSize: 12, fontWeight: '500' },
  progressPct: { fontSize: 12, fontWeight: '600' },
  progressTrack: { width: '100%', height: 5, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  editorContainer: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  inputsRow: { flexDirection: 'row', gap: 10 },
  inputCol: { flex: 1, gap: 6 },
  input: {
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: { fontSize: 13, fontWeight: '500' },
  saveBtn: {
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '700' },
});
