import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorState, LoadingState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { SelectField } from '@/components/ui/select-field';
import { useEsimCheckData } from '@/features/content/hooks/use-content';
import { hrefForSitePath } from '@/features/content/utils/site-links';
import { checkEsim, type VerdictTone } from '@/features/tools/domain/esim-check';
import { radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

export default function EsimCheckScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const data = useEsimCheckData();
  const [model, setModel] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);

  const modelOptions = useMemo(
    () => (data.data?.models ?? []).map((m) => ({ value: m.value, label: m.label, group: m.group })),
    [data.data],
  );
  const countryOptions = useMemo(
    () =>
      Object.entries(data.data?.countryData ?? {})
        .map(([cc, c]) => ({ value: cc, label: `${c.flag} ${c.name}` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [data.data],
  );
  const verdict = data.data && model && country ? checkEsim(data.data, model, country) : null;

  if (data.isPending) return <LoadingState />;
  if (data.isError) return <ErrorState message="The compatibility data could not be read from this phone." />;

  const tone: Record<VerdictTone, { bg: string; fg: string; icon: 'check' | 'warning' | 'cancel' }> = {
    good: { bg: colors.successSoft, fg: colors.success, icon: 'check' },
    warn: { bg: colors.warnSoft, fg: colors.warn, icon: 'warning' },
    bad: { bg: colors.dangerSoft, fg: colors.danger, icon: 'cancel' },
  };

  return (
    <Screen>
      <AppText color="textMuted">
        Two answers decide it: does the phone support eSIM at all, and what does the destination’s catalogue entry
        demand of it. Both come from primary reading — the maker’s specification and the operator catalogue.
      </AppText>
      <Card style={styles.picker}>
        <SelectField
          label="Your phone"
          placeholder="Choose a model…"
          searchPlaceholder="Search a model"
          options={modelOptions}
          value={model}
          onChange={setModel}
        />
        <SelectField
          label="Destination"
          placeholder="Choose a country…"
          searchPlaceholder="Search a country"
          options={countryOptions}
          value={country}
          onChange={setCountry}
        />
      </Card>

      {verdict ? (
        <View style={styles.verdict} accessibilityLiveRegion="polite">
          {verdict.rows.map((row) => (
            <View key={row.title} style={[styles.row, { backgroundColor: tone[row.tone].bg }]}>
              <Icon name={tone[row.tone].icon} color={tone[row.tone].fg} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{row.title}</AppText>
                <AppText variant="small">{row.note}</AppText>
                {row.link ? (
                  <Button
                    label={row.link.label}
                    variant="ghost"
                    size="sm"
                    onPress={() => row.link && router.push(hrefForSitePath(row.link.path))}
                  />
                ) : null}
              </View>
            </View>
          ))}
          {verdict.buy ? (
            <Button label={verdict.buy.label} variant="accent" onPress={() => verdict.buy && router.push(hrefForSitePath(verdict.buy.path))} />
          ) : null}
          <Button label={verdict.readMore.label} variant="secondary" onPress={() => router.push(hrefForSitePath(verdict.readMore.path))} />
        </View>
      ) : null}

      <AppText variant="caption" color="textMuted">
        The eSIM floor — “An iPhone XS, iPhone XS Max, iPhone XR, or later” — and the two-active-eSIM threshold are
        quoted from Apple’s support articles. For Android, eSIM support varies by model and market; this tool says so
        instead of pretending to a list nobody publishes.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  picker: { gap: spacing.lg },
  verdict: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  flex: { flex: 1, gap: spacing.xs },
});
