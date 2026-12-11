import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';

import { buildGraphGeometry } from '@/models/graphGeometry';
import type { AnglePoint } from '@/models/types';

/** Colours of the two lines, also used in the legend. */
const ALGORITHM_1_COLOR = '#D97706';
const ALGORITHM_2_COLOR = '#1D4ED8';

const GRAPH_HEIGHT = 200;
/** Room for the angle labels on the left and the time labels below. */
const MARGIN = { left: 36, right: 8, top: 8, bottom: 22 };

interface AngleGraphProps {
  /** Recorded angles, in time order. */
  points: readonly AnglePoint[];
  /** Start of the measurement; the time axis counts from here. */
  startedAtMs: number;
}

/**
 * Line chart of algorithm 1 and algorithm 2 over time (W-07), drawn with react-native-svg.
 * The coordinate maths is in models/graphGeometry.ts (tested); this component only
 * measures its width and draws the result.
 */
export function AngleGraph({ points, startedAtMs }: AngleGraphProps) {
  const [width, setWidth] = useState(0);

  const plotSize = {
    width: Math.max(0, width - MARGIN.left - MARGIN.right),
    height: GRAPH_HEIGHT - MARGIN.top - MARGIN.bottom,
  };
  const geometry = buildGraphGeometry(points, startedAtMs, plotSize);

  return (
    <View
      style={styles.container}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Graph of both algorithms' elevation angle over time"
    >
      {width > 0 && (
        <Svg width={width} height={GRAPH_HEIGHT}>
          <G x={MARGIN.left} y={MARGIN.top}>
            {geometry.angleTicks.map((tick) => (
              <G key={tick.degrees}>
                <Line x1={0} x2={plotSize.width} y1={tick.y} y2={tick.y} stroke="#E5E7EB" strokeWidth={1} />
                <SvgText x={-6} y={tick.y + 4} fontSize={11} fill="#6B7280" textAnchor="end">
                  {`${tick.degrees}°`}
                </SvgText>
              </G>
            ))}
            <SvgText x={0} y={plotSize.height + 16} fontSize={11} fill="#6B7280" textAnchor="start">
              0 s
            </SvgText>
            <SvgText x={plotSize.width} y={plotSize.height + 16} fontSize={11} fill="#6B7280" textAnchor="end">
              {`${geometry.maxSeconds.toFixed(1)} s`}
            </SvgText>
            <Path d={geometry.algorithm1Path} stroke={ALGORITHM_1_COLOR} strokeWidth={2} fill="none" />
            <Path d={geometry.algorithm2Path} stroke={ALGORITHM_2_COLOR} strokeWidth={2} fill="none" />
          </G>
        </Svg>
      )}
      <View style={styles.legend}>
        <LegendItem color={ALGORITHM_1_COLOR} label="Algorithm 1 · accelerometer + EWMA" />
        <LegendItem color={ALGORITHM_2_COLOR} label="Algorithm 2 · complementary filter" />
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 8,
  },
  legend: {
    gap: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 16,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 13,
    color: '#374151',
  },
});
