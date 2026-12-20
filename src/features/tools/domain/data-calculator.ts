export type ActivityId = 'maps' | 'social' | 'web' | 'calls' | 'video' | 'music';

export interface Activity {
  id: ActivityId;
  label: string;
  mbPerHour: number;
  /** Heavy uses are halved when hotel Wi-Fi is assumed. */
  heavy: boolean;
  source: string;
}

/** Rates as published on the website (read 10 Aug 2026); upper bounds where a range is published. */
export const ACTIVITIES: Activity[] = [
  { id: 'maps', label: 'Maps and navigation', mbPerHour: 5, heavy: false, source: 'Google Maps help centre' },
  { id: 'social', label: 'Messaging and social', mbPerHour: 90, heavy: false, source: 'WhatsApp and Instagram published ranges, upper bound' },
  { id: 'web', label: 'Web and email', mbPerHour: 60, heavy: false, source: 'Ofcom mobile data guidance' },
  { id: 'calls', label: 'Video calls', mbPerHour: 540, heavy: true, source: 'Zoom bandwidth guide, 1080p one-to-one' },
  { id: 'video', label: 'Streaming video', mbPerHour: 1200, heavy: true, source: 'Netflix data usage settings, «high» on mobile' },
  { id: 'music', label: 'Music streaming', mbPerHour: 75, heavy: true, source: 'Spotify «very high» bitrate, 320 kbps' },
];

export const BACKGROUND_ALLOWANCE = 0.15;
export const HOTEL_WIFI_FACTOR = 0.5;
export const PLAN_SIZES_GB = [1, 2, 3, 5, 10, 20, 50];

export type Hours = Partial<Record<ActivityId, number>>;

export const DEFAULT_HOURS: Hours = { maps: 1.5, social: 2, web: 1, calls: 0, video: 0, music: 1 };

export interface UsageProfile {
  key: string;
  label: string;
  note: string;
  hours: Hours;
}

export const PROFILES: UsageProfile[] = [
  { key: 'light', label: 'Maps and messages', note: 'Navigation, chats and a boarding pass — nothing that plays.', hours: { maps: 1.5, social: 1, web: 0.5 } },
  { key: 'everyday', label: 'Everyday traveller', note: 'Maps, scrolling and a podcast on the bus — video stays on hotel Wi-Fi.', hours: { maps: 1.5, social: 2, web: 1, music: 1 } },
  { key: 'work', label: 'Working trip', note: 'An hour of video calls a day on top of the usual.', hours: { maps: 1, social: 1.5, web: 2, calls: 1, music: 1 } },
  { key: 'video', label: 'Video every evening', note: 'Two hours of streaming after dinner.', hours: { maps: 1, social: 1.5, web: 1, video: 2, music: 1 } },
];

/** GB per person per day for a profile, as in the site's summary table (1 GB = 1000 MB there). */
export function profilePerDayGb(hours: Hours, hotelWifi: boolean): number {
  let mb = 0;
  for (const a of ACTIVITIES) mb += (hours[a.id] ?? 0) * a.mbPerHour * (hotelWifi && a.heavy ? HOTEL_WIFI_FACTOR : 1);
  return Math.round(((mb * (1 + BACKGROUND_ALLOWANCE)) / 1000) * 100) / 100;
}

export interface DataEstimate {
  totalGb: number;
  perPersonPerDayGb: number;
  backgroundGb: number;
  /** Top four activities by volume, for the breakdown table. */
  breakdown: { label: string; gb: number }[];
  /** Smallest fixed plan size that covers the total, or null above 50 GB. */
  suggestedPlanGb: number | null;
}

export function estimateTripData(input: { days: number; travellers: number; hours: Hours; hotelWifi: boolean }): DataEstimate | null {
  const days = Math.max(1, Math.floor(input.days) || 1);
  const people = Math.max(1, Math.floor(input.travellers) || 1);
  let mbPerDay = 0;
  const breakdown: { label: string; mb: number }[] = [];
  for (const a of ACTIVITIES) {
    const mb = (input.hours[a.id] ?? 0) * a.mbPerHour * (input.hotelWifi && a.heavy ? HOTEL_WIFI_FACTOR : 1);
    if (mb > 0) breakdown.push({ label: a.label, mb: mb * days * people });
    mbPerDay += mb;
  }
  const totalMb = mbPerDay * days * people * (1 + BACKGROUND_ALLOWANCE);
  const totalGb = totalMb / 1024;
  if (totalGb <= 0) return null;
  breakdown.sort((x, y) => y.mb - x.mb);
  return {
    totalGb,
    perPersonPerDayGb: totalGb / days / people,
    backgroundGb: (totalMb * BACKGROUND_ALLOWANCE) / (1 + BACKGROUND_ALLOWANCE) / 1024,
    breakdown: breakdown.slice(0, 4).map((b) => ({ label: b.label, gb: b.mb / 1024 })),
    suggestedPlanGb: PLAN_SIZES_GB.find((size) => size >= totalGb) ?? null,
  };
}
