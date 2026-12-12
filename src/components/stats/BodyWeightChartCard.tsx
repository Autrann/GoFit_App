import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, Dimensions, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { TimeframeOption, WeightChartData, WeightEntry, WeightUnit } from '../../types';
import { convertKgNumberToUnit } from '../../utils/weightConversion';

const { width } = Dimensions.get('window');

interface BodyWeightChartCardProps {
  timeframe: TimeframeOption;
  realWeightStats: WeightChartData;
  latestWeightVal: number | null;
  targetWeightVal: number | null;
  weightHistory: WeightEntry[];
  weightUnit: WeightUnit;
  onChangeTimeframe: (tf: TimeframeOption) => void;
}

export default function BodyWeightChartCard({
  timeframe,
  realWeightStats,
  latestWeightVal,
  targetWeightVal,
  weightHistory,
  weightUnit,
  onChangeTimeframe,
}: BodyWeightChartCardProps) {
  const { tokens } = useTheme();
  const c = tokens.colors;

  // Compute 30-day change specifically for the scannable header badge
  const thirtyDayDiff = useMemo(() => {
    if (weightHistory.length < 2) return null;
    const latest = weightHistory[weightHistory.length - 1];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    const inWindow = weightHistory.filter((w) => w.date >= cutoffStr);
    const baseline = inWindow.length >= 2 ? inWindow[0] : weightHistory[0];
    return parseFloat((latest.weight - baseline.weight).toFixed(1));
  }, [weightHistory]);

  const displayLatest =
    latestWeightVal !== null ? convertKgNumberToUnit(latestWeightVal, weightUnit) : null;
  const displayTarget =
    targetWeightVal !== null ? convertKgNumberToUnit(targetWeightVal, weightUnit) : null;
  const displayDiff =
    thirtyDayDiff !== null ? convertKgNumberToUnit(thirtyDayDiff, weightUnit) : null;

  const convertedChartValues = useMemo(
    () => realWeightStats.data.map((w) => convertKgNumberToUnit(w, weightUnit)),
    [realWeightStats.data, weightUnit]
  );

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[tokens.typography.sectionLabel, { color: c.textTertiary }]}>
            Peso corporal
          </Text>
          {displayLatest !== null && (
            <View style={styles.weightRow}>
              <Text
                style={[
                  styles.bigWeight,
                  tokens.typography.tabularNums,
                  { color: c.textPrimary },
                ]}
              >
                {displayLatest.toFixed(1)}
              </Text>
              <Text style={[styles.unitLabel, { color: c.textSecondary }]}>{weightUnit}</Text>
            </View>
          )}
        </View>

        <View style={styles.rightCol}>
          {displayDiff !== null && (
            <View
              style={[
                styles.diffBadge,
                {
                  backgroundColor: c.surfaceElevated,
                  borderColor: c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.diffText,
                  tokens.typography.tabularNums,
                  { color: displayDiff === 0 ? c.textSecondary : c.accent },
                ]}
              >
                {displayDiff > 0 ? `+${displayDiff}` : displayDiff} {weightUnit} (30d)
              </Text>
            </View>
          )}
          <Text style={[styles.metaCaption, { color: c.textTertiary }]}>
            {displayTarget ? `Meta: ${displayTarget.toFixed(1)} ${weightUnit}` : 'Mantenimiento'}
          </Text>
        </View>
      </View>

      {/* Clean timeframe selector */}
      <View style={[styles.tfRow, { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle }]}>
        {(['1S', '1M', '3M', '1A'] as const).map((tf) => {
          const active = timeframe === tf;
          return (
            <TouchableOpacity
              key={tf}
              style={[styles.tfBtn, active && { backgroundColor: c.surface, borderColor: c.border }]}
              onPress={() => {
                Haptics.selectionAsync();
                onChangeTimeframe(tf);
              }}
            >
              <Text
                style={[
                  styles.tfText,
                  { color: active ? c.textPrimary : c.textTertiary },
                ]}
              >
                {tf}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {realWeightStats.hasData && convertedChartValues.length > 0 ? (
        <View style={styles.chartWrap}>
          <LineChart
            data={{
              labels: realWeightStats.labels,
              datasets: [{ data: convertedChartValues, strokeWidth: 2 }],
            }}
            width={width - 56}
            height={155}
            yAxisSuffix={` ${weightUnit}`}
            withVerticalLines={false}
            withOuterLines={false}
            segments={4}
            chartConfig={{
              backgroundColor: c.surface,
              backgroundGradientFrom: c.surface,
              backgroundGradientTo: c.surface,
              decimalPlaces: 1,
              color: () => c.info,
              labelColor: () => c.textTertiary,
              propsForDots: {
                r: '3.5',
                strokeWidth: '1.5',
                stroke: c.surface,
                fill: c.info,
              },
              propsForBackgroundLines: {
                strokeWidth: 0.75,
                stroke: c.border,
              },
              propsForLabels: {
                fontSize: 10,
              },
            }}
            bezier
            style={styles.chart}
          />
        </View>
      ) : (
        <Text style={[tokens.typography.caption, { color: c.textSecondary }]}>
          Registra tu peso en la pestaña Entrenar para ver tu tendencia.
        </Text>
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
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 4,
  },
  bigWeight: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  unitLabel: { fontSize: 13, fontWeight: '600' },
  rightCol: { alignItems: 'flex-end', gap: 6 },
  diffBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  diffText: { fontSize: 12, fontWeight: '600' },
  metaCaption: { fontSize: 11, fontWeight: '500' },
  tfRow: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  tfBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tfText: { fontSize: 12, fontWeight: '600' },
  chartWrap: { alignItems: 'center', marginTop: 2 },
  chart: { borderRadius: 10, marginLeft: -12 },
});
