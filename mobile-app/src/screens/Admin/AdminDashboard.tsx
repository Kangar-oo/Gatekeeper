import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';

export default function AdminDashboard({ navigation }: any) {
  // Bulk State
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');

  // Single Student State
  const [singleStudentId, setSingleStudentId] = useState('');
  const [singleStudentName, setSingleStudentName] = useState('');
  const [singleStudentCourses, setSingleStudentCourses] = useState('');
  const [singleStudentPhoto, setSingleStudentPhoto] = useState<any>(null);
  const [singleStatus, setSingleStatus] = useState('');
  const [singleUploading, setSingleUploading] = useState(false);

  // GPS State
  const [gpsCourseId, setGpsCourseId] = useState('CS101');
  const [gpsStatus, setGpsStatus] = useState('');
  const [lockingGps, setLockingGps] = useState(false);

  const handleBulkUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (result.canceled || !result.assets || result.assets.length === 0) return;

      setUploading(true);
      setStatus('Uploading...');

      const fileInfo = result.assets[0];
      const formData = new FormData();
      
      formData.append('file', {
        uri: fileInfo.uri,
        name: fileInfo.name,
        type: fileInfo.mimeType || 'application/octet-stream'
      } as any);

      const res = await api.post('/admin/enroll_bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      setStatus('Success: ' + res.data.message);
    } catch (e: any) {
      console.log('Upload error', e);
      setStatus('Error: ' + (e.response?.data?.detail || e.message));
    } finally {
      setUploading(false);
    }
  };

  const handlePickSinglePhoto = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'image/*' });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setSingleStudentPhoto(result.assets[0]);
    }
  };

  const handleSingleSubmit = async () => {
    if (!singleStudentId || !singleStudentName || !singleStudentPhoto) {
      setSingleStatus('Error: All fields & photo are required.');
      return;
    }

    setSingleUploading(true);
    setSingleStatus('Uploading...');

    try {
      const formData = new FormData();
      formData.append('student_id', singleStudentId);
      formData.append('name', singleStudentName);
      formData.append('enrolled_courses', singleStudentCourses);
      formData.append('file', {
        uri: singleStudentPhoto.uri,
        name: singleStudentPhoto.name,
        type: singleStudentPhoto.mimeType || 'image/jpeg'
      } as any);

      const res = await api.post('/admin/enroll_single', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSingleStatus('Success! Student Registered.');
      setSingleStudentId('');
      setSingleStudentName('');
      setSingleStudentCourses('');
      setSingleStudentPhoto(null);
    } catch (e: any) {
      setSingleStatus('Error: ' + (e.response?.data?.detail || e.message));
    } finally {
      setSingleUploading(false);
    }
  };

  const handleLockGPS = async () => {
    if (!gpsCourseId) return;
    setLockingGps(true);
    setGpsStatus('Acquiring Satellites...');

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsStatus('Error: Location permission denied.');
        setLockingGps(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setGpsStatus('Syncing with Cloud...');

      const res = await api.post('/admin/classroom/set_location', {
        course_id: gpsCourseId,
        lat: location.coords.latitude,
        lon: location.coords.longitude
      });

      setGpsStatus(res.data.message);
    } catch (e: any) {
      setGpsStatus('Error: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLockingGps(false);
    }
  };

  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Panel</Text>
        <TouchableOpacity onPress={() => navigation.replace('LoginScreen')}>
           <Ionicons name="log-out-outline" size={28} color="#FF5252" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Bulk Upload Card */}
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="cloud-upload-outline" size={40} color="#00E5FF" />
          </View>
          <Text style={styles.cardTitle}>Bulk Enrollment</Text>
          <Text style={styles.cardDesc}>Upload an Excel sheet and a ZIP of student photos to train the facial recognition AI.</Text>
          
          <TouchableOpacity style={styles.actionBtn} onPress={handleBulkUpload} disabled={uploading}>
            {uploading ? <ActivityIndicator color="#0F2027" /> : <Text style={styles.btnText}>SELECT ZIP ARCHIVE</Text>}
          </TouchableOpacity>
          {status ? <Text style={styles.statusText}>{status}</Text> : null}
        </View>

        {/* Single Student Card */}
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="person-add-outline" size={40} color="#00E5FF" />
          </View>
          <Text style={styles.cardTitle}>Single Student</Text>
          <Text style={styles.cardDesc}>Manually register a single student profile and face data.</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Registration Number (e.g., 1001)"
            placeholderTextColor="#888"
            value={singleStudentId}
            onChangeText={setSingleStudentId}
          />
          <TextInput
            style={styles.input}
            placeholder="Full Name (e.g., Jane Doe)"
            placeholderTextColor="#888"
            value={singleStudentName}
            onChangeText={setSingleStudentName}
          />
          <TextInput
            style={styles.input}
            placeholder="Enrolled Courses (e.g., CS101, PHY204)"
            placeholderTextColor="#888"
            value={singleStudentCourses}
            onChangeText={setSingleStudentCourses}
          />

          <TouchableOpacity style={styles.outlineBtn} onPress={handlePickSinglePhoto}>
            <Ionicons name="image-outline" size={20} color="#00E5FF" style={{marginRight: 8}} />
            <Text style={styles.outlineBtnText} numberOfLines={1}>
              {singleStudentPhoto ? singleStudentPhoto.name : "Select Portrait Photo"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleSingleSubmit} disabled={singleUploading}>
            {singleUploading ? <ActivityIndicator color="#0F2027" /> : <Text style={styles.btnText}>REGISTER STUDENT</Text>}
          </TouchableOpacity>
          {singleStatus ? <Text style={styles.statusText}>{singleStatus}</Text> : null}
        </View>

        {/* Dynamic GPS Location Card */}
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="location-outline" size={40} color="#00E5FF" />
          </View>
          <Text style={styles.cardTitle}>Live GPS Bounds</Text>
          <Text style={styles.cardDesc}>Lock the physical coordinates of a classroom to your current device location.</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Course ID (e.g., CS101)"
            placeholderTextColor="#888"
            value={gpsCourseId}
            onChangeText={setGpsCourseId}
          />

          <TouchableOpacity style={styles.actionBtn} onPress={handleLockGPS} disabled={lockingGps}>
            {lockingGps ? <ActivityIndicator color="#0F2027" /> : <Text style={styles.btnText}>LOCK CURRENT LOCATION</Text>}
          </TouchableOpacity>
          {gpsStatus ? <Text style={styles.statusText}>{gpsStatus}</Text> : null}
        </View>

      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#FFF' },
  content: { paddingBottom: 60 },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 30,
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(0,229,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: { fontSize: 22, fontWeight: '700', color: '#00E5FF', marginBottom: 10 },
  cardDesc: { color: '#B0BEC5', textAlign: 'center', marginBottom: 25, lineHeight: 22 },
  input: {
    backgroundColor: '#1E293B',
    width: '100%',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#334155',
    fontSize: 14,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00E5FF',
    backgroundColor: 'rgba(0,229,255,0.05)',
    marginBottom: 25,
  },
  outlineBtnText: {
    color: '#00E5FF',
    fontWeight: '600',
    flexShrink: 1,
  },
  actionBtn: {
    backgroundColor: '#00E5FF',
    width: '100%',
    padding: 16, borderRadius: 12, alignItems: 'center',
    shadowColor: '#00E5FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10,
  },
  btnText: { color: '#0F2027', fontWeight: 'bold', fontSize: 16 },
  statusText: { marginTop: 15, color: '#00E5FF', fontWeight: '600', textAlign: 'center' }
});
