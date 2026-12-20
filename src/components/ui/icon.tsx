import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { iconSize } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

type SymbolName = SymbolViewProps['name'];

/** One registry so every screen uses the same symbol per concept on both platforms. */
const ICONS = {
  home: { ios: 'house', android: 'home', web: 'home' },
  globe: { ios: 'globe', android: 'public', web: 'public' },
  book: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  receipt: { ios: 'doc.text', android: 'receipt_long', web: 'receipt_long' },
  more: { ios: 'ellipsis.circle', android: 'more_horiz', web: 'more_horiz' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  cancel: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
  help: { ios: 'questionmark.circle', android: 'help', web: 'help' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  phone: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  tool: { ios: 'wrench.and.screwdriver', android: 'build', web: 'build' },
  calculator: { ios: 'function', android: 'calculate', web: 'calculate' },
  shield: { ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' },
  star: { ios: 'star', android: 'star', web: 'star' },
  person: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  tag: { ios: 'tag', android: 'sell', web: 'sell' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  external: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  wifiOff: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  sim: { ios: 'simcard', android: 'sim_card', web: 'sim_card' },
  rules: { ios: 'building.columns', android: 'gavel', web: 'gavel' },
  news: { ios: 'newspaper', android: 'newspaper', web: 'newspaper' },
  doc: { ios: 'doc.plaintext', android: 'description', web: 'description' },
  gift: { ios: 'gift', android: 'redeem', web: 'redeem' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  data: { ios: 'antenna.radiowaves.left.and.right', android: 'cell_tower', web: 'cell_tower' },
} as const satisfies Record<string, SymbolName>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = iconSize.md, color }: IconProps) {
  const { colors } = useAppTheme();
  return <SymbolView name={ICONS[name]} size={size} tintColor={color ?? colors.text} />;
}
