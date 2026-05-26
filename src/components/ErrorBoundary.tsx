import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type Props = { children: ReactNode };
type State = { error: Error | null; info: ErrorInfo | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ error, info });
  }

  render() {
    const { error, info } = this.state;
    if (!error) {
      return this.props.children;
    }

    const stack =
      typeof error.stack === 'string' ? error.stack : '(sin stack trace)';
    const componentStack =
      typeof info?.componentStack === 'string' ? info.componentStack : '';

    return (
      <ScrollView style={styles.wrap} contentContainerStyle={styles.inner}>
        <Text style={styles.title}>Algo fallo al cargar la app</Text>
        <Text style={styles.help}>
          Copia el texto de abajo y compartelo para depuracion. Tambien revisa si Expo Go esta actualizado para SDK 54.
        </Text>
        <Text style={styles.errorName}>{error.name}</Text>
        <Text selectable style={styles.message}>
          {error.message}
        </Text>
        <Text selectable style={styles.stack}>
          {stack}
        </Text>
        {componentStack ? (
          <Text selectable style={styles.stack}>
            {componentStack}
          </Text>
        ) : null}
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  inner: { padding: 20, paddingTop: 56 },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  help: { fontSize: 14, color: '#475569', marginBottom: 16 },
  errorName: { fontSize: 14, fontWeight: '700', color: '#b91c1c', marginBottom: 4 },
  message: { fontSize: 14, color: '#111', marginBottom: 12 },
  stack: {
    fontSize: 11,
    color: '#334155',
    fontFamily: 'monospace',
  },
});
