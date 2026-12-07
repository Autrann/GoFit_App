import React from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../../context/ThemeContext';

interface SetRowProps {
  setIndex: number;
  isCompleted: boolean;
  prevWeightLabel: string;
  prevRepsLabel: string;
  weightUnit: 'kg' | 'lbs';
  weightValue: string;
  repValue: string;
  onWeightChange: (val: string) => void;
  onWeightBlur: () => void;
  onRepChange: (val: string) => void;
  onApplyPrevious: () => void;
  onToggleComplete: () => void;
}

export default function SetRow({
  setIndex,
  isCompleted,
  prevWeightLabel,
  prevRepsLabel,
  weightUnit,
  weightValue,
  repValue,
  onWeightChange,
  onWeightBlur,
  onRepChange,
  onApplyPrevious,
  onToggleComplete,
}: SetRowProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  const hasPrev = Boolean(prevWeightLabel || prevRepsLabel);
  const prevDisplay = hasPrev
    ? `${prevWeightLabel || '0'}${weightUnit} × ${prevRepsLabel || '0'}`
    : '—';

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: isCompleted ? c.accentSoft : c.surface,
          borderColor: isCompleted ? c.accentBorder : c.borderSubtle,
        },
      ]}
    >
      {/* 1. Set # */}
      <View style={styles.colSet}>
        <View
          style={[
            styles.setNumberBadge,
            {
              backgroundColor: isCompleted ? c.accent : c.surfaceElevated,
            },
          ]}
        >
          <Text
            style={[
              styles.setNumberText,
              tokens.typography.tabularNums,
              { color: isCompleted ? c.accentText : c.textSecondary },
            ]}
          >
            {setIndex + 1}
          </Text>
        </View>
      </View>

      {/* 2. Previous */}
      <TouchableOpacity
        style={styles.colPrev}
        disabled={!hasPrev}
        activeOpacity={0.6}
        onPress={() => {
          Haptics.selectionAsync();
          onApplyPrevious();
        }}
      >
        <Text
          style={[
            styles.prevText,
            tokens.typography.tabularNums,
            { color: hasPrev ? c.textSecondary : c.textTertiary },
          ]}
          numberOfLines={1}
        >
          {prevDisplay}
        </Text>
      </TouchableOpacity>

      {/* 3. Weight input (raw string, no selectTextOnFocus, placeholder="0") */}
      <View style={styles.colInput}>
        <TextInput
          style={[
            styles.input,
            tokens.typography.numberInput,
            {
              backgroundColor: c.surfaceElevated,
              color: c.textPrimary,
              borderColor: isCompleted ? c.accentBorder : c.border,
            },
          ]}
          keyboardType="decimal-pad"
          value={weightValue}
          onChangeText={onWeightChange}
          onBlur={onWeightBlur}
          placeholder={prevWeightLabel || '0'}
          placeholderTextColor={c.textTertiary}
          maxLength={7}
        />
      </View>

      {/* 4. Reps input */}
      <View style={styles.colInput}>
        <TextInput
          style={[
            styles.input,
            tokens.typography.numberInput,
            {
              backgroundColor: c.surfaceElevated,
              color: c.textPrimary,
              borderColor: isCompleted ? c.accentBorder : c.border,
            },
          ]}
          keyboardType="numeric"
          value={repValue}
          onChangeText={(val) => onRepChange(val.replace(/[^0-9]/g, ''))}
          placeholder={prevRepsLabel || '10'}
          placeholderTextColor={c.textTertiary}
          maxLength={3}
        />
      </View>

      {/* 5. Check button */}
      <View style={styles.colCheck}>
        <TouchableOpacity
          style={[
            styles.checkBtn,
            {
              backgroundColor: isCompleted ? c.accent : c.surfaceElevated,
              borderColor: isCompleted ? c.accent : c.border,
            },
          ]}
          onPress={onToggleComplete}
          activeOpacity={0.7}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
        >
          <Ionicons
            name="checkmark"
            size={18}
            color={isCompleted ? c.accentText : c.textTertiary}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  colSet: {
    width: 34,
    alignItems: 'flex-start',
  },
  setNumberBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumberText: {
    fontSize: 12,
    fontWeight: '700',
  },
  colPrev: {
    flex: 1.25,
    paddingRight: 6,
  },
  prevText: {
    fontSize: 12,
    fontWeight: '500',
  },
  colInput: {
    flex: 1,
    paddingHorizontal: 4,
  },
  input: {
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    textAlign: 'center',
    paddingVertical: 0,
    paddingHorizontal: 6,
  },
  colCheck: {
    width: 42,
    alignItems: 'flex-end',
  },
  checkBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
