import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export type StrokePath = string;

type Props = {
  width: number;
  height: number;
  strokeColor?: string;
  strokeWidth?: number;
  paths: StrokePath[];
  onChangePaths: (next: StrokePath[]) => void;
  mirrorX?: boolean;
};

function pointsToPath(points: { x: number; y: number }[]): StrokePath | null {
  if (points.length < 2) return null;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }
  return d;
}

export function DrawingPad({
  width,
  height,
  strokeColor = '#C0262F',
  strokeWidth = 2.5,
  paths,
  onChangePaths,
  mirrorX,
}: Props) {
  const currentPts = useRef<{ x: number; y: number }[]>([]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          const { locationX, locationY } = e.nativeEvent;
          const x = mirrorX ? width - locationX : locationX;
          currentPts.current = [{ x, y: locationY }];
        },
        onPanResponderMove: (e) => {
          const { locationX, locationY } = e.nativeEvent;
          const x = mirrorX ? width - locationX : locationX;
          currentPts.current.push({ x, y: locationY });
        },
        onPanResponderRelease: () => {
          const d = pointsToPath(currentPts.current);
          currentPts.current = [];
          if (d) onChangePaths([...paths, d]);
        },
      }),
    [paths, onChangePaths, width, mirrorX],
  );

  return (
    <View style={[styles.wrap, { width, height }]} {...pan.panHandlers}>
      <Svg width={width} height={height}>
        {paths.map((d, i) => (
          <Path
            // eslint-disable-next-line react/no-array-index-key
            key={i}
            d={d}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: 'transparent' },
});
