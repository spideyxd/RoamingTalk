import { marked, type Token, type Tokens } from 'marked';
import { memo, useMemo, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { fontFamily, radius, spacing, typography } from '@/theme/tokens';
import type { ThemeColors } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

type KnownToken =
  | Tokens.Paragraph
  | Tokens.Heading
  | Tokens.List
  | Tokens.Blockquote
  | Tokens.Table
  | Tokens.Code
  | Tokens.Hr
  | Tokens.Space
  | Tokens.HTML
  | Tokens.Text
  | Tokens.Strong
  | Tokens.Em
  | Tokens.Del
  | Tokens.Codespan
  | Tokens.Link
  | Tokens.Image
  | Tokens.Br
  | Tokens.Escape;

const KNOWN = new Set<string>([
  'paragraph', 'heading', 'list', 'blockquote', 'table', 'code', 'hr', 'space', 'html',
  'text', 'strong', 'em', 'del', 'codespan', 'link', 'image', 'br', 'escape',
]);

// marked's Token union includes a catch-all `Generic` type, so narrowing needs this guard.
function known(token: Token): KnownToken | null {
  return KNOWN.has(token.type) ? (token as KnownToken) : null;
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m);
const stripHtml = (s: string) => decode(s.replace(/<[^>]+>/g, '')).trim();

interface RenderContext {
  colors: ThemeColors;
  onLinkPress: (href: string) => void;
}

function renderInline(tokens: Token[] | undefined, ctx: RenderContext, keyPrefix: string): ReactNode[] {
  if (!tokens) return [];
  return tokens.map((raw, i) => {
    const key = `${keyPrefix}-${i}`;
    const token = known(raw);
    if (!token) return raw.raw;
    switch (token.type) {
      case 'text':
        return token.tokens ? (
          <Text key={key}>{renderInline(token.tokens, ctx, key)}</Text>
        ) : (
          decode(token.text)
        );
      case 'escape':
        return decode(token.text);
      case 'strong':
        return (
          <Text key={key} style={styles.strong}>
            {renderInline(token.tokens, ctx, key)}
          </Text>
        );
      case 'em':
        return (
          <Text key={key} style={styles.em}>
            {renderInline(token.tokens, ctx, key)}
          </Text>
        );
      case 'del':
        return (
          <Text key={key} style={styles.del}>
            {renderInline(token.tokens, ctx, key)}
          </Text>
        );
      case 'codespan':
        return (
          <Text key={key} style={[styles.code, { backgroundColor: ctx.colors.surfaceAlt }]}>
            {decode(token.text)}
          </Text>
        );
      case 'link':
        return (
          <Text
            key={key}
            accessibilityRole="link"
            onPress={() => ctx.onLinkPress(token.href)}
            style={[styles.link, { color: ctx.colors.link }]}>
            {renderInline(token.tokens, ctx, key)}
          </Text>
        );
      case 'br':
        return '\n';
      case 'image':
        return token.text ? decode(token.text) : null;
      case 'html':
        return stripHtml(token.text);
      default:
        return null;
    }
  });
}

function renderBlocks(tokens: Token[], ctx: RenderContext, keyPrefix: string): ReactNode[] {
  return tokens.map((raw, i) => {
    const key = `${keyPrefix}-${i}`;
    const token = known(raw);
    if (!token) return null;
    switch (token.type) {
      case 'space':
        return null;
      case 'heading': {
        const variant = token.depth <= 2 ? 'heading' : 'subheading';
        return (
          <AppText key={key} variant={variant} accessibilityRole="header" style={styles.heading}>
            {renderInline(token.tokens, ctx, key)}
          </AppText>
        );
      }
      case 'paragraph':
        return (
          <AppText key={key} selectable>
            {renderInline(token.tokens, ctx, key)}
          </AppText>
        );
      case 'text':
        return <AppText key={key}>{token.tokens ? renderInline(token.tokens, ctx, key) : decode(token.text)}</AppText>;
      case 'blockquote':
        return (
          <View key={key} style={[styles.quote, { borderLeftColor: ctx.colors.accent }]}>
            {renderBlocks(token.tokens, ctx, key)}
          </View>
        );
      case 'list':
        return (
          <View key={key} style={styles.list}>
            {token.items.map((item, idx) => (
              <View key={`${key}-${idx}`} style={styles.listItem}>
                <AppText color="textMuted" style={styles.bullet}>
                  {token.ordered ? `${(typeof token.start === 'number' ? token.start : 1) + idx}.` : '•'}
                </AppText>
                <View style={styles.listBody}>{renderBlocks(item.tokens, ctx, `${key}-${idx}`)}</View>
              </View>
            ))}
          </View>
        );
      case 'table':
        return <MarkdownTable key={key} token={token} ctx={ctx} keyPrefix={key} />;
      case 'code':
        return (
          <View key={key} style={[styles.codeBlock, { backgroundColor: ctx.colors.surfaceAlt }]}>
            <Text style={[styles.code, { color: ctx.colors.text }]}>{token.text}</Text>
          </View>
        );
      case 'hr':
        return <View key={key} style={[styles.hr, { backgroundColor: ctx.colors.border }]} />;
      case 'html': {
        const text = stripHtml(token.text);
        return text ? <AppText key={key}>{text}</AppText> : null;
      }
      default:
        return null;
    }
  });
}

function MarkdownTable({ token, ctx, keyPrefix }: { token: Tokens.Table; ctx: RenderContext; keyPrefix: string }) {
  const cellStyle = [styles.cell, { borderColor: ctx.colors.border }];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator style={[styles.table, { borderColor: ctx.colors.border }]}>
      <View>
        <View style={[styles.row, { backgroundColor: ctx.colors.surfaceAlt }]}>
          {token.header.map((cell, c) => (
            <View key={c} style={cellStyle}>
              <AppText variant="smallStrong">{renderInline(cell.tokens, ctx, `${keyPrefix}-h${c}`)}</AppText>
            </View>
          ))}
        </View>
        {token.rows.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((cell, c) => (
              <View key={c} style={cellStyle}>
                <AppText variant="small">{renderInline(cell.tokens, ctx, `${keyPrefix}-${r}-${c}`)}</AppText>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

interface MarkdownProps {
  source: string;
  onLinkPress: (href: string) => void;
}

/** Renders site markdown with native components; links are routed by the caller. */
export const Markdown = memo(function Markdown({ source, onLinkPress }: MarkdownProps) {
  const { colors } = useAppTheme();
  const tokens = useMemo(() => marked.lexer(source, { gfm: true }), [source]);
  return <View style={styles.root}>{renderBlocks(tokens, { colors, onLinkPress }, 'md')}</View>;
});

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  heading: { marginTop: spacing.md },
  strong: { fontWeight: '700' },
  em: { fontStyle: 'italic' },
  del: { textDecorationLine: 'line-through' },
  link: { textDecorationLine: 'underline' },
  code: { fontFamily: fontFamily?.mono, fontSize: 14 },
  codeBlock: { padding: spacing.md, borderRadius: radius.sm },
  quote: { borderLeftWidth: 3, paddingLeft: spacing.md, gap: spacing.sm },
  list: { gap: spacing.sm },
  listItem: { flexDirection: 'row', gap: spacing.sm },
  bullet: { minWidth: 18, ...typography.body },
  listBody: { flex: 1, gap: spacing.xs },
  hr: { height: StyleSheet.hairlineWidth, marginVertical: spacing.sm },
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm },
  row: { flexDirection: 'row' },
  cell: { width: 168, padding: spacing.sm, borderRightWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
});
