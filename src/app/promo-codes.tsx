import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { LoadingState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/errors/app-error';
import { usePublicPromo } from '@/features/checkout/hooks/use-checkout';
import { activePromo, useCheckoutPreferences } from '@/features/checkout/store/checkout-preferences';
import { ContentArticle } from '@/features/content/components/content-article';
import { usePage } from '@/features/content/hooks/use-content';
import { spacing } from '@/theme/tokens';

export default function PromoCodesScreen() {
  const router = useRouter();
  const live = usePublicPromo();
  const page = usePage('/promo-codes/');
  const savedPromo = useCheckoutPreferences((s) => s.savedPromo);
  const savePromo = useCheckoutPreferences((s) => s.savePromo);
  const clearPromo = useCheckoutPreferences((s) => s.clearPromo);
  const [code, setCode] = useState('');
  const saved = activePromo(savedPromo);

  return (
    <Screen>
      <Card>
        <AppText variant="subheading">Running right now</AppText>
        {live.isPending ? (
          <LoadingState label="Checking the payment system" />
        ) : live.isError ? (
          <Banner tone="warn" message={toUserMessage(live.error, 'Could not reach the payment system. Check your connection.')} />
        ) : live.data ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="title">{live.data.code}</AppText>
            <AppText color="textMuted">{live.data.label}</AppText>
            <Button
              label={saved === live.data.code ? 'Applied to your next order' : 'Apply to my next order'}
              variant="accent"
              disabled={saved === live.data.code}
              onPress={() => live.data && savePromo(live.data.code)}
            />
          </View>
        ) : (
          <AppText color="textMuted">No public code is running at the moment.</AppText>
        )}
      </Card>

      <Card>
        <TextField
          label="Have a code?"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={40}
          placeholder="Promo code"
          hint="It is checked at checkout and stays applied for 30 days."
        />
        <Button label="Save code" variant="secondary" disabled={!code.trim()} onPress={() => { savePromo(code); setCode(''); }} />
        {saved ? (
          <Banner tone="success" title={`${saved} will be applied at checkout`}>
            <Button label="Remove" variant="ghost" size="sm" onPress={clearPromo} />
          </Banner>
        ) : null}
      </Card>

      {page.data ? <ContentArticle page={page.data} showTitle={false} /> : null}
      <Button label="Browse destinations" onPress={() => router.push('/destinations')} />
    </Screen>
  );
}
