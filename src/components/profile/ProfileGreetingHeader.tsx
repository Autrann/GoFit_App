import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { getFirstName } from '../../constants/appConstants';

interface ProfileGreetingHeaderProps {
  todayName: string;
  today: Date;
  streak: number;
  displayName?: string | null;
}

export default function ProfileGreetingHeader({
  todayName,
  today,
  streak,
  displayName,
}: ProfileGreetingHeaderProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={[styles.dateText, { color: c.textTertiary }]}>
          {todayName}, {today.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}
        </Text>

        <View style={[styles.streakPill, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text
            style={[
              styles.streakText,
              tokens.typography.tabularNums,
              { color: c.accent },
            ]}
          >
            🔥 {streak}d racha
          </Text>
        </View>
      </View>

      <Text style={[styles.greeting, { color: c.textPrimary }]}>
        Hola, {getFirstName(displayName)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: { fontSize: 12, fontWeight: '500', textTransform: 'capitalize' },
  streakPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  streakText: { fontSize: 12, fontWeight: '600' },
  greeting: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
});
