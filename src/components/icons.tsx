// Ikon
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string; strokeWidth?: number };

const base = (size: number, color: string, strokeWidth: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export function IconHome({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />
    </Svg>
  );
}

export function IconCalendar({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Rect x={4} y={5} width={16} height={15} rx={2} />
      <Path d="M4 10h16M9 3v4M15 3v4" />
    </Svg>
  );
}

export function IconDoc({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M7 3.5h7l4 4V20.5H6V3.5z" />
      <Path d="M9 12h6M9 15.5h6" />
    </Svg>
  );
}

export function IconInbox({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M4 13.5 6.5 5h11L20 13.5V19H4z" />
      <Path d="M4 13.5h4.5l1 2h5l1-2H20" />
    </Svg>
  );
}

export function IconBuilding({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M5 20V4h10v16M15 9h4v11M3 20h18M8 8h4M8 12h4M8 16h4" />
    </Svg>
  );
}

export function IconChart({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" />
    </Svg>
  );
}

export function IconUser({ size = 22, color = '#1C1C1C', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx={12} cy={8.5} r={3.5} />
      <Path d="M5 20c1-3.5 3.8-5.5 7-5.5s6 2 7 5.5" />
    </Svg>
  );
}

export function IconBell({ size = 20, color = '#FFFFFF', strokeWidth = 1.6 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <Path d="M10 20.5a2 2 0 0 0 4 0" />
    </Svg>
  );
}

export function IconSearch({ size = 19, color = '#737373', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx={11} cy={11} r={6.5} />
      <Path d="m16 16 4 4" />
    </Svg>
  );
}

export function IconPlus({ size = 22, color = '#A8282F', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function IconHistory({ size = 22, color = '#A8282F', strokeWidth = 1.7 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <Path d="M4.5 4.5V9H9M12 8v4.5l3 1.8" />
    </Svg>
  );
}

export function IconClock({ size = 18, color = '#8E1B26', strokeWidth = 1.8 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 7.5V12l3 2" />
    </Svg>
  );
}

export function IconCamera({ size = 22, color = '#474747', strokeWidth = 1.6 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <Circle cx={12} cy={13} r={3.2} />
    </Svg>
  );
}

export function IconUpload({ size = 22, color = '#474747', strokeWidth = 1.6 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 15v4.5h15V15" />
    </Svg>
  );
}

export function IconAlert({ size = 16, color = '#8E1B26', strokeWidth = 1.8 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7.5v5.5M12 16.5v.01" />
    </Svg>
  );
}

export function IconCheck({ size = 16, color = '#1F6B43', strokeWidth = 2.2 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function IconChevronDown({ size = 16, color = '#737373', strokeWidth = 2 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function IconBack({ size = 20, color = '#1C1C1C', strokeWidth = 1.8 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M15 5l-7 7 7 7" />
    </Svg>
  );
}

export function IconNext({ size = 18, color = '#1C1C1C', strokeWidth = 1.8 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m9 5 7 7-7 7" />
    </Svg>
  );
}

export function IconClose({ size = 18, color = '#6B6B6B', strokeWidth = 1.8 }: P) {
  return (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function IconNote({ kind, size = 16, color }: { kind: 'ok' | 'wait' | 'no' | 'cancel'; size?: number; color: string }) {
  const d = { ok: 'M5 12.5 9.5 17 19 7.5', wait: 'M12 7v5l3 2', no: 'M7 7l10 10M17 7 7 17', cancel: 'M6 12h12' }[kind];
  return (
    <Svg {...base(size, color, 2)}>
      <Path d={d} />
    </Svg>
  );
}
