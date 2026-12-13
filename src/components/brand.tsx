// Logo SI-RUANG
import { Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { F } from '@/theme';

export function BrandMark({ color = '#FFFFFF', size = 26, withName = true }: { color?: string; size?: number; withName?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
        <Rect x={0.75} y={0.75} width={24.5} height={24.5} rx={6} stroke={color} strokeWidth={1.5} />
        <Path d="M.75 13H13V25.25M13 13 25.25 .75" stroke={color} strokeWidth={1.5} />
      </Svg>
      {withName ? <Text style={{ color, fontFamily: F.semibold, fontSize: 15, letterSpacing: 1.8 }}>SI-RUANG</Text> : null}
    </View>
  );
}
