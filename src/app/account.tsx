import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/features/authentication/store/auth-store';

export default function AccountScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const [busy, setBusy] = useState(false);

  if (!user) return <Redirect href="/auth/sign-in" />;

  return (
    <Screen>
      <Card>
        <AppText variant="heading">{user.name || 'Your account'}</AppText>
        <AppText color="textMuted">{user.email}</AppText>
      </Card>
      <Button label="My orders" variant="secondary" onPress={() => router.push('/orders')} />
      <Button
        label="Sign out"
        variant="danger"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await signOut();
          router.back();
        }}
      />
    </Screen>
  );
}
