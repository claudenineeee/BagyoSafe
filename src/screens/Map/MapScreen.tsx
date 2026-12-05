// src/screens/Map/MapScreen.tsx
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function MapScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🗺️ Weather Radar & Wind Map</Text>
        <Text style={styles.subtitle}>Interactive spatial weather overlays.</Text>
      </View>
    </SafeAreaView>
  );
}

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F9FF',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0C4A6E',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#0369A1',
  },
});