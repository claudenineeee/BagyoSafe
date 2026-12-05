import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ImageBackground, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

// Fallback data in case the internet fails
const FALLBACK_CENTERS = [
  { id: '1', name: 'Rizal Memorial Stadium', type: 'Evacuation Center', city: 'Manila', lat: 14.5644, lon: 120.9911 },
  { id: '2', name: 'Villamor Air Base', type: 'Evacuation Center', city: 'Pasay', lat: 14.5141, lon: 121.0171 },
  { id: '3', name: 'PhilSports Arena', type: 'Evacuation Center', city: 'Pasig', lat: 14.5776, lon: 121.0672 },
  { id: '4', name: 'Quezon City Memorial Circle', type: 'Open Ground', city: 'Quezon City', lat: 14.6513, lon: 121.0493 },
];

// Emergency Hotlines Data
const HOTLINES = [
  { id: '1', name: 'NDRRMC', number: '911', icon: 'shield-checkmark' },
  { id: '2', name: 'PNP (Police)', number: '117', icon: 'shield' },
  { id: '3', name: 'BFP (Fire)', number: '160', icon: 'flame' },
  { id: '4', name: 'Red Cross', number: '143', icon: 'medkit' },
  { id: '5', name: 'Coast Guard', number: '143', icon: 'boat' },
  { id: '6', name: 'MMDA', number: '136', icon: 'car' },
];

export default function EvacuationScreen() {
  const router = useRouter();
  const [centers, setCenters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate a quick load, then set data
    setTimeout(() => {
      setCenters(FALLBACK_CENTERS);
      setLoading(false);
    }, 1000);
  }, []);

  const handleCall = (number: string) => {
    Linking.openURL(`tel:${number}`);
  };

  // Create the HTML for the map
  const generateMapHtml = () => {
    // Generate the markers for the map
    const markersJs = centers.map(center => `
      L.marker([${center.lat}, ${center.lon}]).addTo(map)
        .bindPopup('<b>${center.name}</b><br>${center.city}');
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { padding: 0; margin: 0; background-color: #242f3e; }
          #map { height: 100vh; width: 100vw; }
          .leaflet-layer { filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%); }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([14.5995, 120.9842], 10);
          L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19
          }).addTo(map);
          ${markersJs}
        </script>
      </body>
      </html>
    `;
  };

  return (
    <ImageBackground source={require('../Home/background.jpg')} style={styles.backgroundImage}>
      <View style={styles.darkOverlay}>
        <SafeAreaView style={styles.safeArea}>
          
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Evacuation & Safety</Text>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            
            {/* Map Section */}
            <Text style={styles.sectionTitle}>Nearest Evacuation Centers</Text>
            <View style={styles.mapContainer}>
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#60A5FA" />
                  <Text style={{ color: '#CBD5E1', marginTop: 10 }}>Loading map...</Text>
                </View>
              ) : (
                <WebView 
                  source={{ html: generateMapHtml() }} 
                  style={styles.map}
                  scrollEnabled={false}
                />
              )}
            </View>

            {/* EMERGENCY HOTLINES SECTION */}
            <Text style={styles.sectionTitle}>Emergency Hotlines</Text>
            <View style={styles.hotlinesGrid}>
              {HOTLINES.map((hotline) => (
                <TouchableOpacity 
                  key={hotline.id} 
                  style={styles.hotlineCard}
                  onPress={() => handleCall(hotline.number)}
                  activeOpacity={0.8}
                >
                  <BlurView intensity={60} tint="dark" style={styles.hotlineContainer}>
                    <View style={styles.hotlineIconBg}>
                      <Ionicons name={hotline.icon as any} size={20} color="#FF6B6B" />
                    </View>
                    <View>
                      <Text style={styles.hotlineName}>{hotline.name}</Text>
                      <Text style={styles.hotlineNumber}>{hotline.number}</Text>
                    </View>
                  </BlurView>
                </TouchableOpacity>
              ))}
            </View>

            {/* Do's, Don'ts, and Needs Section */}
            <Text style={styles.sectionTitle}>Safety Guidelines</Text>
            
            <BlurView intensity={60} tint="dark" style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="checkmark-circle" size={24} color="#4ADE80" />
                <Text style={styles.infoTitle}>DO's</Text>
              </View>
              <Text style={styles.infoText}>• Stay calm and listen to the radio or local officials.</Text>
              <Text style={styles.infoText}>• Prepare your "Go Bag" with essentials.</Text>
              <Text style={styles.infoText}>• Evacuate immediately if instructed.</Text>
            </BlurView>

            <BlurView intensity={60} tint="dark" style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="close-circle" size={24} color="#FF6B6B" />
                <Text style={styles.infoTitle}>DON'Ts</Text>
              </View>
              <Text style={styles.infoText}>• Do not go outside during the height of the storm.</Text>
              <Text style={styles.infoText}>• Do not touch electrical wires or flooded outlets.</Text>
              <Text style={styles.infoText}>• Do not spread unverified news on social media.</Text>
            </BlurView>

            <BlurView intensity={60} tint="dark" style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="bag-handle" size={24} color="#FFD700" />
                <Text style={styles.infoTitle}>NEEDS (Go Bag)</Text>
              </View>
              <Text style={styles.infoText}>• Water (1 gallon per person per day)</Text>
              <Text style={styles.infoText}>• Non-perishable food (canned goods, biscuits)</Text>
              <Text style={styles.infoText}>• Flashlight, batteries, and power bank</Text>
              <Text style={styles.infoText}>• First aid kit and essential medicines</Text>
              <Text style={styles.infoText}>• Important documents (IDs, birth certificates)</Text>
            </BlurView>

          </ScrollView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  darkOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingBottom: 10 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#FFF' },
  scrollContent: { padding: 20, paddingTop: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#FFF', marginBottom: 12, marginTop: 10 },
  
  mapContainer: { height: 250, borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', marginBottom: 20 },
  map: { width: '100%', height: '100%' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#242f3e' },

  // Hotline Grid Styles
  hotlinesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  hotlineCard: { width: '48%', borderRadius: 16, overflow: 'hidden', marginBottom: 10 },
  hotlineContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  hotlineIconBg: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255, 107, 107, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  hotlineName: { fontSize: 12, color: '#CBD5E1', fontWeight: '600' },
  hotlineNumber: { fontSize: 16, color: '#FFFFFF', fontWeight: '700' },

  infoCard: { padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' },
  infoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  infoTitle: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  infoText: { fontSize: 14, color: '#CBD5E1', marginBottom: 6, lineHeight: 20 },
});