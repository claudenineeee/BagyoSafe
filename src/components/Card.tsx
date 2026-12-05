import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface CardProps {
  label: string;
  value: string | number;
  subValue?: string;
  iconName: keyof typeof Feather.glyphMap;
  onPress?: () => void;
}

export function Card({ label, value, subValue, iconName, onPress }: CardProps) {
  return (
    <TouchableOpacity 
      style={styles.cardTouchable} 
      onPress={onPress} 
      activeOpacity={0.75}
    >
      <LinearGradient
        // Low-opacity colors stop the white background cast completely
        colors={['rgba(255, 255, 255, 0.35)', 'rgba(255, 255, 255, 0.12)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardContainer}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Feather name={iconName} size={18} color="#0284C7" />
          </View>
          {onPress && <Feather name="chevron-right" size={16} color="#0284C7" style={styles.chevron} />}
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardLabel}>{label}</Text>
          <Text style={styles.cardValue}>{value}</Text>
          {subValue && <Text style={styles.cardSubValue}>{subValue}</Text>}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default Card;

const styles = StyleSheet.create({
  cardTouchable: {
    width: '48%',
    borderRadius: 22,
    marginVertical: 4,
    // Ambient soft shadow on the main background
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  cardContainer: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    minHeight: 115,
    justifyContent: 'space-between',
    backgroundColor: 'transparent', // Ensures no inner color cast
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  chevron: {
    opacity: 0.5,
  },
  cardContent: {
    backgroundColor: 'transparent',
    marginTop: 10,
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0C4A6E',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  cardSubValue: {
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '600',
    marginTop: 1,
  },
});