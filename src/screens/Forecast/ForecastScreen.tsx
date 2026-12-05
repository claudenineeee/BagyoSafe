// src/screens/Forecast/ForecastScreen.tsx
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function ForecastScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>🌧️ Rain & Weather Forecast</Text>
        <Text style={styles.subtitle}>Detailed 7-day and hourly predictions.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export default ForecastScreen;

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