import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { formatSecondsToMMSS } from '../../../utils/weightConversion';

interface RestTimerBarProps {
  restSeconds: number;
  timerRunning: boolean;
  onAdjust: (delta: number) => void;
  onReset: () => void;
  onToggleRunning: () => void;
}

export default function RestTimerBar({
  restSeconds,
  timerRunning,
  onAdjust,
  onReset,
  onToggleRunning,
}: RestTimerBarProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: timerRunning ? c.infoSoft : c.surface,
            borderColor: timerRunning ? c.info : c.border,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.leftTouch}
          onPress={onToggleRunning}
          activeOpacity={0.7}
        >
          <Ionicons
            name={timerRunning ? 'timer' : 'timer-outline'}
            size={15}
            color={timerRunning ? c.info : c.textSecondary}
          />
          <Text style={[styles.label, { color: timerRunning ? c.info : c.textSecondary }]}>
            {timerRunning ? 'Descansando' : 'Descanso'}
          </Text>
          <Text
            style={[
              styles.timeText,
              tokens.typography.tabularNums,
              { color: c.textPrimary },
            ]}
          >
            {formatSecondsToMMSS(restSeconds)}
          </Text>
        </TouchableOpacity>

        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.stepPill, { backgroundColor: c.surfaceElevated }]}
            onPress={() => onAdjust(-15)}
          >
            <Text style={[styles.stepText, { color: c.textSecondary }]}>-15s</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.stepPill, { backgroundColor: c.surfaceElevated }]}
            onPress={() => onAdjust(15)}
          >
            <Text style={[styles.stepText, { color: c.textSecondary }]}>+15s</Text>
          </TouchableOpacity>

          {timerRunning ? (
            <TouchableOpacity
              style={[styles.actionPill, { backgroundColor: c.surfaceElevated }]}
              onPress={onReset}
            >
              <Text style={[styles.actionText, { color: c.info }]}>Saltar</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionPill, { backgroundColor: c.surfaceElevated }]}
              onPress={onToggleRunning}
            >
              <Ionicons name="play" size={11} color={c.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  leftTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  stepText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
