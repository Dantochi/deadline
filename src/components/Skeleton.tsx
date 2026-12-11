// Loading placeholders: grey shapes where content is coming, gently pulsing (Citi Bike, Airbnb, Google on Mobbin).
// Still when Reduce motion is on. Decorative, so hidden from screen readers; the caller labels the loading state.
import { useEffect, useState } from 'react';
import { Animated, View, type DimensionValue } from 'react-native';
import { useReduceMotion } from './Motion';
import { R, S, usePalette } from '../theme';

export function useShimmer() {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce) { v.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduce, v]);
  return v;
}

export function Bone({ w = '100%', h = 14, r = R.xs, style }: { w?: DimensionValue; h?: number; r?: number; style?: object }) {
  const p = usePalette();
  return <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: p.raise2 }, style]} />;
}

/** A few list rows: a square, two lines and a short tag on the right. */
export function SkeletonRows({ n = 3, label = 'Loading' }: { n?: number; label?: string }) {
  const o = useShimmer();
  return (
    <Animated.View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" style={{ opacity: o, gap: S.s4, paddingVertical: S.s2 }}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3 }}>
          <Bone w={40} h={40} r={R.btn} />
          <View style={{ flex: 1, gap: S.s2 }}><Bone w={`${70 - i * 12}%`} h={14} /><Bone w="45%" h={10} /></View>
          <Bone w={48} h={20} r={R.xs} />
        </View>
      ))}
    </Animated.View>
  );
}

/** A card-shaped block with a title line and two text lines. */
export function SkeletonCard({ label = 'Loading' }: { label?: string }) {
  const o = useShimmer();
  return (
    <Animated.View accessible accessibilityLabel={label} style={{ opacity: o, gap: S.s3, padding: S.s4, borderRadius: R.md, borderWidth: 1, borderColor: 'transparent' }}>
      <Bone w="55%" h={18} /><Bone w="90%" /><Bone w="70%" /><Bone w="100%" h={48} r={R.btn} style={{ marginTop: S.s2 }} />
    </Animated.View>
  );
}
