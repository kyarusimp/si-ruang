// Warna, ukuran, dan font
import type { BookingStatus } from '@/data/types';

export const C = {
  bg: '#F4F4F4',
  surface: '#FFFFFF',
  sunken: '#F4F4F4',
  subtle: '#F7F7F7',
  ink: '#1C1C1C',
  ink2: '#474747',
  ink3: '#6B6B6B',
  muted: '#737373',
  faint: '#9E9E9E',
  line: '#F0F0F0',
  divider: '#EBEBEB',
  lineStrong: '#DEDEDE',
  dashed: '#CCCCCC',

  brand: '#A8282F',
  brandPressed: '#8E1B26',
  brandSoft: '#FDECEC',
  brandTint: '#F4D6D6',
  brandBorder: '#E7B2B2',
  brandWash: '#FFF7F7',

  ok: '#1F6B43',
  okSoft: '#E4F2E9',
  okDot: '#2E8B57',
  warn: '#7A5200',
  warnSoft: '#FFF4D6',
  warnDot: '#E0A100',
  bad: '#A11D2A',
  badSoft: '#FBE5E5',
  badInk: '#8E1B26',
  error: '#B42318',
  mute: '#5E5E5E',
  muteSoft: '#EEEEEE',
  bell: '#FFD66B',

  scrim: 'rgba(0,0,0,0.4)',
} as const;

export const F = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
} as const;

export const R = { badge: 6, input: 10, button: 12, card: 14, sheet: 20, pill: 999 } as const;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, page: 16 } as const;

export const STATUS: Record<BookingStatus, { label: string; fg: string; bg: string }> = {
  menunggu: { label: 'Menunggu Persetujuan', fg: C.warn, bg: C.warnSoft },
  disetujui: { label: 'Disetujui', fg: C.ok, bg: C.okSoft },
  ditolak: { label: 'Ditolak', fg: C.bad, bg: C.badSoft },
  dibatalkan: { label: 'Dibatalkan', fg: C.mute, bg: C.muteSoft },
};

export const chip = (on: boolean) =>
  on
    ? { backgroundColor: C.brandSoft, borderColor: C.brandBorder, color: C.brand }
    : { backgroundColor: C.surface, borderColor: C.lineStrong, color: C.ink2 };
