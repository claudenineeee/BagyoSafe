import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

type Storm = {
  id: string;
  name: string;
  alert: string;
  lat: number;
  lon: number;
  severity: string;
  country: string;
  type: string;
};

type StormResult = {
  storms: Storm[];
  levelsOk: number;
  rawCount: number;
  error: string;
};

const GDACS = 'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH';

async function fetchStorms(): Promise<StormResult> {
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const to = fmt(new Date());
  const from = fmt(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));

  const eventTypes = ['TC', 'FL'];
  const levels = ['Red', 'Orange', 'Green'];
  const errors: string[] = [];

  async function fetchWithRetry(url: string, retries = 3): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { 'Accept': 'application/json', 'User-Agent': 'BagyoSafe/1.0' },
        });
        clearTimeout(timer);
        
        if (res.status === 429) {
          await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
          continue;
        }
        
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (e: any) {
        if (i === retries - 1) throw e;
        await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
      }
    }
  }

  const responses = await Promise.all(
    eventTypes.flatMap((type) =>
      levels.map(async (level) => {
        try {
          const url = GDACS + '?eventlist=' + type + '&alertlevel=' + level + '&fromdate=' + from + '&todate=' + to + '&pageSize=100&pageNumber=1';
          const json = await fetchWithRetry(url);
          return (json.features || []) as any[];
        } catch (e: any) {
          errors.push(type + ' ' + level + ': ' + (e.message || 'unknown'));
          return null;
        }
      })
    )
  );

  const ok = responses.filter((r) => r !== null) as any[][];
  const seen = new Set<string>();
  const storms: Storm[] = [];
  let rawCount = 0;

  ok.flat().forEach((f) => {
    rawCount++;
    const p = f.properties || {};
    const coords = f.geometry && f.geometry.coordinates;
    const id = String(p.eventid);
    if (!coords || seen.has(id)) return;
    if (String(p.iscurrent) !== 'true') return;
    seen.add(id);
    storms.push({
      id,
      name: p.eventname || p.name || (p.eventtype === 'FL' ? 'Flood' : 'Tropical Cyclone'),
      alert: p.alertlevel || 'Green',
      lon: coords[0],
      lat: coords[1],
      severity: (p.severitydata && p.severitydata.severitytext) || '',
      country: p.country || '',
      type: p.eventtype || 'TC',
    });
  });

  return { storms, levelsOk: ok.length, rawCount, error: errors[0] || '' };
}

const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body { padding: 0; margin: 0; background-color: #242f3e; height: 100%; }
    #map { height: 100%; width: 100%; background: #242f3e; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    function post(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    var map = L.map('map', { minZoom: 4, maxZoom: 12 }).setView([13, 123], 6);

    // Base Map
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16
    }).addTo(map);

    // Labels
    map.createPane('labels');
    map.getPane('labels').style.zIndex = 250;
    map.getPane('labels').style.pointerEvents = 'none';
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      pane: 'labels', maxZoom: 16
    }).addTo(map);

    // --- WEATHER LAYERS ---
    
    var rainLayer = null;

    // Rain Layer (RainViewer Radar)
    function toggleRain(show) {
      if (show) {
        if (rainLayer) return;
        fetch('https://api.rainviewer.com/public/weather-maps.json')
          .then(r => r.json())
          .then(data => {
            var frame = data.radar.past[data.radar.past.length - 1];
            var url = data.host + frame.path + '/256/{z}/{x}/{y}/2/1_1.png';
            rainLayer = L.tileLayer(url, {
              opacity: 0.8, maxNativeZoom: 7, maxZoom: 12, zIndex: 10
            }).addTo(map);
            post({ type: 'RADAR_OK' });
          }).catch(e => post({ type: 'RADAR_ERROR' }));
      } else {
        if (rainLayer) { map.removeLayer(rainLayer); rainLayer = null; }
      }
    }

    // Storms
    var stormLayer = L.layerGroup().addTo(map);
    var colors = { Red: '#FF3B30', Orange: '#FF9500', Green: '#4ADE80' };

    window.setStorms = function (storms) {
      stormLayer.clearLayers();
      storms.forEach(function (s) {
        var color = colors[s.alert] || '#4ADE80';
        var iconHtml = s.type === 'FL' ? '&#127783;' : '&#127744;'; 
        
        var icon = L.divIcon({
          className: '',
          html: '<div style="width:36px;height:36px;border-radius:18px;background:' + color + 'cc;border:2px solid #fff;box-shadow:0 0 15px ' + color + ';display:flex;align-items:center;justify-content:center;font-size:18px;">' + iconHtml + '</div>',
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        var box = document.createElement('div');
        box.style.color = '#000';
        var title = document.createElement('b');
        title.textContent = s.name;
        box.appendChild(title);
        [s.severity, s.country, 'Alert: ' + s.alert].forEach(function (line) {
          if (!line) return;
          box.appendChild(document.createElement('br'));
          box.appendChild(document.createTextNode(line));
        });

        L.marker([s.lat, s.lon], { icon: icon }).bindPopup(box).addTo(stormLayer);
      });
    };

    window.toggleLayer = function(name, show) {
      if (name === 'rain') toggleRain(show);
    };
  </script>
</body>
</html>
`;

export default function MapScreen() {
  const router = useRouter();
  const webRef = useRef<WebView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [result, setResult] = useState<StormResult | null>(null);
  const [stormUpdated, setStormUpdated] = useState('');
  const [radarNote, setRadarNote] = useState('Ready');
  
  const [showRain, setShowRain] = useState(true);

  const loadStorms = useCallback(async () => {
    const r = await fetchStorms();
    setResult(r);
    setStormUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, []);

  useEffect(() => {
    loadStorms();
    const t = setInterval(loadStorms, 10 * 60 * 1000);
    return () => clearInterval(t);
  }, [loadStorms]);

  useEffect(() => {
    if (mapReady && result) {
      webRef.current?.injectJavaScript(`window.setStorms(${JSON.stringify(result.storms)}); true;`);
    }
  }, [mapReady, result]);

  useEffect(() => {
    if (mapReady) {
      webRef.current?.injectJavaScript(`window.toggleLayer('rain', ${showRain}); true;`);
    }
  }, [showRain, mapReady]);

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'RADAR_ERROR') setRadarNote('Radar unavailable');
      else if (data.type === 'RADAR_OK') setRadarNote('Radar: Loaded');
    } catch (e) {}
  };

  let statusText = 'Loading data...';
  let isError = false;

  if (result) {
    if (result.levelsOk === 0) {
      statusText = '⚠️ Storm data unavailable';
      isError = true;
    } else if (result.storms.length === 0) {
      statusText = 'No active storms detected';
    } else {
      statusText = `${result.storms.length} active alert${result.storms.length > 1 ? 's' : ''}`;
    }
  }

  const sourceLine = `Storms: GDACS${stormUpdated ? ' (' + stormUpdated + ')' : ''} · ${radarNote}`;

  return (
    <ImageBackground source={require('../screens/Home/background.jpg')} style={styles.backgroundImage}>
      <View style={styles.darkOverlay}>
        <SafeAreaView style={styles.safeArea}>

          <View style={styles.headerContainer}>
            <BlurView intensity={60} tint="dark" style={styles.headerBlur}>
              <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>Weather Radar</Text>
                <Text style={styles.headerSubtitle}>Live Typhoons & Floods</Text>
              </View>
              <TouchableOpacity style={styles.backButton} onPress={loadStorms}>
                <Ionicons name="refresh" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </BlurView>
          </View>

          <View style={styles.mapContainer}>
            <WebView
              ref={webRef}
              originWhitelist={['*']}
              source={{ html: MAP_HTML }}
              style={styles.map}
              scrollEnabled={false}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              mixedContentMode="always"
              onMessage={onMessage}
              onLoadEnd={() => setMapReady(true)}
            />
          </View>

          <View style={styles.bottomControls}>
            <BlurView intensity={60} tint="dark" style={styles.legendContainer}>
              
              <View style={styles.layerToggles}>
                <TouchableOpacity style={[styles.toggleBtn, showRain && styles.toggleBtnActive]} onPress={() => setShowRain(!showRain)}>
                  <Ionicons name="rainy" size={16} color={showRain ? "#000" : "#FFF"} />
                  <Text style={[styles.toggleText, showRain && styles.toggleTextActive]}>Rain</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.legendTitle, isError && { color: '#FF9500' }]}>{statusText}</Text>
              
              <Text style={styles.legendSubtitle}>Alert Levels</Text>
              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: '#4ADE80' }]} />
                <Text style={styles.legendText}>Green (Low)</Text>
                <View style={[styles.legendDot, { backgroundColor: '#FF9500' }]} />
                <Text style={styles.legendText}>Orange (Med)</Text>
                <View style={[styles.legendDot, { backgroundColor: '#FF3B30' }]} />
                <Text style={styles.legendText}>Red (High)</Text>
              </View>
              <Text style={styles.sourceText}>{sourceLine}</Text>
            </BlurView>
          </View>

        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  darkOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)' },
  safeArea: { flex: 1, justifyContent: 'space-between' },
  headerContainer: { paddingHorizontal: 20, paddingTop: 10, zIndex: 10 },
  headerBlur: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.1)', justifyContent: 'center', alignItems: 'center' },
  headerTextContainer: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: '#CBD5E1' },
  mapContainer: { flex: 1, marginTop: 20, marginHorizontal: 20, borderRadius: 32, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: '#242f3e' },
  map: { width: '100%', height: '100%', backgroundColor: '#242f3e' },
  bottomControls: { paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 },
  legendContainer: { padding: 16, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' },
  layerToggles: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  toggleBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, gap: 6 },
  toggleBtnActive: { backgroundColor: '#C5FF35' },
  toggleText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  toggleTextActive: { color: '#000' },
  legendTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  legendSubtitle: { fontSize: 11, color: '#94A3B8', marginBottom: 6, textTransform: 'uppercase' },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 10, marginBottom: 8, flexWrap: 'wrap' },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: '#CBD5E1' },
  sourceText: { fontSize: 10, color: '#94A3B8', marginTop: 4 },
});