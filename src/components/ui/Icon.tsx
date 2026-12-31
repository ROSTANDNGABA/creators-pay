/**
 * Icon — wrapper MaterialCommunityIcons avec mapping des noms Material Symbols
 * utilisés dans les maquettes Stitch. Objectif : dans les écrans, utiliser les
 * MÊMES noms que la maquette (« bolt », « tune », « verified »…) sans se demander
 * comment ça s'appelle dans MaterialCommunityIcons.
 *
 * Usage : <Icon name="verified" size={16} color={palette.success} />
 * Les noms MaterialCommunityIcons natifs passent aussi directement.
 */
import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { palette } from '../../theme';

/** Mapping Stitch (Material Symbols Outlined) → MaterialCommunityIcons */
const STITCH_MAP: Record<string, string> = {
  // Navigation & actions
  arrow_back_ios_new: 'chevron-left',
  arrow_back: 'arrow-left',
  arrow_forward: 'arrow-right',
  arrow_downward: 'arrow-down',
  arrow_upward: 'arrow-up',
  arrow_outward: 'arrow-top-right',
  chevron_left: 'chevron-left',
  chevron_right: 'chevron-right',
  expand_more: 'menu-down',
  close: 'close',
  check: 'check',
  check_circle: 'check-circle',
  add: 'plus',
  add_circle: 'plus-circle',
  more_vert: 'dots-vertical',
  edit: 'pencil',
  edit_note: 'pencil',
  delete: 'delete',
  share: 'share-variant-outline',
  flag: 'flag-outline',
  bookmark: 'bookmark',
  bookmark_border: 'bookmark-outline',
  thumb_up: 'thumb-up-outline',
  download: 'download',
  content_copy: 'content-copy',
  save: 'content-save-outline',
  refresh: 'refresh',
  restart_alt: 'restart',
  logout: 'logout',
  swap_horiz: 'swap-horizontal',
  swap_vert: 'swap-vertical',
  person_add: 'account-plus',
  history: 'history',
  attach_file: 'attachment',
  attachment: 'attachment',

  // Recherche & filtres
  search: 'magnify',
  mic: 'microphone',
  tune: 'tune',
  filter_list: 'filter-variant',
  manage_search: 'magnify',
  sort: 'sort-variant',
  local_fire_department: 'fire',
  trending_up: 'trending-up',
  explore: 'compass-outline',
  public: 'earth',
  language: 'translate',

  // Identité & rôles
  person: 'account-outline',
  account_circle: 'account-circle',
  group: 'account-group',
  groups: 'account-group',
  badge: 'card-account-details-outline',
  id_card: 'card-account-details-outline',
  verified: 'check-decagram',
  verified_user: 'check-decagram',
  workspace_premium: 'crown',
  stars: 'star-four-points',
  star: 'star',
  military_tech: 'medal',
  all_inclusive: 'infinity',
  favorite: 'heart-outline',
  favorite_filled: 'heart',
  swap_horiz_mode: 'swap-horizontal',

  // Navigation basse (fans & créateurs)
  home: 'home-outline',
  auto_awesome: 'creation',
  query_stats: 'chart-line',
  dashboard: 'view-dashboard-outline',
  video_library: 'play-box-multiple',
  subscriptions: 'youtube-subscription',
  payments: 'cash-multiple',
  video_camera_front: 'video',
  play_circle: 'play-circle-outline',
  play_arrow: 'play',
  pause: 'pause',
  fullscreen: 'fullscreen',
  speed: 'speedometer',
  volume_up: 'volume-high',
  hd: 'high-definition',
  movie_edit: 'movie-open-outline',
  smart_display: 'monitor',

  // Argent & finance
  account_balance: 'bank',
  account_balance_wallet: 'wallet',
  payments_outlined: 'cash-multiple',
  monetization_on: 'trending-up',
  currency_exchange: 'circle-multiple-outline',
  sell: 'tag-outline',
  sell_filled: 'tag',
  percent: 'chart-pie',
  calculate: 'calculator',
  savings: 'piggy-bank',
  schedule: 'clock-outline',
  calendar_month: 'calendar-month',
  calendar_today: 'calendar-blank',
  monitoring: 'chart-areaspline',
  insights: 'chart-bar',
  table_chart: 'table-large',
  receipt_long: 'receipt-text',
  bolt: 'flash',
  flash_on: 'flash',
  timer: 'timer-outline',
  hourglass_top: 'timer-sand',
  pending: 'progress-clock',
  pending_actions: 'progress-clock',
  lock_clock: 'lock-outline',
  trending_down: 'trending-down',

  // Mobile Money & opérateurs
  phone_android: 'cellphone',
  phone_iphone: 'cellphone',
  contactless: 'nfc',
  send_to_mobile: 'send',
  cell_tower: 'radio-tower',
  waves: 'waves',
  sms: 'message-text-outline',
  fingerprint: 'fingerprint',
  face: 'face-recognition',
  login: 'login',
  mail: 'email-outline',
  alternate_email: 'at',
  key: 'key-outline',
  vpn_key_alert: 'key-outline',
  add_card: 'credit-card-plus',
  credit_card: 'credit-card-outline',
  phone: 'phone',
  flag_country: 'flag',

  // Sécurité & conformité
  lock: 'lock',
  lock_open: 'lock-open-outline',
  shield: 'shield',
  shield_lock: 'shield-lock-outline',
  shield_locked: 'shield-lock-outline',
  security: 'security',
  gpp_good: 'security',
  policy: 'shield-account-outline',
  admin_panel_settings: 'shield-account',
  radar: 'radar',
  warning: 'alert',
  notification_important: 'bell-alert-outline',
  notifications: 'bell-outline',
  notifications_active: 'bell-ring-outline',
  info: 'information-outline',
  help_outline: 'help-circle-outline',
  copyright: 'copyright',
  gavel: 'gavel',
  encrypted: 'lock',
  lock_reset: 'lock-reset',
  screen_lock_portrait: 'cellphone-lock',
  devices_fold: 'cellphone-link',
  webhook: 'webhook',
  hub: 'hub',
  key_vault: 'key-outline',
  sms_failed: 'message-alert-outline',
  password: 'form-textbox-password',

  // Contenus & masterclasses
  videocam: 'video',
  video_settings: 'video-input-component',
  description: 'text-box-outline',
  picture_as_pdf: 'file-pdf-box',
  folder_zip: 'folder-zip-outline',
  folder: 'folder-outline',
  table_chart_files: 'table-large',
  format_list_bulleted: 'format-list-bulleted',
  music_note: 'music-note',
  headphones: 'headphones',
  terminal: 'console',
  visibility: 'eye-outline',
  visibility_off: 'eye-off-outline',
  chat: 'comment-text-outline',
  forum: 'forum-outline',
  chat_bubble: 'message-processing-outline',
  rocket_launch: 'rocket',
  lightbulb: 'lightbulb-on-outline',
  pdf: 'file-pdf-box',

  // Divers
  progress_activity: 'loading',
  grid_view: 'view-grid-outline',
  quick_reference: 'file-search-outline',
  rate_review: 'comment-check',
  block: 'block-helper',
  copyright_check: 'copyright',
  done_all: 'check-all',
  form: 'form-textbox',
  menu_book: 'book-open-page-variant',
  support_agent: 'headset',
  print: 'printer',
  camera: 'camera-outline',
  image: 'image-outline',
  photo_camera: 'camera',
  sync: 'sync',
  gps_fixed: 'crosshairs-gps',
};

export type IconProps = {
  name: string; // nom Stitch OU nom MaterialCommunityIcons natif
  size?: number;
  color?: string;
  style?: object;
};

export function Icon({ name, size = 20, color = palette.textTertiary, style }: IconProps) {
  const resolved = STITCH_MAP[name] ?? name;
  return (
    <MaterialCommunityIcons
      name={resolved as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
      size={size}
      color={color}
      style={style as object}
    />
  );
}
