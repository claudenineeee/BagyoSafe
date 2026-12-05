import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function HumidityScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>💦 Humidity & Dew Point</Text>
        <Text style={styles.subtitle}>Relative humidity levels and moisture comfort ratings.</Text>
      </View>
    </SafeAreaView>
  );
}

export default HumidityScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F9FF' },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0C4A6E', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#0369A1' },
});