import { Text, type TextProps } from 'react-native';

import type { ThemeColors, TypographyVariant } from '@/theme/tokens';
import { typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: keyof ThemeColors;
  align?: 'left' | 'center' | 'right';
}

export function AppText({ variant = 'body', color = 'text', align, style, ...rest }: AppTextProps) {
  const { colors } = useAppTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[typography[variant], { color: colors[color] }, align ? { textAlign: align } : null, style]}
      {...rest}
    />
  );
}
