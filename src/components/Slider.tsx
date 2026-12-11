// A slider drawn in JS (no native module): a track, a filled part and a 28-pt thumb inside a 44-pt touch area.
// Drag or tap the track to set a value in steps; screen readers adjust it with swipe up/down ("adjustable").
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Txt, haptic } from './ui';
import { F, R, S, usePalette } from '../theme';

/** The stepped value for a position along a track. Exported for tests. */
export function valueAt(x: number, width: number, min: number, max: number, step: number) {
  if (width <= 0) return min;
  const raw = min + Math.max(0, Math.min(1, x / width)) * (max - min);
  return Math.max(min, Math.min(max, Math.round(raw / step) * step));
}

export function Slider({ value, min, max, step, onChange, label, format }: {
  value: number; min: number; max: number; step: number; onChange: (v: number) => void; label: string; format: (v: number) => string;
}) {
  const p = usePalette();
  const [w, setW] = useState(0);
  // The track's left edge on screen, taken when the finger lands, so moves can use page coordinates.
  const origin = useRef(0), last = useRef(value);
  useEffect(() => { last.current = value; });
  const set = (v: number) => { if (v !== last.current) { last.current = v; haptic.tick(); onChange(v); } };
  const f = (value - min) / (max - min);
  return (
    <View style={{ gap: S.s2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt variant="small" dim>{label}</Txt>
        <Txt variant="small" style={{ fontFamily: F.uiSemi, fontVariant: ['tabular-nums'] }}>{format(value)}</Txt>
      </View>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => set(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
        onLayout={e => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={e => { origin.current = e.nativeEvent.pageX - e.nativeEvent.locationX; set(valueAt(e.nativeEvent.locationX, w, min, max, step)); }}
        onResponderMove={e => set(valueAt(e.nativeEvent.pageX - origin.current, w, min, max, step))}
        style={{ height: 44, justifyContent: 'center' }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: p.raise2 }}>
          <View style={{ width: `${f * 100}%`, height: 6, borderRadius: 3, backgroundColor: p.ink }} />
        </View>
        {w ? <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(w - 28, f * w - 14)), width: 28, height: 28, borderRadius: R.btn,
          backgroundColor: p.raise, borderWidth: 2, borderColor: p.ink, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 }} /> : null}
      </View>
    </View>
  );
}
