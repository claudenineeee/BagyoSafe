import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  label: string;
  value: string;
  subValue?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress?: () => void; // <-- ADD THIS
}

export default function WeatherDetailCard({ label, value, subValue, iconName, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.cardWrapper} onPress={onPress} activeOpacity={0.7}>
      <BlurView intensity={50} tint="dark" style={styles.cardContainer}>
        <View style={styles.cardHeader}>
          <View style={styles.iconBadge}>
            <Ionicons name={iconName} size={20} color="#E2E8F0" />
          </View>
          {/* Add a little chevron so users know it's clickable */}
          {onPress && <Ionicons name="chevron-forward" size={16} color="#A1A1AA" />}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardLabel}>{label.toUpperCase()}</Text>
          <Text style={styles.cardValue}>{value}</Text>
          {subValue && <Text style={styles.cardSubValue}>{subValue}</Text>}
        </View>
      </BlurView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardWrapper: { width: '48%', borderRadius: 24, overflow: 'hidden', marginBottom: 16 },
  cardContainer: {
    padding: 16,
    height: 130,
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBadge: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  cardBody: { gap: 2 },
  cardLabel: { fontSize: 10, fontWeight: '600', color: '#CBD5E1', letterSpacing: 0.5 },
  cardValue: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  cardSubValue: { fontSize: 12, color: '#60A5FA', fontWeight: '500', marginTop: 2 },
});