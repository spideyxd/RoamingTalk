import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Banner } from '@/components/feedback/banner';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/errors/app-error';
import { signInSchema } from '@/features/authentication/schemas/auth';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { fieldErrors, type FieldErrors } from '@/features/authentication/utils/field-errors';

export default function SignInScreen() {
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = signInSchema.safeParse({ email, password });
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
    setSubmitError(null);
    if (!parsed.success) return;
    setBusy(true);
    try {
      await signIn(parsed.data);
      router.back();
    } catch (error) {
      setSubmitError(toUserMessage(error, 'Could not sign in. Check your email and password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppText color="textMuted">
        An account is optional. Every order works with just an email, and order links can always be re-sent.
      </AppText>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        error={errors.email}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={errors.password}
      />
      {submitError ? <Banner tone="danger" message={submitError} /> : null}
      <Button label="Sign in" loading={busy} onPress={() => void submit()} />
      <Button label="Create an account" variant="ghost" onPress={() => router.replace('/auth/sign-up')} />
    </Screen>
  );
}
