import React from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { DAYS_FROM_MONDAY } from '../../constants/appConstants';
import { Routine } from '../../types';

interface RoutineDayTabsProps {
  routine: Routine;
  activeDay: string;
  onSelectDay: (day: string) => void;
}

export default function RoutineDayTabs({
  routine,
  activeDay,
  onSelectDay,
}: RoutineDayTabsProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {DAYS_FROM_MONDAY.map((day) => {
        const isSelected = activeDay === day;
        const dPlan = routine[day];
        const hasEx = !dPlan?.isRest && (dPlan?.exercises?.length || 0) > 0;

        return (
          <TouchableOpacity
            key={day}
            activeOpacity={0.75}
            style={[
              styles.dayTab,
              {
                backgroundColor: isSelected ? c.accent : c.surface,
                borderColor: isSelected ? c.accent : c.border,
              },
            ]}
            onPress={() => {
              Haptics.selectionAsync();
              onSelectDay(day);
            }}
          >
            <Text
              style={[
                styles.dayLabel,
                { color: isSelected ? c.accentText : c.textSecondary },
              ]}
            >
              {day.slice(0, 3)}
            </Text>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isSelected
                    ? c.accentText
                    : hasEx
                    ? c.accent
                    : 'transparent',
                },
              ]}
            />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  dayTab: {
    minWidth: 50,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
  },
  dayLabel: { fontSize: 12, fontWeight: '600' },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
