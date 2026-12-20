import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { normalizeSearch } from '@/utils/text';
import { minTouchTarget, radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';
import { AppText } from './app-text';
import { Button } from './button';
import { Icon } from './icon';
import { ListDivider, ListRow } from './list-row';
import { SearchBar } from './search-bar';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

interface SelectFieldProps {
  label: string;
  placeholder: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  searchPlaceholder?: string;
}

/** A field that opens a searchable list in a sheet — the native replacement for a long <select>. */
export function SelectField({ label, placeholder, options, value, onChange, searchPlaceholder }: SelectFieldProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return options;
    return options.filter((o) => normalizeSearch(`${o.label} ${o.group ?? ''}`).includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="smallStrong">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint="Opens a searchable list"
        onPress={() => setOpen(true)}
        style={[styles.field, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText style={styles.flex} color={selected ? 'text' : 'textMuted'} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </AppText>
        <Icon name="chevronRight" size={16} color={colors.textMuted} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom }]}>
          <View style={styles.sheetHeader}>
            <AppText variant="heading" style={styles.flex}>
              {label}
            </AppText>
            <Button label="Close" variant="ghost" size="sm" onPress={close} />
          </View>
          <View style={styles.search}>
            <SearchBar value={query} onChangeText={setQuery} placeholder={searchPlaceholder ?? 'Search'} autoFocus />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={ListDivider}
            renderItem={({ item }) => (
              <ListRow
                title={item.label}
                subtitle={item.group}
                showChevron={false}
                trailing={item.value === value ? <Icon name="check" color={colors.success} /> : undefined}
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
              />
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouchTarget + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  sheet: { flex: 1 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, paddingBottom: spacing.sm },
  search: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
});
