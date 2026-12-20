import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { hrefForSitePath } from '@/features/content/utils/site-links';
import { calculateImeiFee, IMEI_COUNTRIES, type ImeiCountryCode } from '@/features/tools/domain/imei-fee';
import { spacing } from '@/theme/tokens';

const usd = (n: number) => `$${n.toFixed(2)}`;

export default function ImeiFeeScreen() {
  const router = useRouter();
  const [code, setCode] = useState<ImeiCountryCode>('ID');
  const [value, setValue] = useState('800');
  const country = IMEI_COUNTRIES.find((c) => c.code === code) ?? IMEI_COUNTRIES[0];
  const result = calculateImeiFee(country, Number(value.replace(',', '.')));

  return (
    <Screen>
      <AppText color="textMuted">
        Five countries can charge you for the handset you already own. The formulas come from each regulator’s own
        document, read 10 Aug 2026 — where a regulator publishes no rate, this calculator says so instead of inventing
        one. Nothing you enter leaves your phone.
      </AppText>

      <SegmentedControl
        options={IMEI_COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.name}` }))}
        value={code}
        onChange={setCode}
        accessibilityLabel="Country"
      />

      {country.rule.kind === 'formula' ? (
        <TextField
          label="Declared value of the phone, USD"
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          inputMode="decimal"
        />
      ) : null}

      <Card tone="accent" style={styles.gap} accessibilityLiveRegion="polite">
        {result.kind === 'formula' ? (
          result.dutiableUsd === 0 ? (
            <>
              <AppText variant="title" color="onAccentSoft">Nothing to pay.</AppText>
              <AppText color="onAccentSoft">
                A phone declared at {usd(result.declaredUsd)} sits inside the {usd(result.allowanceUsd)} allowance.
              </AppText>
            </>
          ) : (
            <>
              <AppText variant="title" color="onAccentSoft">{usd(result.totalUsd)} in duty and VAT</AppText>
              <Line label="Declared value" value={usd(result.declaredUsd)} />
              <Line label="Less allowance" value={`−${usd(result.allowanceUsd)}`} />
              <Line label="Dutiable value" value={usd(result.dutiableUsd)} />
              <Line label={`Duty ${result.dutyPct}%`} value={usd(result.dutyUsd)} />
              <Line label="VAT base (×11/12)" value={usd(result.vatBaseUsd)} />
              <Line label={`VAT ${result.vatPct}%`} value={usd(result.vatUsd)} />
              <Line label="Total" value={usd(result.totalUsd)} strong />
              <AppText variant="small" color="onAccentSoft">
                {result.note} That is {((result.totalUsd / result.dutiableUsd) * 100).toFixed(1)}% of the amount above the
                allowance.
              </AppText>
            </>
          )
        ) : (
          <>
            <AppText variant="title" color="onAccentSoft">
              {result.kind === 'flat'
                ? result.figures.join(' or ')
                : result.kind === 'none'
                  ? 'No fee published.'
                  : 'The regulator publishes no rate.'}
            </AppText>
            <AppText color="onAccentSoft">{result.note}</AppText>
          </>
        )}
      </Card>

      <Button label={`Read the ${country.name} rule`} variant="secondary" onPress={() => router.push(hrefForSitePath(country.sourcePath))} />
      <AppText variant="caption" color="textMuted">
        An estimate from published formulas, not a customs quote. Rates and thresholds change without notice — check the
        regulator before you rely on a number here.
      </AppText>
    </Screen>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <AppText variant={strong ? 'smallStrong' : 'small'} color="onAccentSoft" style={styles.flex}>
        {label}
      </AppText>
      <AppText variant={strong ? 'smallStrong' : 'small'} color="onAccentSoft">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.sm },
  flex: { flex: 1 },
  line: { flexDirection: 'row', gap: spacing.md },
});
