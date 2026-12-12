import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Routine } from '../../types';

interface EmptyDayCloneBoxProps {
  activeDay: string;
  daysWithInfo: string[];
  routine: Routine;
  onCopyFromDay: (sourceDay: string) => void;
}

export default function EmptyDayCloneBox({
  activeDay,
  daysWithInfo,
  routine,
  onCopyFromDay,
}: EmptyDayCloneBoxProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  return (
    <View style={[styles.box, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
      <Text style={[styles.title, { color: c.textPrimary }]}>
        {activeDay} sin ejercicios
      </Text>

      {daysWithInfo.length > 0 ? (
        <>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            Clona otro día o agrega ejercicios desde el catálogo:
          </Text>
          <View style={styles.pillsWrap}>
            {daysWithInfo.map((sourceDay) => (
              <TouchableOpacity
                key={sourceDay}
                activeOpacity={0.75}
                style={[styles.copyPill, { backgroundColor: c.surface, borderColor: c.border }]}
                onPress={() => onCopyFromDay(sourceDay)}
              >
                <Ionicons name="copy-outline" size={13} color={c.info} />
                <Text style={[styles.copyText, { color: c.textPrimary }]}>
                  {sourceDay}
                  {routine[sourceDay]?.title ? ` · ${routine[sourceDay].title}` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : (
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Explora el catálogo abajo para armar tu sesión.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  title: { fontSize: 14, fontWeight: '600' },
  subtitle: { fontSize: 12, textAlign: 'center', lineHeight: 17 },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyText: { fontSize: 12, fontWeight: '500' },
});
