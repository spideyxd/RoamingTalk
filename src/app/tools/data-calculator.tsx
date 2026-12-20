import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { Stepper } from '@/components/ui/stepper';
import {
  ACTIVITIES,
  DEFAULT_HOURS,
  estimateTripData,
  PROFILES,
  profilePerDayGb,
  type ActivityId,
  type Hours,
} from '@/features/tools/domain/data-calculator';
import { spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

const formatHours = (h: number) => (h === 0 ? 'none' : `${h} h/day`);

export default function DataCalculatorScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [days, setDays] = useState(7);
  const [travellers, setTravellers] = useState(1);
  const [hours, setHours] = useState<Hours>(DEFAULT_HOURS);
  const [hotelWifi, setHotelWifi] = useState(true);

  const estimate = useMemo(
    () => estimateTripData({ days, travellers, hours, hotelWifi }),
    [days, travellers, hours, hotelWifi],
  );
  const setActivity = (id: ActivityId, value: number) => setHours((h) => ({ ...h, [id]: value }));

  return (
    <Screen>
      <AppText color="textMuted">
        «5 GB is enough for most people» is not an answer. Set your days and your habits below. Nothing you enter
        leaves your phone.
      </AppText>

      <Card style={styles.gap}>
        <SectionHeader title="Short answer, per person" subtitle="Video calls and streaming move the number; maps and messaging barely do." />
        {PROFILES.map((p) => {
          const perDay = profilePerDayGb(p.hours, false);
          return (
            <View key={p.key} style={styles.profile}>
              <View style={styles.flex}>
                <AppText variant="smallStrong">{p.label}</AppText>
                <AppText variant="caption" color="textMuted">
                  {p.note}
                </AppText>
              </View>
              <View style={styles.right}>
                <AppText variant="small">{perDay.toFixed(2)} GB/day</AppText>
                <AppText variant="smallStrong">{(perDay * 7).toFixed(1)} GB/week</AppText>
              </View>
            </View>
          );
        })}
      </Card>

      <Card style={styles.gap}>
        <SectionHeader title="Your trip" />
        <Stepper label="Days in the country" value={days} onChange={setDays} min={1} max={90} />
        <Stepper label="Travellers on this plan" value={travellers} onChange={setTravellers} min={1} max={10} />
        {ACTIVITIES.map((a) => (
          <Stepper
            key={a.id}
            label={a.label}
            value={hours[a.id] ?? 0}
            onChange={(v) => setActivity(a.id, v)}
            min={0}
            max={12}
            step={0.5}
            format={formatHours}
          />
        ))}
        <View style={styles.switchRow}>
          <AppText style={styles.flex}>Wi-Fi at the hotel most evenings — cuts the heavy use roughly in half</AppText>
          <Switch
            value={hotelWifi}
            onValueChange={setHotelWifi}
            accessibilityLabel="Wi-Fi at the hotel most evenings"
            trackColor={{ true: colors.success, false: colors.border }}
          />
        </View>
      </Card>

      <Card tone="accent" style={styles.gap} accessibilityLiveRegion="polite">
        {estimate ? (
          <>
            <AppText variant="title" color="onAccentSoft">
              {estimate.totalGb.toFixed(1)} GB for the whole trip
            </AppText>
            <AppText variant="small" color="onAccentSoft">
              {days} {days === 1 ? 'day' : 'days'}
              {travellers > 1 ? `, ${travellers} travellers` : ''} · {estimate.perPersonPerDayGb.toFixed(2)} GB per person per
              day{hotelWifi ? ' · hotel Wi-Fi assumed' : ''}
            </AppText>
            {estimate.breakdown.map((b) => (
              <Line key={b.label} label={b.label} value={`${b.gb.toFixed(1)} GB`} />
            ))}
            <Line label="Background and updates (15%)" value={`${estimate.backgroundGb.toFixed(1)} GB`} />
            <Line label="Total" value={`${estimate.totalGb.toFixed(1)} GB`} strong />
            <AppText variant="small" color="onAccentSoft">
              {estimate.suggestedPlanGb
                ? `The plan to look for: ${estimate.suggestedPlanGb} GB — the first size sold that covers it.`
                : `That is more than the largest fixed-size plan (50 GB). Look at the unlimited plans on your country page — most have a daily full-speed allowance, so check it against ${estimate.perPersonPerDayGb.toFixed(1)} GB a day.`}
            </AppText>
            <Button label="Pick your country" onPress={() => router.push('/destinations')} />
          </>
        ) : (
          <AppText color="onAccentSoft">Set at least one activity above zero.</AppText>
        )}
      </Card>

      <View style={styles.gap}>
        <SectionHeader title="Where each figure comes from" subtitle="Rates read 10 Aug 2026; upper bound where a range is published." />
        {ACTIVITIES.map((a) => (
          <Line key={a.id} label={`${a.label} — ${a.source}`} value={`${a.mbPerHour.toLocaleString('en-US')} MB/h`} />
        ))}
        <AppText variant="caption" color="textMuted">
          An estimate from published per-hour figures, not a measurement of your phone. Background updates, photo
          backup and app installs are extra — the result adds a 15% allowance for them.
        </AppText>
      </View>
    </Screen>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <AppText variant={strong ? 'smallStrong' : 'small'} style={styles.flex}>
        {label}
      </AppText>
      <AppText variant={strong ? 'smallStrong' : 'small'}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.md },
  flex: { flex: 1 },
  profile: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  right: { alignItems: 'flex-end' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flexDirection: 'row', gap: spacing.md },
});
