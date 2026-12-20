import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Banner } from '@/components/feedback/banner';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/errors/app-error';
import { signUpSchema } from '@/features/authentication/schemas/auth';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { fieldErrors, type FieldErrors } from '@/features/authentication/utils/field-errors';
import { useOpenLink } from '@/features/content/hooks/use-open-link';

export default function SignUpScreen() {
  const router = useRouter();
  const openLink = useOpenLink();
  const signUp = useAuthStore((s) => s.signUp);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = signUpSchema.safeParse({ name: name || undefined, email, password });
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
    setSubmitError(null);
    if (!parsed.success) return;
    setBusy(true);
    try {
      await signUp(parsed.data);
      router.back();
    } catch (error) {
      setSubmitError(toUserMessage(error, 'Could not create the account. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <TextField label="Name (optional)" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={errors.name} />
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
        autoComplete="new-password"
        textContentType="newPassword"
        hint="At least 10 characters, with a letter and a number."
        error={errors.password}
      />
      {submitError ? <Banner tone="danger" message={submitError} /> : null}
      <Button label="Create account" loading={busy} onPress={() => void submit()} />
      <Button label="Terms" variant="ghost" size="sm" onPress={() => openLink('/terms/')} />
    </Screen>
  );
}
