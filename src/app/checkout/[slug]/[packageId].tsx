import * as Device from 'expo-device';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { EmptyState, LoadingState } from '@/components/feedback/states';
import { Screen, ScreenFooter } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/errors/app-error';
import { logger } from '@/core/logging/logger';
import { useIsOnline } from '@/core/network/use-is-online';
import { deviceEsimHint } from '@/features/checkout/domain/device-hint';
import { suggestEmail, validateCheckoutForm, type CheckoutFormError } from '@/features/checkout/domain/email';
import { upsellFor } from '@/features/checkout/domain/upsell';
import { useFxRate, useQuote, useStartCheckout } from '@/features/checkout/hooks/use-checkout';
import { payApi } from '@/features/checkout/services/pay-api';
import { activePromo, useCheckoutPreferences } from '@/features/checkout/store/checkout-preferences';
import { useCatalogEntry, useDestinationFacts, usePage, usePlan } from '@/features/content/hooks/use-content';
import { useOpenLink } from '@/features/content/hooks/use-open-link';
import { destinationName } from '@/features/destinations/domain/destination';
import { clockLabel, formatDays, formatUsd, toPlan } from '@/features/destinations/domain/plans';
import { radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

function deviceOs(): 'ios' | 'android' | 'other' {
  if (Device.osName === 'iOS' || Device.osName === 'iPadOS') return 'ios';
  if (Device.osName === 'Android') return 'android';
  return 'other';
}

export default function CheckoutScreen() {
  const { slug, packageId } = useLocalSearchParams<{ slug: string; packageId: string }>();
  const router = useRouter();
  const openLink = useOpenLink();
  const { colors } = useAppTheme();
  const online = useIsOnline();

  const destinationPath = `/destinations/${slug}/`;
  const planRow = usePlan(slug, packageId);
  const facts = useDestinationFacts(slug);
  const entry = useCatalogEntry(destinationPath);
  const page = usePage(destinationPath);
  const plan = useMemo(() => (planRow.data ? toPlan(planRow.data) : null), [planRow.data]);

  const prefs = useCheckoutPreferences();
  const initialPromo = activePromo(prefs.savedPromo);
  const [email, setEmail] = useState(prefs.lastEmail);
  const [recipientOpen, setRecipientOpen] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [promoOpen, setPromoOpen] = useState(Boolean(initialPromo));
  const [promoInput, setPromoInput] = useState(initialPromo ?? '');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(initialPromo);
  const [formError, setFormError] = useState<CheckoutFormError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const quote = useQuote(packageId, plan?.countryParam ?? slug, appliedPromo);
  const fx = useFxRate(prefs.currency);
  const checkout = useStartCheckout();
  const hint = useMemo(() => deviceEsimHint(deviceOs(), Device.modelName), []);

  if (planRow.isPending) return <LoadingState />;
  if (!plan) {
    return (
      <Screen>
        <EmptyState
          title="This plan is no longer listed"
          message="Pick another plan on the country page."
          actionLabel="Back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const name = destinationName(entry.data ?? null, page.data ?? null, slug);
  const livePriceCents = quote.data?.amountCents ?? null;
  const promoValid = Boolean(appliedPromo && quote.data?.valid);
  const listedPriceChanged = quote.data && !appliedPromo && quote.data.amountCents !== plan.listedPriceCents;
  const emailSuggestion = suggestEmail(email);
  const upsell =
    livePriceCents !== null && !promoValid ? upsellFor(plan, facts.data?.upsell ?? null, livePriceCents) : null;
  const localPrice =
    fx.data && livePriceCents !== null ? `≈ ${((livePriceCents / 100) * fx.data.rate).toFixed(2)} ${fx.data.currency}` : null;

  const resend = async () => {
    try {
      await payApi.recoverOrders(email.trim());
      setNotice('We have emailed the link to your order to this address. Check Spam if it is not there in a few minutes.');
    } catch (err) {
      setNotice(toUserMessage(err));
    }
  };

  const pay = async (force = false) => {
    const error = validateCheckoutForm(email, recipientOpen ? recipient : null);
    setFormError(error);
    setNotice(null);
    if (error || livePriceCents === null) return;
    try {
      const result = await checkout.mutateAsync({
        packageId: plan.packageId,
        country: plan.countryParam,
        email: email.trim(),
        promo: promoValid && quote.data?.code ? quote.data.code : undefined,
        recipient: recipientOpen && recipient.trim() ? recipient.trim() : undefined,
        force,
        destinationSlug: slug,
        destinationName: name,
        planTitle: plan.title,
        amountCents: livePriceCents,
      });
      if (result.kind === 'duplicate') {
        Alert.alert(
          'Already bought?',
          'This email already paid for this same plan less than an hour ago. If the QR code email has not arrived, check Spam — or we can email the order link again.',
          [
            { text: 'Email me the link', onPress: () => void resend() },
            { text: 'Buy a second eSIM', style: 'destructive', onPress: () => void pay(true) },
            { text: 'Cancel', style: 'cancel' },
          ],
        );
        return;
      }
      prefs.rememberEmail(email);
      // The order screen polls the server; it is the only place payment success is decided.
      router.replace({ pathname: '/order/[id]', params: { id: result.orderId } });
      await WebBrowser.openBrowserAsync(result.url);
    } catch (err) {
      logger.warn('Checkout failed', { error: String(err) });
    }
  };

  return (
    <Screen
      footer={
        <ScreenFooter>
          <Button
            label={livePriceCents !== null ? `Pay ${formatUsd(livePriceCents)}` : 'Continue to payment'}
            subtitle="Apple Pay, Google Pay or card · Stripe"
            variant="accent"
            fullWidth
            loading={checkout.isPending}
            disabled={online === false || quote.isPending || livePriceCents === null}
            onPress={() => void pay()}
          />
        </ScreenFooter>
      }>
      <Stack.Screen options={{ title: `eSIM for ${name}` }} />

      <View style={styles.head}>
        <AppText style={styles.flag} accessibilityElementsHidden>
          {entry.data?.flag || '🌐'}
        </AppText>
        <View style={styles.flex}>
          <AppText variant="heading">eSIM for {name}</AppText>
          {facts.data?.network ? (
            <AppText variant="small" color="textMuted">
              {facts.data.network}
            </AppText>
          ) : null}
        </View>
        <View style={styles.price}>
          <AppText variant="price" accessibilityLabel={livePriceCents !== null ? `Price ${formatUsd(livePriceCents)}` : 'Checking price'}>
            {livePriceCents !== null ? formatUsd(livePriceCents) : '…'}
          </AppText>
          {localPrice ? (
            <AppText variant="caption" color="textMuted">
              {localPrice}
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={styles.chips}>
        <Chip
          icon="data"
          value={plan.data.label}
          sub={plan.data.unlimited ? 'no data cap' : plan.data.includesVoice ? 'of data, plus minutes and SMS' : 'of data'}
        />
        <Chip icon="clock" value={formatDays(plan.days)} sub={clockLabel(plan.clock)} />
      </View>

      {online === false ? (
        <Banner
          tone="warn"
          icon="wifiOff"
          title="You’re offline"
          message="Buying needs a connection — nothing is charged until the payment page opens."
        />
      ) : null}
      {quote.isError ? (
        <Banner tone="danger" title="Could not confirm the price" message={toUserMessage(quote.error)}>
          <Button label="Try again" size="sm" variant="secondary" onPress={() => void quote.refetch()} />
        </Banner>
      ) : null}
      {listedPriceChanged ? (
        <Banner
          tone="info"
          message={`The price changed since this list was saved: ${formatUsd(quote.data.amountCents)} now (listed ${formatUsd(plan.listedPriceCents)}).`}
        />
      ) : null}

      {facts.data?.notes.map((note) => (
        <AppText key={note} variant="small" color="textMuted">
          {note}
        </AppText>
      ))}
      {facts.data?.coverage ? (
        <AppText variant="small">
          Works in <AppText variant="smallStrong">{facts.data.coverage.count} countries</AppText> on one profile.
          {facts.data.coverage.missing.length ? ` Not covered: ${facts.data.coverage.missing.join(', ')}.` : ''}
        </AppText>
      ) : null}
      {facts.data?.notCovered.map((note) => (
        <AppText key={note} variant="small">
          <AppText variant="smallStrong">Not covered: </AppText>
          {note}
        </AppText>
      ))}

      {upsell ? (
        <Card tone="accent">
          <AppText variant="small" color="onAccentSoft">
            <AppText variant="smallStrong" color="onAccentSoft">
              {upsell.title}
            </AppText>{' '}
            for {upsell.priceLabel}: +{formatUsd(upsell.extraCents)}, {upsell.multiplier}× the data.
          </AppText>
          <Button
            label="Switch"
            size="sm"
            variant="secondary"
            onPress={() => router.setParams({ packageId: upsell.packageId })}
          />
        </Card>
      ) : null}

      {hint ? (
        <View style={[styles.hint, { backgroundColor: hint.state === 'ok' ? colors.successSoft : colors.warnSoft }]}>
          <Icon name={hint.state === 'ok' ? 'check' : 'help'} color={hint.state === 'ok' ? colors.success : colors.warn} />
          <View style={styles.flex}>
            <AppText variant="small">{hint.text}</AppText>
            <Button label="Phone list" variant="ghost" size="sm" onPress={() => router.push('/devices')} />
          </View>
        </View>
      ) : null}

      <View style={styles.form}>
        <TextField
          label="Email for the QR code"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          autoCorrect={false}
          error={formError?.field === 'email' ? formError.message : null}
        />
        {emailSuggestion ? (
          <Button
            label={`Did you mean ${emailSuggestion}?`}
            variant="ghost"
            size="sm"
            onPress={() => setEmail(emailSuggestion)}
          />
        ) : null}

        {recipientOpen ? (
          <TextField
            label="Their email (the QR goes there too)"
            value={recipient}
            onChangeText={setRecipient}
            placeholder="friend@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={formError?.field === 'recipient' ? formError.message : null}
          />
        ) : null}

        {promoOpen ? (
          <View style={styles.promoRow}>
            <View style={styles.flex}>
              <TextField
                label="Promo code"
                value={promoInput}
                onChangeText={(t) => setPromoInput(t.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={40}
                placeholder="Promo code"
              />
            </View>
            <Button
              label="Apply"
              variant="secondary"
              disabled={!promoInput.trim()}
              onPress={() => setAppliedPromo(promoInput.trim().toUpperCase())}
            />
          </View>
        ) : null}
        {appliedPromo && quote.data ? (
          <AppText variant="small" color={quote.data.valid ? 'success' : 'danger'}>
            {quote.data.valid
              ? `${quote.data.label ?? 'Discount'} with ${quote.data.code ?? appliedPromo} — you save ${formatUsd(quote.data.discountCents)}`
              : (quote.data.reason ?? 'This promo code is not valid')}
          </AppText>
        ) : null}

        <View style={styles.links}>
          {!promoOpen ? (
            <Button label="Have a promo code?" variant="ghost" size="sm" onPress={() => setPromoOpen(true)} />
          ) : null}
          <Button
            label={recipientOpen ? 'Just for me' : 'Buying for someone else?'}
            variant="ghost"
            size="sm"
            onPress={() => setRecipientOpen((v) => !v)}
          />
        </View>
      </View>

      {checkout.isError ? (
        <Banner
          tone="danger"
          message={toUserMessage(
            checkout.error,
            'Could not open the payment page — nothing was charged. Try again in a minute or reply to any of our emails.',
          )}
        />
      ) : null}
      {notice ? <Banner tone="info" message={notice} /> : null}

      <AppText variant="caption" color="textMuted">
        Payment opens on Stripe’s secure page; card details never reach this app. By paying you accept the{' '}
        <AppText variant="caption" color="link" onPress={() => openLink('/terms/')}>
          Terms
        </AppText>{' '}
        and the{' '}
        <AppText variant="caption" color="link" onPress={() => openLink('/refund-policy/')}>
          Refund policy
        </AppText>
        .
      </AppText>
    </Screen>
  );
}

function Chip({ icon, value, sub }: { icon: 'data' | 'clock'; value: string; sub: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Icon name={icon} color={colors.accentStrong} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{value}</AppText>
        <AppText variant="caption" color="textMuted">
          {sub}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flag: { fontSize: 36, lineHeight: 44 },
  flex: { flex: 1 },
  price: { alignItems: 'flex-end', minWidth: 80 },
  chips: { flexDirection: 'row', gap: spacing.md },
  chip: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  hint: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  form: { gap: spacing.md },
  promoRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
