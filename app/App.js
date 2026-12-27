import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Linking, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Markdown from './Markdown';
import { HOME, resolveLink } from './links';

function Reader() {
  const [history, setHistory] = useState([HOME]);
  const [page, setPage] = useState({ url: null, text: '', error: null });
  const [reload, setReload] = useState(0);
  const url = history[history.length - 1];
  const loading = page.url !== url;

  useEffect(() => {
    let cancelled = false;
    fetch(url, { headers: { 'Cache-Control': 'no-cache' } })
      .then((response) => {
        if (!response.ok) throw new Error(`Ошибка ${response.status}`);
        return response.text();
      })
      .then((text) => !cancelled && setPage({ url, text, error: null }))
      .catch((e) => !cancelled && setPage({ url, text: '', error: e.message }));
    return () => { cancelled = true; };
  }, [url, reload]);

  const openLink = (href) => {
    const target = resolveLink(href, url);
    if (target.external) Linking.openURL(target.url);
    else if (target.url !== url) setHistory([...history, target.url]);
  };

  const canGoBack = history.length > 1;
  const retry = () => {
    setPage({ url: null, text: '', error: null });
    setReload(reload + 1);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable disabled={!canGoBack} onPress={() => setHistory(history.slice(0, -1))} hitSlop={12}>
          <Text style={[styles.button, !canGoBack && styles.disabled]}>‹ Назад</Text>
        </Pressable>
        <Text style={styles.title}>Империя люстр</Text>
        <Pressable onPress={() => openLink(HOME)} hitSlop={12}>
          <Text style={styles.button}>Главная</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.center} size="large" />
      ) : page.error ? (
        <View style={styles.center}>
          <Text style={styles.error}>Не удалось загрузить страницу.{'\n'}{page.error}</Text>
          <Pressable onPress={retry}><Text style={styles.button}>Повторить</Text></Pressable>
        </View>
      ) : (
        <ScrollView
          key={url}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={false} onRefresh={retry} />}
        >
          <Markdown text={page.text} pageUrl={url} onLink={openLink} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Reader />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc',
  },
  title: { fontSize: 16, fontWeight: '600' },
  button: { fontSize: 16, color: '#2f6fdd' },
  disabled: { color: '#bbb' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  error: { textAlign: 'center', color: '#444' },
  content: { padding: 16, paddingBottom: 40 },
});
