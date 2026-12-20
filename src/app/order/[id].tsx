import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toUserMessage } from '@/core/errors/app-error';
import { useOpenLink } from '@/features/content/hooks/use-open-link';
import { formatCheckedDate } from '@/features/content/utils/dates';
import { formatUsd } from '@/features/destinations/domain/plans';
import { orderPhase, orderStatusCopy } from '@/features/orders/domain/order';
import { useOrder, useRecoverOrders, useRemoveOrder } from '@/features/orders/hooks/use-orders';
import { spacing } from '@/theme/tokens';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const openLink = useOpenLink();
  const order = useOrder(id);
  const recover = useRecoverOrders();
  const remove = useRemoveOrder();

  if (order.isPending) return <LoadingState label="Checking your order" />;
  if (order.isError) {
    return (
      <Screen>
        <ErrorState message="This order could not be read from your phone." onAction={() => void order.refetch()} />
      </Screen>
    );
  }
  if (!order.data) {
    return (
      <Screen>
        <EmptyState
          title="Order not on this phone"
          message="We can email every order link for your address."
          actionLabel="Find my order"
          onAction={() => router.replace('/order/recover')}
        />
      </Screen>
    );
  }

  const o = order.data;
  const copy = orderStatusCopy(o);
  const phase = orderPhase(o.status);

  const confirmRemove = () =>
    Alert.alert('Remove from this phone?', 'This only hides the order here. Your eSIM and emails are not affected.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove.mutate(o.id, { onSuccess: () => router.back() }) },
    ]);

  return (
    <Screen refreshing={order.isRefetching} onRefresh={() => void order.refetch()}>
      <Banner tone={copy.tone} title={copy.title} message={copy.message} />
      {o.liveStatusError ? (
        <Banner tone="warn" message={`Showing the last known status. ${o.liveStatusError}`} />
      ) : null}

      <Card>
        <AppText variant="heading">
          {o.destinationName} · {o.planTitle}
        </AppText>
        <View style={styles.rows}>
          <Row label="Amount" value={formatUsd(o.amountCents)} />
          <Row label="QR code sent to" value={o.email} />
          {o.recipient ? <Row label="Also sent to" value={o.recipient} /> : null}
          <Row label="Started" value={formatCheckedDate(o.createdAt)} />
        </View>
      </Card>

      {phase === 'awaiting_payment' && o.payUrl ? (
        <Button
          label="Continue to payment"
          variant="accent"
          onPress={() => {
            if (o.payUrl) void WebBrowser.openBrowserAsync(o.payUrl);
          }}
        />
      ) : null}

      {phase !== 'awaiting_payment' ? (
        <Card tone="muted">
          <AppText variant="subheading">Next steps</AppText>
          <AppText variant="small">
            Install the eSIM at home over Wi-Fi, before you fly. Screenshot the QR code and keep the email — it is the
            only copy if the phone resets.
          </AppText>
          <View style={styles.links}>
            <Button label="Install on iPhone" variant="secondary" size="sm" onPress={() => openLink('/guides/install-esim-iphone/')} />
            <Button label="Install on Android" variant="secondary" size="sm" onPress={() => openLink('/guides/install-esim-android/')} />
            <Button label="eSIM not working?" variant="secondary" size="sm" onPress={() => openLink('/guides/esim-not-working/')} />
          </View>
        </Card>
      ) : null}

      <Button
        label="Email me my order links"
        variant="secondary"
        icon="mail"
        loading={recover.isPending}
        onPress={() => recover.mutate(o.email)}
      />
      {recover.isSuccess ? (
        <Banner tone="success" message={`We have emailed every order link for ${o.email}. Check Spam if it is not there in a few minutes.`} />
      ) : null}
      {recover.isError ? <Banner tone="danger" message={toUserMessage(recover.error)} /> : null}

      <Button label="Contact support" variant="ghost" onPress={() => openLink('/contact/')} />
      <Button label="Remove from this phone" variant="ghost" onPress={confirmRemove} />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText variant="small" color="textMuted">
        {label}
      </AppText>
      <AppText variant="smallStrong" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: spacing.sm, marginTop: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
