// Komponen dasar: teks, tombol, kolom isian, lembar bawah
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, useId, useState, type ComponentType, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Easing,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';

import { useStore } from '@/data/store';
import type { BookingStatus, Room } from '@/data/types';
import { C, chip, F, R, S, STATUS } from '@/theme';

const VARIANTS = {
  display: { fontFamily: F.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.36 },
  title: { fontFamily: F.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.33 },
  h2: { fontFamily: F.semibold, fontSize: 19, lineHeight: 25 },
  h3: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: F.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: F.regular, fontSize: 15, lineHeight: 21 },
  text: { fontFamily: F.regular, fontSize: 14, lineHeight: 20 },
  textStrong: { fontFamily: F.semibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: F.regular, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: F.semibold, fontSize: 13, lineHeight: 18 },
  tiny: { fontFamily: F.regular, fontSize: 12, lineHeight: 16 },
  tinyStrong: { fontFamily: F.semibold, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof VARIANTS;

export function T({
  v = 'body',
  color = C.ink,
  style,
  children,
  numberOfLines,
  center,
  tabular,
}: {
  v?: TextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  center?: boolean;
  tabular?: boolean;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[VARIANTS[v], { color }, center && { textAlign: 'center' }, tabular && { fontVariant: ['tabular-nums'] }, style]}>
      {children}
    </Text>
  );
}

export function Screen({
  children,
  scroll = true,
  footer,
  header,
  padded = true,
  bg = C.bg,
  headerBg,
  contentStyle,
  tabScreen,
  noTopInset,
  lightStatus,
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  header?: ReactNode;
  padded?: boolean;
  bg?: string;
  headerBg?: string;
  contentStyle?: StyleProp<ViewStyle>;
  tabScreen?: boolean;
  noTopInset?: boolean;
  lightStatus?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { online, refresh } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const body = [padded && { paddingHorizontal: S.page }, contentStyle];
  const pull =
    online && tabScreen ? (
      <RefreshControl
        refreshing={refreshing}
        tintColor={lightStatus ? '#FFFFFF' : C.muted}
        onRefresh={async () => {
          setRefreshing(true);
          await refresh();
          setRefreshing(false);
        }}
      />
    ) : undefined;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style={lightStatus ? 'light' : 'dark'} />
      <View style={{ paddingTop: noTopInset ? 0 : insets.top, backgroundColor: headerBg ?? bg }}>{header}</View>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[{ paddingBottom: footer || tabScreen ? S.xxl : insets.bottom + S.xxl }, ...body]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={pull}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, ...body]}>{children}</View>
      )}
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 28) }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

export function PageHeader({ title, subtitle, right, children, flush, gap = S.md }: { title: string; subtitle?: string; right?: ReactNode; children?: ReactNode; flush?: boolean; gap?: number }) {
  return (
    <View style={[styles.pageHeader, { gap }, flush && { paddingBottom: 0 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.xl }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="title">{title}</T>
          {subtitle ? (
            <T v="small" color={C.ink3}>
              {subtitle}
            </T>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

export function TopBar({ title, right, onBack, flat }: { title?: string; right?: ReactNode; onBack?: () => void;  flat?: boolean }) {
  const back = useBack();
  return (
    <View style={[styles.topBar, flat && { borderBottomWidth: 0 }]}>
      <IconButton icon={ChevronLeft} label="Kembali" onPress={onBack ?? back} />
      <T v="h3" numberOfLines={1} style={{ flex: 1, fontSize: 18 }}>
        {title ?? ''}
      </T>
      {right}
    </View>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  label,
  color = C.ink,
  dot,
  size = 20,
  outlined,
}: {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  onPress: () => void;
  label: string;
  color?: string;
  dot?: string | false;
  size?: number;
  outlined?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconBtn,
        outlined && { width: 42, height: 42, borderRadius: R.button, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
        pressed && { opacity: 0.6 },
      ]}>
      <Icon size={size} color={color} strokeWidth={1.7} />
      {dot ? <View style={[styles.dot, outlined && { top: 9, right: 10 }, { backgroundColor: dot }]} /> : null}
    </Pressable>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'dark' | 'ok';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon: Icon,
  style,
  compact,
  width,
  dim,
}: {
  title: string;
  dim?: boolean;
  onPress: () => void;
  width?: number;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const p = {
    primary: { bg: C.brand, pressed: C.brandPressed, fg: '#FFFFFF', border: C.brand },
    secondary: { bg: C.surface, pressed: C.sunken, fg: C.ink, border: C.lineStrong },
    outline: { bg: C.surface, pressed: C.brandWash, fg: C.brand, border: C.brand },
    ghost: { bg: 'transparent', pressed: C.sunken, fg: C.brand, border: 'transparent' },
    dark: { bg: C.ink, pressed: '#000000', fg: '#FFFFFF', border: C.ink },
    ok: { bg: C.ok, pressed: '#185535', fg: '#FFFFFF', border: C.ok },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        compact ? styles.btnCompact : width ? { width, flexShrink: 0 } : { flex: 1 },
        { backgroundColor: pressed ? p.pressed : p.bg, borderColor: p.border, borderWidth: variant === 'outline' ? 1.5 : 1 },
        pressed && { transform: [{ scale: 0.985 }] },
        (off || dim) && variant === 'primary' && { backgroundColor: '#E6E6E6', borderColor: '#E6E6E6' },
        off && variant === 'ok' && { backgroundColor: '#CCCCCC', borderColor: '#CCCCCC' },
        off && variant !== 'primary' && variant !== 'ok' && { opacity: 0.5 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? C.faint : p.fg} />
      ) : (
        <>
          {Icon ? <Icon size={18} color={(off || dim) && variant === 'primary' ? C.faint : p.fg} strokeWidth={2} /> : null}
          <Text style={[styles.btnText, compact && { fontSize: 14 }, { color: (off || dim) && variant === 'primary' ? C.faint : p.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function TextLink({ title, onPress, color = C.brand }: { title: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="link">
      {({ pressed }) => (
        <T v="smallStrong" color={color} style={{ opacity: pressed ? 0.6 : 1 }}>
          {title}
        </T>
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { backgroundColor: '#FAFAFA', transform: [{ scale: 0.99 }] }, style]}>
      {children}
    </Pressable>
  );
}

export function Section({ title, action, children, style }: { title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 10 }, style]}>
      <View style={styles.sectionHead}>
        <T v="h3">{title}</T>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: C.line, marginLeft: inset }, style]} />;
}

export function Row({ children, onPress, chevron = true, style }: { children: ReactNode; onPress?: () => void; chevron?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: '#FAFAFA' }, style]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.md }}>{children}</View>
      {onPress && chevron ? <ChevronRight size={16} color={C.faint} /> : null}
    </Pressable>
  );
}

export function DL({ rows, keyWidth = 90 }: { rows: [string, ReactNode][]; keyWidth?: number }) {
  return (
    <View style={{ gap: 10 }}>
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', gap: S.sm }}>
          <T v="text" color={C.muted} style={{ width: keyWidth }}>
            {k}
          </T>
          <View style={{ flex: 1 }}>{typeof v === 'string' ? <T v="text">{v}</T> : v}</View>
        </View>
      ))}
    </View>
  );
}

export function Notice({ tone = 'neutral', icon: Icon, title, children, style }: { tone?: 'neutral' | 'ok' | 'warn' | 'bad'; icon?: LucideIcon; title?: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = { neutral: [C.subtle, C.ink2], ok: [C.okSoft, C.ok], warn: [C.warnSoft, C.warn], bad: [C.badSoft, C.badInk] }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t[0] }, style]}>
      {Icon ? <Icon size={17} color={t[1]} strokeWidth={1.8} style={{ marginTop: 1 }} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <T v="textStrong" color={t[1]}>
            {title}
          </T>
        ) : null}
        {children ? (
          <T v="small" color={t[1]} style={{ lineHeight: 19 }}>
            {children}
          </T>
        ) : null}
      </View>
    </View>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: S.xxl, gap: 6 }}>
      <T v="label" center>
        {title}
      </T>
      {body ? (
        <T v="small" color={C.ink3} center>
          {body}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: S.md }}>{action}</View> : null}
    </View>
  );
}

export function StatusChip({ status, label, stretch }: { status: BookingStatus; label?: string; stretch?: boolean }) {
  const s = STATUS[status];
  return <Badge label={label ?? s.label} fg={s.fg} bg={s.bg} stretch={stretch} />;
}

export function Badge({ label, fg, bg, small, stretch }: { label: string; fg: string; bg: string; small?: boolean;  stretch?: boolean }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, small && { paddingHorizontal: 7, paddingVertical: 2 }, stretch && { alignSelf: 'stretch' }]}>
      <Text style={[styles.badgeText, { color: fg }, small && { fontSize: 11.5 }]}>{label}</Text>
    </View>
  );
}

export function Avatar({ name, size = 40, brand }: { name: string; size?: number; brand?: boolean }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: brand ? C.brand : C.brandSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontFamily: F.semibold, fontSize: size * 0.35, color: brand ? '#FFFFFF' : C.brand }}>{initials || '?'}</Text>
    </View>
  );
}

export function RoomPhoto({ uri, variant = 'thumb', style }: { uri?: string; variant?: 'thumb' | 'plain' | 'big'; style?: StyleProp<ViewStyle> }) {
  const id = useId();
  if (uri && !uri.startsWith('sample:')) {
    return <Image source={{ uri }} style={[{ backgroundColor: '#EFEAE8' }, style as object]} contentFit="cover" transition={150} />;
  }
  const gid = `g${id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [from, to] = variant === 'thumb' ? ['#EDE6E4', '#D8CCC9'] : ['#EFE9E7', '#D9CDCA'];
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: from }, style]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <SvgGradient id={gid} x1="0.35" y1="0" x2="0.65" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </SvgGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gid})`} />
      </Svg>
      {variant === 'big' ? (
        <Svg width={390} height={280} viewBox="0 0 390 280" fill="none" style={{ position: 'absolute', left: '50%', top: 0, marginLeft: -195 }}>
          <Path d="M60 64h270v100H60z" stroke="#B9A9A5" strokeWidth={1.2} />
          <Path d="M20 220h350M40 248h310M60 196h270" stroke="#B9A9A5" strokeWidth={1.2} />
          <Path d="M70 196v24M130 196v24M190 196v24M250 196v24M310 196v24" stroke="#B9A9A5" strokeWidth={1.2} />
        </Svg>
      ) : variant === 'thumb' ? (
        <View style={{ position: 'absolute', left: 8, right: 8, bottom: 9, height: 13, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(80,40,40,0.25)' }} />
      ) : null}
    </View>
  );
}

export function RoomVisual({ room, style, dim }: { room: Room; style?: StyleProp<ViewStyle>;  dim?: boolean }) {
  return <RoomPhoto uri={room.photos[0]} style={[style, dim && { opacity: 0.6, filter: 'grayscale(1)' }]} />;
}

export function PdfRow({ name, meta, onOpen, onRemove }: { name: string; meta?: string; onOpen?: () => void; onRemove?: () => void }) {
  return (
    <View style={styles.pdfRow}>
      <View style={styles.pdfIcon}>
        <Text style={{ fontFamily: F.semibold, fontSize: 9, color: C.brand }}>PDF</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <T v="text" numberOfLines={1} style={{ fontFamily: F.medium }}>
          {name}
        </T>
        {meta ? (
          <T v="tiny" color={C.ink3}>
            {meta}
          </T>
        ) : null}
      </View>
      {onOpen ? (
        <Pressable onPress={onOpen} style={({ pressed }) => [styles.pillBtn, pressed && { backgroundColor: C.sunken }]}>
          <T v="smallStrong" color={C.brand}>
            Buka
          </T>
        </Pressable>
      ) : null}
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel="Hapus file" style={{ padding: 8 }}>
          <Text style={{ fontSize: 18, color: C.ink3 }}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Field({
  label,
  hint,
  error,
  right,
  style,
  inputRef,
  ...input
}: TextInputProps & { label: string; hint?: string; error?: string | null; right?: ReactNode; style?: StyleProp<ViewStyle>; inputRef?: Ref<TextInputInstance> }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="smallStrong" color={C.ink2}>
        {label}
      </T>
      <View
        style={[
          styles.input,
          focus && { borderColor: C.brand },
          !!error && { borderColor: C.error },
          input.multiline && { minHeight: 76, alignItems: 'flex-start' },
        ]}>
        <TextInput
          ref={inputRef}
          placeholderTextColor={C.faint}
          {...input}
          onFocus={(e) => {
            setFocus(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            input.onBlur?.(e);
          }}
          style={[styles.inputText, input.multiline && { textAlignVertical: 'top', paddingTop: 10, minHeight: 72, fontSize: 14 }]}
        />
        {right}
      </View>
      {error ? (
        <T v="tiny" color={C.error}>
          {error}
        </T>
      ) : hint ? (
        <T v="tiny" color={C.ink3}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function SelectBox({ label, children, onPress, icon: Icon, invalid }: { label: string; children: ReactNode; onPress: () => void; icon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; invalid?: boolean }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <T v="smallStrong" color={C.ink2}>
        {label}
      </T>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.input, invalid && { borderColor: C.error }, pressed && { backgroundColor: '#FAFAFA' }]}>
        <View style={{ flex: 1 }}>{children}</View>
        {Icon ? <Icon size={18} color={C.muted} strokeWidth={1.6} /> : null}
      </Pressable>
    </View>
  );
}

export function Segmented<V extends string>({ value, options, onChange }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityState={{ selected: on }} style={[styles.segmentItem, on && { backgroundColor: C.brand }]}>
            <Text style={[styles.segmentText, { color: on ? '#FFFFFF' : C.ink2 }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function UnderlineTabs<V extends string>({ value, options, onChange }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 14, color: on ? C.brand : C.muted }}>{o.label}</Text>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, backgroundColor: on ? C.brand : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function Pill({ label, on, onPress, icon: Icon, muted, strong }: { label: string; on?: boolean; onPress?: () => void; icon?: LucideIcon; muted?: boolean;  strong?: boolean }) {
  const c = chip(!!on);
  if (muted) {
    return (
      <View style={[styles.pill, { backgroundColor: C.sunken, borderColor: C.sunken }]}>
        <Text style={[styles.pillText, { color: C.ink2, fontFamily: F.regular }]}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.pill, { backgroundColor: c.backgroundColor, borderColor: c.borderColor }, pressed && { opacity: 0.8 }]}>
      {Icon ? <Icon size={14} color={c.color} strokeWidth={2} /> : null}
      <Text style={[styles.pillText, { color: c.color, fontFamily: strong ? F.semibold : F.regular }]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 1, max = 9999, invalid }: { value: number; onChange: (n: number) => void; min?: number; max?: number; invalid?: boolean }) {
  const step = (d: number) => onChange(Math.max(min, Math.min(max, value + d)));
  return (
    <View style={[styles.stepper, invalid && { borderColor: C.error }]}>
      <Pressable onPress={() => step(-1)} onLongPress={() => step(-10)} accessibilityLabel="Kurangi" style={styles.stepBtn}>
        <Text style={styles.stepSign}>−</Text>
      </Pressable>
      <T v="body" tabular center style={{ width: 48 }}>
        {value}
      </T>
      <Pressable onPress={() => step(1)} onLongPress={() => step(10)} accessibilityLabel="Tambah" style={styles.stepBtn}>
        <Text style={styles.stepSign}>+</Text>
      </Pressable>
    </View>
  );
}

export function Switch({ value, onChange, label, big }: { value: boolean; onChange: (v: boolean) => void; label: string;  big?: boolean }) {
  const w = big ? 50 : 46;
  const h = big ? 30 : 28;
  const k = h - 6;
  const [x] = useState(() => new Animated.Value(value ? 1 : 0));
  useEffect(() => {
    Animated.timing(x, { toValue: value ? 1 : 0, duration: 260, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: false }).start();
  }, [value, x]);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={6}
      style={{ width: w, height: h, borderRadius: h / 2, backgroundColor: value ? C.ok : '#CCCCCC', flexShrink: 0 }}>
      <Animated.View
        style={{
          position: 'absolute',
          top: 3,
          left: 3,
          width: k,
          height: k,
          borderRadius: k / 2,
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
          transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, w - k - 6] }) }],
        }}
      />
    </Pressable>
  );
}

function useOverlay(visible: boolean, from: number) {
  const [y] = useState(() => new Animated.Value(from));
  const [fade] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 24, stiffness: 240 }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(y, { toValue: from, duration: 180, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
  }, [visible, mounted, fade, y, from]);

  return { y, fade, mounted };
}

export function Sheet({ visible, onClose, children, title }: { visible: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  const insets = useSafeAreaInsets();
  const { y, fade, mounted } = useOverlay(visible, 500);
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, opacity: fade }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Tutup" />
        </Animated.View>
        <View style={{ flex: 1 }} pointerEvents="box-none" />
        <Animated.View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, S.lg) + 8, transform: [{ translateY: y }] }]}>
          <View style={styles.handle} />
          {title ? (
            <T v="h3" style={{ fontSize: 17, marginBottom: S.sm }}>
              {title}
            </T>
          ) : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Batal',
  destructive,
  dark,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  dark?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { y, fade, mounted } = useOverlay(visible, 16);
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, opacity: fade }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Tutup" />
      </Animated.View>
      <View style={{ flex: 1, justifyContent: 'center', padding: S.xxl }} pointerEvents="box-none">
        <Animated.View style={[styles.dialog, { opacity: fade, transform: [{ translateY: y }] }]}>
          <T v="h3" style={{ fontSize: 17 }}>
            {title}
          </T>
          {body ? (
            <T v="text" color={C.ink2} style={{ lineHeight: 21 }}>
              {body}
            </T>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: S.sm }}>
            <Button title={cancelLabel} variant="secondary" onPress={onClose} style={{ minHeight: 46 }} />
            <Button title={confirmLabel} variant={dark ? 'dark' : 'primary'} onPress={onConfirm} style={[{ minHeight: 46 }, destructive && {}]} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function RadioRow({ label, sub, on, onPress }: { label: string; sub?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.radioRow, pressed && { backgroundColor: '#FAFAFA' }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="body" style={on ? { fontFamily: F.semibold } : undefined}>
          {label}
        </T>
        {sub ? (
          <T v="tiny" color={C.ink3}>
            {sub}
          </T>
        ) : null}
      </View>
      <View style={[styles.radio, on && { borderWidth: 6, borderColor: C.brand }]} />
    </Pressable>
  );
}

export function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: S.page,
    paddingTop: S.md,
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.divider,
    flexDirection: 'row',
    gap: 10,
  },
  pageHeader: { backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.divider, paddingTop: 6, paddingBottom: 14 },
  topBar: { flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 8, gap: 4, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.divider },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4 },
  btn: {
    minHeight: 50,
    borderRadius: R.button,
    paddingHorizontal: S.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnCompact: { flexShrink: 0, alignSelf: 'center', minHeight: 40, paddingHorizontal: 14, borderRadius: 20 },
  btnText: { fontFamily: F.semibold, fontSize: 15 },
  card: { backgroundColor: C.surface, borderRadius: R.card, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: 14, gap: S.sm },
  notice: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderRadius: R.card },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.badge },
  badgeText: { fontFamily: F.semibold, fontSize: 12 },
  pdfRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.surface, borderRadius: R.card, paddingVertical: 12, paddingLeft: S.lg, paddingRight: 12 },
  pdfIcon: { width: 34, height: 42, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 4, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 5 },
  pillBtn: { height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: 48,
    borderRadius: R.input,
    borderWidth: 1,
    borderColor: C.lineStrong,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputText: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 15,
    color: C.ink,
    paddingVertical: 12,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  segment: { flexDirection: 'row', backgroundColor: C.sunken, borderRadius: R.input, padding: 3 },
  segmentItem: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  segmentText: { fontFamily: F.semibold, fontSize: 13 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 13, paddingVertical: 6, borderRadius: 18, borderWidth: 1 },
  pillText: { fontFamily: F.semibold, fontSize: 13 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.lineStrong, borderRadius: R.input },
  stepBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontSize: 20, color: C.ink, fontFamily: F.regular },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: R.sheet,
    borderTopRightRadius: R.sheet,
    paddingHorizontal: S.xl,
    paddingTop: 10,
    maxHeight: '88%',
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: C.lineStrong, marginBottom: 12 },
  dialog: { backgroundColor: C.surface, borderRadius: 16, padding: S.xl, gap: 10 },
  radioRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderBottomWidth: 1, borderBottomColor: C.line, gap: S.md, paddingVertical: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.dashed },
});
