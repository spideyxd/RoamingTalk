import { useState } from 'react';

import { Banner } from '@/components/feedback/banner';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/errors/app-error';
import { isValidEmail } from '@/features/checkout/domain/email';
import { useCheckoutPreferences } from '@/features/checkout/store/checkout-preferences';
import { useRecoverOrders } from '@/features/orders/hooks/use-orders';

export default function RecoverOrderScreen() {
  const lastEmail = useCheckoutPreferences((s) => s.lastEmail);
  const [email, setEmail] = useState(lastEmail);
  const [error, setError] = useState<string | null>(null);
  const recover = useRecoverOrders();

  const submit = () => {
    if (!isValidEmail(email)) {
      setError('Enter the email you paid with.');
      return;
    }
    setError(null);
    recover.mutate(email);
  };

  return (
    <Screen>
      <AppText>
        Enter the email you paid with. We will send every order link to that address — the list is never shown on
        screen.
      </AppText>
      <TextField
        label="Email used at checkout"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={submit}
        error={error}
      />
      <Button label="Email my order links" loading={recover.isPending} onPress={submit} />
      {recover.isSuccess ? (
        <Banner
          tone="success"
          title="Check your inbox"
          message="If there are orders for this address, the links are on their way. Check Spam if nothing arrives in a few minutes."
        />
      ) : null}
      {recover.isError ? <Banner tone="danger" message={toUserMessage(recover.error)} /> : null}
    </Screen>
  );
}
