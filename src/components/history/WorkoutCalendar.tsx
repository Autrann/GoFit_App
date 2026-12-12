import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

interface WorkoutCalendarProps {
  year: number;
  month: number; // 0-indexed (0 = Jan, 11 = Dec)
  selectedDate: string;
  todayDate: string;
  loggedDates: Set<string>;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateStr: string) => void;
}

const pad2 = (n: number) => n.toString().padStart(2, '0');

export default function WorkoutCalendar({
  year,
  month,
  selectedDate,
  todayDate,
  loggedDates,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: WorkoutCalendarProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  const cells = useMemo(() => {
    const firstDayJs = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const mondayOffset = (firstDayJs + 6) % 7; // 0=Mon..6=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const result: Array<{ key: string; day: number | null; dateStr: string | null }> = [];
    for (let i = 0; i < mondayOffset; i++) {
      result.push({ key: `empty-start-${i}`, day: null, dateStr: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      result.push({ key: dateStr, day, dateStr });
    }
    while (result.length % 7 !== 0) {
      result.push({ key: `empty-end-${result.length}`, day: null, dateStr: null });
    }
    return result;
  }, [year, month]);

  const rows = useMemo(() => {
    const chunked: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      chunked.push(cells.slice(i, i + 7));
    }
    return chunked;
  }, [cells]);

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      {/* Month Navigation Header */}
      <View style={styles.monthHeader}>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          activeOpacity={0.7}
          onPress={() => {
            Haptics.selectionAsync();
            onPrevMonth();
          }}
        >
          <Ionicons name="chevron-back" size={16} color={c.textPrimary} />
        </TouchableOpacity>

        <Text style={[styles.monthTitle, { color: c.textPrimary }]}>
          {MONTH_NAMES[month]} {year}
        </Text>

        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          activeOpacity={0.7}
          onPress={() => {
            Haptics.selectionAsync();
            onNextMonth();
          }}
        >
          <Ionicons name="chevron-forward" size={16} color={c.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Weekday Labels */}
      <View style={styles.weekRow}>
        {WEEKDAYS.map((wd) => (
          <View key={wd} style={styles.cellWrap}>
            <Text style={[styles.weekdayText, { color: c.textTertiary }]}>{wd}</Text>
          </View>
        ))}
      </View>

      {/* Day Grid */}
      <View style={styles.grid}>
        {rows.map((row, rIdx) => (
          <View key={`row-${rIdx}`} style={styles.weekRow}>
            {row.map((cell) => {
              if (!cell.day || !cell.dateStr) {
                return <View key={cell.key} style={styles.cellWrap} />;
              }

              const dateStr = cell.dateStr;
              const isSelected = selectedDate === dateStr;
              const isToday = todayDate === dateStr;
              const hasWorkout = loggedDates.has(dateStr);

              return (
                <View key={cell.key} style={styles.cellWrap}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={[
                      styles.dayCell,
                      hasWorkout && !isSelected && { backgroundColor: c.accentSoft },
                      isToday && !isSelected && { borderWidth: 1, borderColor: c.info },
                      isSelected && { backgroundColor: c.accent },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      onSelectDate(dateStr);
                    }}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        tokens.typography.tabularNums,
                        {
                          color: isSelected
                            ? c.accentText
                            : hasWorkout
                            ? c.textPrimary
                            : c.textSecondary,
                          fontWeight: isSelected || hasWorkout || isToday ? '700' : '500',
                        },
                      ]}
                    >
                      {cell.day}
                    </Text>

                    <View
                      style={[
                        styles.workoutDot,
                        {
                          backgroundColor: hasWorkout
                            ? isSelected
                              ? c.accentText
                              : c.accent
                            : 'transparent',
                        },
                      ]}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ))}
      </View>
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
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  weekRow: { flexDirection: 'row', alignItems: 'center' },
  cellWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  weekdayText: { fontSize: 11, fontWeight: '600' },
  grid: { gap: 4 },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayNum: { fontSize: 13 },
  workoutDot: { width: 4, height: 4, borderRadius: 2 },
});
