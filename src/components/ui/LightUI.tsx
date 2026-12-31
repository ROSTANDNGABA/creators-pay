import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette, type } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { BrandMark } from '@/components/ui/BrandMark';

export const lightTab = {
  bg: palette.lightWhite,
  panel: palette.surfaceContainerLow,
  ink: palette.lightTitle,
  body: palette.lightTextSecondary,
  muted: palette.lightMuted,
  soft: palette.lightField,
  line: palette.lightBorder,
  black: palette.lightAction,
  brand: palette.primary,
  success: palette.lightSuccess,
  danger: palette.lightDanger,
  warningSurface: palette.lightWarningSurface,
};

export function TabPage({ children, contentStyle }: { children: React.ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.page, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function TabHeader({
  title,
  subtitle,
  right,
  back,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  back?: () => void;
}) {
  return (
    <View style={styles.header}>
      {back ? <TabIconButton name="arrow_back_ios_new" label="Retour" onPress={back} /> : <BrandMark size={34} />}
      <View style={styles.headerCopy}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function TabSwitch({ value, onValueChange, accessibilityLabel }: { value: boolean; onValueChange: (value: boolean) => void; accessibilityLabel: string }) {
  return <Switch value={value} onValueChange={onValueChange} accessibilityLabel={accessibilityLabel} trackColor={{ false: palette.lightBorder, true: lightTab.black }} thumbColor={lightTab.bg} ios_backgroundColor={palette.lightBorder} />;
}

export function TabIconButton({ name, label, onPress }: { name: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      hitSlop={4}
    >
      <Icon name={name} size={20} color={lightTab.ink} />
    </Pressable>
  );
}

export function TabPanel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function TabSection({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={6}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function TabButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : variant === 'danger' ? styles.buttonDanger : styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon ? <Icon name={loading ? 'progress_activity' : icon} size={17} color={primary ? lightTab.bg : variant === 'danger' ? lightTab.danger : lightTab.ink} /> : null}
      <Text style={[styles.buttonText, primary && styles.buttonTextPrimary, variant === 'danger' && styles.buttonTextDanger]}>{loading ? 'Patientez…' : label}</Text>
    </Pressable>
  );
}

export function TabChip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active ? styles.chipActive : styles.chipInactive, pressed && styles.pressed]}
    >
      {icon ? <Icon name={icon} size={14} color={active ? lightTab.bg : lightTab.body} /> : null}
      <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function TabField({
  icon,
  trailing,
  containerStyle,
  ...props
}: TextInputProps & { icon?: string; trailing?: React.ReactNode; containerStyle?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.field, containerStyle]}>
      {icon ? <Icon name={icon} size={19} color={lightTab.muted} /> : null}
      <TextInput
        {...props}
        placeholderTextColor={palette.lightPlaceholder}
        selectionColor={lightTab.black}
        style={[styles.fieldInput, props.multiline && styles.multiline, props.style]}
      />
      {trailing ? <View style={styles.fieldTrailing}>{trailing}</View> : null}
    </View>
  );
}

export function TabBadge({ label, tone = 'neutral', icon }: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'danger'; icon?: string }) {
  const color = tone === 'success' ? lightTab.success : tone === 'danger' ? lightTab.danger : tone === 'warning' ? palette.lightWarning : lightTab.body;
  const background = tone === 'success' ? palette.lightSuccessSurface : tone === 'danger' ? palette.lightDangerSurface : tone === 'warning' ? palette.lightWarningSurface : lightTab.soft;
  return <View style={[styles.badge, { backgroundColor: background }]}>{icon ? <Icon name={icon} size={12} color={color} /> : null}<Text style={[styles.badgeText, { color }]}>{label}</Text></View>;
}

export function TabAvatar({ uri, initials, size = 42 }: { uri?: string | null; initials?: string; size?: number }) {
  return <TabAvatarContent key={uri ?? 'fallback'} uri={uri} initials={initials} size={size} />;
}

function TabAvatarContent({ uri, initials, size }: { uri?: string | null; initials?: string; size: number }) {
  const [failed, setFailed] = React.useState(false);
  const imageStyle = { width: size, height: size, borderRadius: size / 2, flexShrink: 0 as const };
  return uri && !failed ? (
    <Image source={{ uri }} accessibilityLabel="Photo de profil" resizeMode="cover" style={[imageStyle, styles.avatarImage]} onError={() => setFailed(true)} />
  ) : (
    <View accessibilityLabel="Photo de profil indisponible" style={[styles.avatarFallback, imageStyle]}>
      <Text style={{ ...type.labelLg, color: lightTab.ink, fontSize: size * 0.34 }}>{(initials || 'CP').slice(0, 2).toUpperCase()}</Text>
    </View>
  );
}

export function TabEmpty({ icon, title, message, action }: { icon: string; title: string; message?: string; action?: React.ReactNode }) {
  return (
    <TabPanel style={styles.empty}>
      <View style={styles.emptyIcon}><Icon name={icon} size={23} color={lightTab.ink} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {action}
    </TabPanel>
  );
}

export function TabSkeleton({ height = 72, width = '100%' }: { height?: number; width?: number | `${number}%` }) {
  return <View style={{ height, width, borderRadius: 18, backgroundColor: lightTab.soft }} />;
}

export function TabSegmented({
  items,
  selected,
  onChange,
}: {
  items: { label: string; count?: number }[];
  selected: number;
  onChange: (index: number) => void;
}) {
  return (
    <View style={styles.segmented}>
      {items.map((item, index) => (
        <Pressable
          key={item.label}
          accessibilityRole="tab"
          accessibilityState={{ selected: selected === index }}
          onPress={() => onChange(index)}
          style={[styles.segment, selected === index && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, selected === index && styles.segmentTextActive]}>
            {item.label}{item.count !== undefined ? `  ${item.count}` : ''}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function TabMenuRow({ icon, label, onPress, danger = false }: { icon: string; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
      <View style={[styles.menuIcon, danger && styles.menuIconDanger]}><Icon name={icon} size={18} color={danger ? lightTab.danger : lightTab.ink} /></View>
      <Text style={[styles.menuLabel, danger && styles.menuLabelDanger]}>{label}</Text>
      <Icon name="chevron_right" size={18} color={palette.lightMuted} />
    </Pressable>
  );
}

export function TabDialog({ visible, title, message, onClose, actions, children }: { visible: boolean; title: string; message?: string; onClose: () => void; actions: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogBackdrop}>
        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>{title}</Text>
          {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
          {children}
          <View style={styles.dialogActions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: lightTab.bg },
  scroll: { flex: 1, backgroundColor: lightTab.bg },
  page: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 112, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, minHeight: 58 },
  headerCopy: { flex: 1, gap: 4 },
  title: { ...type.headlineLg, color: lightTab.ink },
  subtitle: { ...type.bodyMd, color: lightTab.muted },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: lightTab.panel, borderWidth: 1, borderColor: lightTab.line, borderRadius: 22, padding: 16, gap: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  sectionTitle: { ...type.headlineSm, color: lightTab.ink, flex: 1 },
  sectionAction: { ...type.labelMd, color: lightTab.body },
  button: { minHeight: 50, paddingHorizontal: 18, borderRadius: 9999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  buttonPrimary: { backgroundColor: lightTab.black },
  buttonSecondary: { backgroundColor: lightTab.soft },
  buttonDanger: { backgroundColor: palette.lightDangerSurface },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { ...type.labelLg, color: lightTab.ink },
  buttonTextPrimary: { color: lightTab.bg },
  buttonTextDanger: { color: lightTab.danger },
  chip: { minHeight: 40, borderRadius: 9999, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  chipActive: { backgroundColor: lightTab.black },
  chipInactive: { backgroundColor: lightTab.soft },
  chipText: { ...type.labelMd, color: lightTab.body },
  chipTextActive: { color: lightTab.bg },
  field: { minHeight: 54, borderRadius: 18, borderWidth: 1, borderColor: lightTab.line, backgroundColor: lightTab.soft, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldInput: { ...type.bodyMd, color: lightTab.ink, flex: 1, minHeight: 50, paddingVertical: 12 },
  fieldTrailing: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  multiline: { minHeight: 102, textAlignVertical: 'top' },
  badge: { alignSelf: 'flex-start', borderRadius: 9999, paddingHorizontal: 11, paddingVertical: 6 },
  badgeText: { ...type.labelSm, letterSpacing: 0, textTransform: 'none' },
  avatarFallback: { backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: lightTab.line },
  avatarImage: { backgroundColor: lightTab.soft },
  empty: { alignItems: 'center', paddingVertical: 26 },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...type.headlineSm, color: lightTab.ink, textAlign: 'center' },
  emptyMessage: { ...type.bodyMd, color: lightTab.muted, textAlign: 'center', maxWidth: 280 },
  segmented: { flexDirection: 'row', backgroundColor: lightTab.soft, borderRadius: 9999, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 42, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: lightTab.black },
  segmentText: { ...type.labelMd, color: lightTab.body },
  segmentTextActive: { color: lightTab.bg },
  menuRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: lightTab.line },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  menuIconDanger: { backgroundColor: palette.lightDangerSurface },
  menuLabel: { ...type.labelLg, color: lightTab.ink, flex: 1 },
  menuLabelDanger: { color: lightTab.danger },
  pressed: { opacity: 0.72 },
  dialogBackdrop: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: 'rgba(17,17,17,0.35)' },
  dialog: { backgroundColor: lightTab.bg, borderRadius: 26, borderWidth: 1, borderColor: lightTab.line, padding: 22, gap: 14 },
  dialogTitle: { ...type.headlineSm, color: lightTab.ink, textAlign: 'center' },
  dialogActions: { flexDirection: 'row', gap: 10 },
});
