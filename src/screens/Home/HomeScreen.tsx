import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ImageBackground, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import WeatherDetailCard from '../../components/WeatherDetailCard';

const CACHE_KEY = '@weather_cache_v1';
const CACHE_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export default function HomeScreen() {
  const router = useRouter();
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    initWeather();
  }, []);

  const initWeather = async () => {
    try {
      // 1. Try to load from cache FIRST (Instant)
      const cachedDataStr = await AsyncStorage.getItem(CACHE_KEY);
      
      if (cachedDataStr) {
        const cached = JSON.parse(cachedDataStr);
        
        // Instantly show cached data
        setWeather(cached.data);
        setLoading(false);

        // If cache is fresh (less than 15 mins old), stop here. 
        // Don't fetch again to save battery and time.
        if (Date.now() - cached.timestamp < CACHE_DURATION_MS) {
          return; 
        }
      }

      // 2. If no cache or cache is expired, fetch fresh data in background
      await fetchLocationAndWeather();
    } catch (e) {
      console.error("Cache error", e);
      await fetchLocationAndWeather();
    }
  };

  const fetchLocationAndWeather = async () => {
    try {
      // Only show loading spinner if we don't have cached data to show
      if (!weather) setLoading(true);

      let { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        try {
          let loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Lowest, 
            timeout: 4000, 
          });
          await fetchWeather(loc.coords.latitude, loc.coords.longitude);
          return; 
        } catch (gpsError) {
          console.log("GPS failed, trying IP...");
        }
      }

      // Fallback IP
      try {
        const ipResponse = await fetch('https://ipapi.co/json/');
        const contentType = ipResponse.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
          const ipData = await ipResponse.json();
          if (ipData.latitude && ipData.longitude) {
            await fetchWeather(ipData.latitude, ipData.longitude);
            return;
          }
        }
      } catch (ipError) {
        console.log("IP failed, using Manila.");
      }

      // Final Fallback
      await fetchWeather(14.5995, 120.9842);

    } catch (error) {
      console.error("Critical error:", error);
      await fetchWeather(14.5995, 120.9842);
    }
  };

  const fetchWeather = async (lat: number, lon: number) => {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,precipitation&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&timezone=auto`
      );
      const data = await response.json();
      
      // Update state
      setWeather(data);
      
      // Save to cache for next time
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({
        data: data,
        timestamp: Date.now()
      }));

    } catch (error) {
      console.error("API error:", error);
      // Only show error if we don't have old cached data to display
      if (!weather) {
        setErrorMsg('Failed to fetch weather data. Please check your internet.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (code: number, size: number = 80) => {
    let iconName: any = 'weather-cloudy';
    const weatherCode = Number(code);
    
    if (weatherCode === 0) iconName = 'weather-sunny';
    else if (weatherCode >= 1 && weatherCode <= 3) iconName = 'weather-partly-cloudy';
    else if (weatherCode >= 45 && weatherCode <= 48) iconName = 'weather-cloudy';
    else if (weatherCode >= 51 && weatherCode <= 67) iconName = 'weather-rainy';
    else if (weatherCode >= 71 && weatherCode <= 77) iconName = 'weather-snowy';
    else if (weatherCode >= 80 && weatherCode <= 82) iconName = 'weather-pouring';
    else if (weatherCode >= 95) iconName = 'weather-lightning';

    return <MaterialCommunityIcons name={iconName} size={size} color="#FFD700" />;
  };

  // ONLY show the loading screen if we have NO data at all
  if (loading && !weather) {
    return (
      <ImageBackground source={require('./background.jpg')} style={styles.backgroundImage}>
        <View style={styles.darkOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={styles.loadingText}>Finding your location...</Text>
            <Text style={styles.loadingSubText}>Fetching live weather data</Text>
          </View>
        </View>
      </ImageBackground>
    );
  }

  if (!weather) {
    return (
      <ImageBackground source={require('./background.jpg')} style={styles.backgroundImage}>
        <View style={styles.darkOverlay}>
          <View style={styles.loadingContainer}>
            <Ionicons name="cloud-offline-outline" size={60} color="#A1A1AA" />
            <Text style={styles.loadingText}>{errorMsg || 'Something went wrong'}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchLocationAndWeather}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    );
  }

  const current = weather.current;
  const daily = weather.daily;
  const hourly = weather.hourly;

  const nextHours = hourly.time.slice(0, 6).map((time: string, index: number) => ({
    time: new Date(time).toLocaleTimeString([], { hour: 'numeric' }),
    temp: Math.round(hourly.temperature_2m[index]),
    code: hourly.weather_code[index],
  }));

  return (
    <ImageBackground source={require('./background.jpg')} style={styles.backgroundImage}>
      <View style={styles.darkOverlay}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            
            <BlurView intensity={60} tint="dark" style={styles.heroCard}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroTemp}>{Math.round(current.temperature_2m)}°</Text>
                  <Text style={styles.heroCondition}>
                    {current.weather_code === 0 ? 'Clear' : current.weather_code <= 3 ? 'Cloudy' : 'Rain'}
                  </Text>
                </View>
                <View style={styles.heroIcon}>
                  {getWeatherIcon(current.weather_code, 90)}
                </View>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroBottom}>
                <View>
                  <Text style={styles.heroLabel}>Feels like</Text>
                  <Text style={styles.heroValue}>{Math.round(current.apparent_temperature)}°</Text>
                </View>
                <View>
                  <Text style={styles.heroLabel}>Humidity</Text>
                  <Text style={styles.heroValue}>{current.relative_humidity_2m}%</Text>
                </View>
                <View>
                  <Text style={styles.heroLabel}>Wind</Text>
                  <Text style={styles.heroValue}>{Math.round(current.wind_speed_10m)} km/h</Text>
                </View>
              </View>
            </BlurView>

            <Text style={styles.sectionTitle}>Weather Details</Text>
            <View style={styles.detailsGrid}>
              <WeatherDetailCard label="Rainfall" value={`${current.precipitation || 0} mm`} iconName="water" />
              <WeatherDetailCard label="Rain Prob." value={`${daily.precipitation_probability_max[0]}%`} iconName="umbrella" />
              <WeatherDetailCard label="Wind Speed" value={`${Math.round(current.wind_speed_10m)} km/h`} subValue={`Dir: ${current.wind_direction_10m}°`} iconName="navigate" />
              <WeatherDetailCard label="Air Pressure" value={`${Math.round(current.surface_pressure)} hPa`} iconName="speedometer" />
              <WeatherDetailCard label="UV Index" value={`${Math.round(daily.uv_index_max[0])}`} subValue={daily.uv_index_max[0] > 5 ? 'High' : 'Moderate'} iconName="sunny" />
              <WeatherDetailCard label="Humidity" value={`${current.relative_humidity_2m}%`} iconName="water-outline" />
              
              <TouchableOpacity style={styles.evacuationCardWrapper} onPress={() => router.push('/evacuation')} activeOpacity={0.8}>
                <BlurView intensity={60} tint="dark" style={styles.evacuationCardContainer}>
                  <View style={styles.evacIconContainer}>
                    <Ionicons name="shield-checkmark" size={28} color="#60A5FA" />
                  </View>
                  <View>
                    <Text style={styles.evacLabel}>FIND NEAREST</Text>
                    <Text style={styles.evacTitle}>Evacuation Center</Text>
                  </View>
                </BlurView>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Live Weather Radar</Text>
            <TouchableOpacity style={styles.mapButtonWrapper} onPress={() => router.push('/map')} activeOpacity={0.8}>
              <BlurView intensity={60} tint="dark" style={styles.mapButtonContainer}>
                <View style={styles.mapButtonContent}>
                  <View style={styles.mapIconBg}>
                    <Ionicons name="map" size={28} color="#FFD700" />
                  </View>
                  <View style={styles.mapTextContainer}>
                    <Text style={styles.mapTitle}>View Radar & Typhoons</Text>
                    <Text style={styles.mapSubtitle}>Check Habagat, LPA, and storm tracks</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="#A1A1AA" />
                </View>
              </BlurView>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Hourly Forecast</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourlyScroll}>
              {nextHours.map((item: any, index: number) => (
                <BlurView key={index} intensity={50} tint="dark" style={styles.hourlyCard}>
                  <Text style={styles.hourlyTime}>{item.time}</Text>
                  <View style={styles.hourlyIcon}>
                    {getWeatherIcon(item.code, 28)}
                  </View>
                  <Text style={styles.hourlyTemp}>{item.temp}°</Text>
                </BlurView>
              ))}
            </ScrollView>

            <BlurView intensity={60} tint="dark" style={styles.dailyCard}>
              <Text style={styles.dailyTitle}>5-Day Forecast</Text>
              {daily.time.slice(0, 5).map((time: string, index: number) => (
                <View key={index} style={styles.dailyRow}>
                  <Text style={styles.dailyDay}>{new Date(time).toLocaleDateString('en-US', { weekday: 'short' })}</Text>
                  {getWeatherIcon(daily.weather_code[index], 24)}
                  <View style={styles.dailyTemps}>
                    <Text style={styles.dailyHigh}>{Math.round(daily.temperature_2m_max[index])}°</Text>
                    <Text style={styles.dailySlash}>/</Text>
                    <Text style={styles.dailyLow}>{Math.round(daily.temperature_2m_min[index])}°</Text>
                  </View>
                </View>
              ))}
            </BlurView>

          </ScrollView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  darkOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  safeArea: { flex: 1 },
  scrollContent: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600', marginTop: 20 },
  loadingSubText: { color: '#A1A1AA', fontSize: 14, marginTop: 5 },
  retryButton: { marginTop: 20, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)' },
  retryText: { color: '#FFF', fontWeight: '600' },

  heroCard: { borderRadius: 32, padding: 24, marginBottom: 24, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTemp: { fontSize: 64, fontWeight: '300', color: '#FFFFFF', letterSpacing: -2 },
  heroCondition: { fontSize: 24, color: '#E2E8F0', fontWeight: '500' },
  heroIcon: { marginRight: 10, justifyContent: 'center', alignItems: 'center', width: 90, height: 90 },
  heroDivider: { height: 1, backgroundColor: 'rgba(255, 255, 255, 0.2)', marginVertical: 20 },
  heroBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  heroLabel: { fontSize: 13, color: '#CBD5E1', marginBottom: 4 },
  heroValue: { fontSize: 16, color: '#FFFFFF', fontWeight: '600' },

  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', marginBottom: 16, textShadowColor: 'rgba(0, 0, 0, 0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  
  detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  
  evacuationCardWrapper: { width: '48%', borderRadius: 24, overflow: 'hidden', marginBottom: 16 },
  evacuationCardContainer: { padding: 16, height: 130, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(96, 165, 250, 0.5)', backgroundColor: 'rgba(96, 165, 250, 0.1)' },
  evacIconContainer: { marginBottom: 12 },
  evacLabel: { fontSize: 10, fontWeight: '700', color: '#60A5FA', letterSpacing: 0.5, textAlign: 'center', marginBottom: 2 },
  evacTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },

  mapButtonWrapper: { borderRadius: 24, overflow: 'hidden', marginBottom: 24 },
  mapButtonContainer: { padding: 16, borderWidth: 1.5, borderColor: 'rgba(255, 215, 0, 0.4)', backgroundColor: 'rgba(255, 215, 0, 0.05)' },
  mapButtonContent: { flexDirection: 'row', alignItems: 'center' },
  mapIconBg: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255, 215, 0, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  mapTextContainer: { flex: 1 },
  mapTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  mapSubtitle: { fontSize: 12, color: '#CBD5E1' },

  hourlyScroll: { marginBottom: 24 },
  hourlyCard: { width: 70, borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginRight: 12, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' },
  hourlyTime: { fontSize: 12, color: '#CBD5E1', marginBottom: 12 },
  hourlyIcon: { marginBottom: 12, height: 28, justifyContent: 'center', alignItems: 'center' },
  hourlyTemp: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', marginBottom: 4 },

  dailyCard: { borderRadius: 24, padding: 20, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' },
  dailyTitle: { fontSize: 14, fontWeight: '600', color: '#CBD5E1', marginBottom: 16 },
  dailyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  dailyDay: { width: 80, fontSize: 14, color: '#FFFFFF', fontWeight: '500' },
  dailyTemps: { flexDirection: 'row', alignItems: 'center', width: 70, justifyContent: 'center' },
  dailyHigh: { fontSize: 14, color: '#FF6B6B', fontWeight: '600' },
  dailySlash: { fontSize: 14, color: '#CBD5E1', marginHorizontal: 2 },
  dailyLow: { fontSize: 14, color: '#60A5FA', fontWeight: '600' },
});