import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, SafeAreaView, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

export default function ScanRoomScreen({ navigation }: any) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locationPermission, requestLocationPermission] = Location.useForegroundPermissions();
  const [scanning, setScanning] = useState(false);
  const [matchResult, setMatchResult] = useState<string>('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [selectedCourse, setSelectedCourse] = useState('CS101');
  const MOCK_CLASSES = ['CS101', 'PHY204', 'ENG101'];
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    (async () => {
      if (!permission?.granted) await requestPermission();
      if (!locationPermission?.granted) await requestLocationPermission();
    })();
  }, []);

  const handleScan = async () => {
    if (!cameraRef.current) return;
    setScanning(true);
    setMatchResult('');

    try {
      const location = await Location.getCurrentPositionAsync({});
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
      
      setIsCameraOpen(false); // Close camera after taking photo

      if (!photo?.base64) throw new Error("Failed to capture image.");

      const response = await api.post('/prof/attendance/scan', {
        course_id: selectedCourse,
        lat: location.coords.latitude,
        lon: location.coords.longitude,
        image_b64: photo.base64
      });

      if (response.data.status === 'success') {
        setMatchResult(response.data.message + ` (${response.data.matched_students.join(', ')})`);
      } else {
        setMatchResult(response.data.message);
      }
    } catch (err: any) {
      console.error(err);
      setIsCameraOpen(false);
      setMatchResult('Scan failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setScanning(false);
    }
  };

  if (!permission?.granted || !locationPermission?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Requesting permissions...</Text>
      </View>
    );
  }

  // CAMERA VIEW
  if (isCameraOpen) {
    return (
      <View style={styles.container}>
        <CameraView style={styles.camera} ref={cameraRef} facing="back" zoom={zoom}>
          <LinearGradient colors={['rgba(0,0,0,0.8)', 'transparent', 'rgba(0,0,0,0.8)']} style={styles.overlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity onPress={() => setIsCameraOpen(false)}>
                 <Ionicons name="close-circle" size={40} color="#FFF" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.zoomContainer}>
              <TouchableOpacity onPress={() => setZoom(prev => Math.min(prev + 0.1, 1))} style={styles.zoomBtn}>
                <Ionicons name="add" size={28} color="#0F2027" />
              </TouchableOpacity>
              <Text style={styles.zoomText}>{Math.round(zoom * 10)}x</Text>
              <TouchableOpacity onPress={() => setZoom(prev => Math.max(prev - 0.1, 0))} style={styles.zoomBtn}>
                <Ionicons name="remove" size={28} color="#0F2027" />
              </TouchableOpacity>
            </View>

            <View style={styles.cameraFooter}>
              <TouchableOpacity style={styles.captureBtn} onPress={handleScan} disabled={scanning}>
                {scanning ? <ActivityIndicator color="#0F2027" size="large" /> : <Ionicons name="camera" size={36} color="#0F2027" />}
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </CameraView>
      </View>
    );
  }

  // DASHBOARD VIEW (Matching Provided Layout)
  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header Block */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Professor Dashboard</Text>
            <Text style={styles.subtitle}>Welcome, Professor</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.replace('LoginScreen')}>
            <Ionicons name="log-out-outline" size={18} color="#FF9800" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
        
        {/* Separator Line */}
        <View style={styles.separatorLine} />

        <ScrollView contentContainerStyle={styles.content}>
          {/* Main Action Button */}
          <TouchableOpacity style={styles.scanBtn} onPress={() => setIsCameraOpen(true)}>
            <Ionicons name="camera" size={24} color="#0F2027" style={{ marginRight: 10 }} />
            <Text style={styles.scanText}>SCAN ROOM NOW</Text>
          </TouchableOpacity>

          {/* Results Box */}
          {matchResult ? (
            <View style={styles.resultBox}>
              <Text style={styles.resultText}>{matchResult}</Text>
            </View>
          ) : null}

          {/* Sub Section */}
          <Text style={styles.sectionTitle}>Select Class to Scan</Text>
          <View style={styles.classesContainer}>
            {MOCK_CLASSES.map(cls => (
              <TouchableOpacity
                key={cls}
                style={[styles.classCard, selectedCourse === cls && styles.classCardSelected]}
                onPress={() => setSelectedCourse(cls)}
              >
                <Text style={[styles.classText, selectedCourse === cls && styles.classTextSelected]}>{cls}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  safeArea: { flex: 1, paddingTop: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  text: { color: '#FFF' },
  
  // Dashboard Styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  title: { color: '#FFF', fontSize: 24, fontWeight: 'bold' },
  subtitle: { color: '#B0BEC5', fontSize: 14, marginTop: 4 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: { color: '#FF9800', marginLeft: 4, fontWeight: '600' },
  separatorLine: { height: 1, backgroundColor: '#00E5FF', opacity: 0.3, width: '100%', marginBottom: 30 },
  content: { paddingHorizontal: 20 },
  scanBtn: {
    flexDirection: 'row',
    backgroundColor: '#00E5FF',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    shadowColor: '#00E5FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  scanText: { color: '#0F2027', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  classesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  classCard: {
    backgroundColor: '#1E293B',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  classCardSelected: {
    borderColor: '#00E5FF',
    backgroundColor: 'rgba(0,229,255,0.15)',
  },
  classText: {
    color: '#94A3B8',
    fontWeight: 'bold',
  },
  classTextSelected: {
    color: '#00E5FF',
  },
  resultBox: {
    backgroundColor: 'rgba(0,229,255,0.1)',
    borderColor: '#00E5FF',
    borderWidth: 1,
    padding: 16,
    borderRadius: 12,
    marginBottom: 40,
  },
  resultText: { color: '#00E5FF', textAlign: 'center', fontWeight: '600' },

  // Camera Mode Styles
  camera: { flex: 1 },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  cameraHeader: { alignItems: 'flex-start' },
  zoomContainer: {
    position: 'absolute',
    right: 20,
    top: '40%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 30,
    padding: 10,
    alignItems: 'center',
    gap: 15,
  },
  zoomBtn: {
    backgroundColor: '#00E5FF',
    borderRadius: 20,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomText: {
    color: '#00E5FF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  cameraFooter: { alignItems: 'center' },
  captureBtn: {
    backgroundColor: '#00E5FF',
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  }
});
