import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { ListRow } from '@/components/ui/list-row';
import { spacing } from '@/theme/tokens';
import type { CatalogEntry } from '../types/content';

interface CatalogRowProps {
  entry: CatalogEntry;
  onPress: (entry: CatalogEntry) => void;
}

function subtitleFor(entry: CatalogEntry): string {
  if (entry.kind === 'device') return entry.hint.replace(/^phone · /, '');
  const parts = entry.hint.split(' · ').filter((p) => p !== 'guide' && p !== 'rules');
  return parts.join(' · ') || (entry.kind === 'region' ? 'Regional plan' : '');
}

export const CatalogRow = memo(function CatalogRow({ entry, onPress }: CatalogRowProps) {
  const isNoEsim = entry.kind === 'device' && /no eSIM/i.test(entry.hint);
  return (
    <ListRow
      title={entry.name}
      subtitle={subtitleFor(entry)}
      leading={
        <View style={styles.flag}>
          <AppText variant="heading" accessibilityElementsHidden>
            {entry.flag || (entry.kind === 'region' ? '🌐' : '📍')}
          </AppText>
        </View>
      }
      trailing={
        entry.badge === 'rules' ? (
          <Badge label="Rules" tone="warn" />
        ) : entry.badge === 'guide' ? (
          <Badge label="Guide" tone="success" />
        ) : isNoEsim ? (
          <Badge label="No eSIM" tone="danger" />
        ) : undefined
      }
      onPress={() => onPress(entry)}
    />
  );
});

const styles = StyleSheet.create({ flag: { width: 32, alignItems: 'center', marginRight: spacing.xxs } });
