import { StyleSheet, View } from 'react-native';

import { Markdown } from '@/components/markdown/markdown';
import { AppText } from '@/components/ui/app-text';
import { spacing } from '@/theme/tokens';
import { useOpenLink } from '../hooks/use-open-link';
import type { Page } from '../types/content';
import { formatCheckedDate } from '../utils/dates';

interface ContentArticleProps {
  page: Page;
  showTitle?: boolean;
}

export function ContentArticle({ page, showTitle = true }: ContentArticleProps) {
  const openLink = useOpenLink();
  return (
    <View style={styles.wrap}>
      {showTitle ? (
        <AppText variant="title" accessibilityRole="header">
          {page.title}
        </AppText>
      ) : null}
      {page.description ? (
        <AppText variant="bodyStrong" color="textMuted">
          {page.description}
        </AppText>
      ) : null}
      {page.updated ? (
        <AppText variant="caption" color="textMuted">
          Updated {formatCheckedDate(page.updated)}
        </AppText>
      ) : null}
      {page.body ? <Markdown source={page.body} onLinkPress={openLink} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.md } });
