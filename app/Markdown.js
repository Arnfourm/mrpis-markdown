import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { marked } from 'marked';

// SVG загружается как текст и рисуется через react-native-svg, остальные форматы через Image
function Picture({ uri, alt }) {
  const maxWidth = useWindowDimensions().width - 32;
  const [svg, setSvg] = useState(null);
  const isSvg = uri.toLowerCase().endsWith('.svg');

  useEffect(() => {
    if (!isSvg) return;
    fetch(uri)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((xml) => {
        const w = Number(/<svg[^>]*\swidth="(\d+)/.exec(xml)?.[1]) || maxWidth;
        const h = Number(/<svg[^>]*\sheight="(\d+)/.exec(xml)?.[1]) || w;
        const width = Math.min(w, maxWidth);
        setSvg({ xml: xml.replace(/Arial, sans-serif/g, 'Arial'), width, height: (width * h) / w });
      })
      .catch(() => setSvg(false));
  }, [uri]);

  if (!isSvg) {
    return <Image source={{ uri }} accessibilityLabel={alt} resizeMode="contain" style={{ width: maxWidth, height: 220 }} />;
  }
  if (svg === false) return <Text style={styles.text}>[{alt}]</Text>;
  return svg ? <SvgXml xml={svg.xml} width={svg.width} height={svg.height} accessibilityLabel={alt} /> : null;
}

const isPicture = (t) =>
  t.type === 'image' || (t.type === 'link' && t.tokens?.length === 1 && t.tokens[0].type === 'image');

export default function Markdown({ text, pageUrl, onLink }) {
  const inline = (tokens = []) =>
    tokens.map((t, i) => {
      switch (t.type) {
        case 'strong': return <Text key={i} style={styles.bold}>{inline(t.tokens)}</Text>;
        case 'em': return <Text key={i} style={styles.italic}>{inline(t.tokens)}</Text>;
        case 'del': return <Text key={i} style={styles.strike}>{inline(t.tokens)}</Text>;
        case 'codespan': return <Text key={i} style={styles.code}>{t.text}</Text>;
        case 'br': return '\n';
        case 'link': return <Text key={i} style={styles.link} onPress={() => onLink(t.href)}>{inline(t.tokens)}</Text>;
        default: return t.tokens ? <Text key={i}>{inline(t.tokens)}</Text> : t.text;
      }
    });

  const picture = (t, key) => {
    const image = t.type === 'link' ? t.tokens[0] : t;
    const node = <Picture uri={new URL(image.href, pageUrl).href} alt={image.text} />;
    if (t.type !== 'link') return <View key={key} style={styles.block}>{node}</View>;
    return (
      <Pressable key={key} style={styles.block} onPress={() => onLink(t.href)}>
        <View pointerEvents="none">{node}</View>
      </Pressable>
    );
  };

  const paragraph = (token, key, style = styles.text) => {
    const tokens = token.tokens || [token];
    const pictures = tokens.filter(isPicture);
    const rest = tokens.filter((t) => !isPicture(t));
    return (
      <View key={key}>
        {pictures.map(picture)}
        {rest.some((t) => t.raw.trim()) && <Text style={style}>{inline(rest)}</Text>}
      </View>
    );
  };

  const table = (t, key) => (
    <ScrollView key={key} horizontal style={styles.block}>
      <View style={styles.table}>
        {[t.header, ...t.rows].map((row, r) => (
          <View key={r} style={[styles.row, r === 0 && styles.headRow]}>
            {row.map((cell, c) => (
              <View key={c} style={[styles.cell, { width: t.header.length > 2 ? 140 : 170 }]}>
                <Text style={[styles.cellText, r === 0 && styles.bold]}>{inline(cell.tokens)}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const blocks = (tokens) =>
    tokens.map((t, i) => {
      switch (t.type) {
        case 'heading':
          return paragraph(t, i, [styles.heading, { fontSize: [26, 21, 18, 16, 16, 16][t.depth - 1] }]);
        case 'paragraph':
        case 'text':
          return paragraph(t, i);
        case 'list':
          return (
            <View key={i} style={styles.list}>
              {t.items.map((item, n) => (
                <View key={n} style={styles.item}>
                  <Text style={styles.marker}>
                    {item.task ? (item.checked ? '☑' : '☐') : t.ordered ? `${(t.start || 1) + n}.` : '•'}
                  </Text>
                  <View style={styles.itemBody}>{blocks(item.tokens)}</View>
                </View>
              ))}
            </View>
          );
        case 'table': return table(t, i);
        case 'blockquote': return <View key={i} style={styles.quote}>{blocks(t.tokens)}</View>;
        case 'code': return <Text key={i} style={[styles.code, styles.block]}>{t.text}</Text>;
        case 'hr': return <View key={i} style={styles.hr} />;
        default: return null;
      }
    });

  return blocks(marked.lexer(text));
}

const styles = StyleSheet.create({
  block: { marginVertical: 8, alignSelf: 'flex-start' },
  text: { fontSize: 16, lineHeight: 23, color: '#222', marginVertical: 4 },
  heading: { fontWeight: '700', color: '#111', marginTop: 16, marginBottom: 6 },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  strike: { textDecorationLine: 'line-through' },
  link: { color: '#2f6fdd', textDecorationLine: 'underline' },
  code: { fontFamily: 'Menlo', backgroundColor: '#f2f2f4' },
  list: { marginVertical: 4 },
  item: { flexDirection: 'row' },
  marker: { width: 26, fontSize: 16, lineHeight: 23, marginVertical: 4, color: '#444' },
  itemBody: { flex: 1 },
  table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: '#ddd' },
  row: { flexDirection: 'row' },
  headRow: { backgroundColor: '#f2f4f8' },
  cell: { padding: 8, borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#ddd' },
  cellText: { fontSize: 14, color: '#222' },
  quote: { borderLeftWidth: 3, borderColor: '#2f6fdd', paddingLeft: 12 },
  hr: { height: 1, backgroundColor: '#ddd', marginVertical: 12 },
});
