import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, FlatList, ActivityIndicator, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

export default function ProfessorDashboard({ navigation }: any) {
  const [courseId, setCourseId] = useState('CS101');
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchHistory = async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const res = await api.get(`/prof/attendance/${courseId}/recent`);
      setHistory(res.data.history);
      setFetched(true);
    } catch (e: any) {
      console.log('Fetch error', e);
    } finally {
      setLoading(false);
    }
  };

  const renderRecord = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.studentIdText}>Student #{item.student_id}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Ionicons name="location" size={14} color="#00E5FF" />
        <Text style={styles.locationText}>Location Verified: {item.verified_location ? "Yes" : "No"}</Text>
      </View>
      <Text style={styles.dateText}>{new Date(item.timestamp).toLocaleString()}</Text>
    </View>
  );

  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <SafeAreaView style={{flex: 1}}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Faculty Portal</Text>
            <Text style={styles.subtitle}>Manage Classrooms & Attendance</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.replace('LoginScreen')}>
             <Ionicons name="log-out-outline" size={28} color="#FF5252" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Scan Room Button */}
          <View style={styles.scanContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="scan-circle" size={48} color="#00E5FF" />
            </View>
            <Text style={styles.sectionTitle}>Live Verification</Text>
            <Text style={styles.descText}>Trigger the AI Facial Biometric Scanner. GPS locking is strictly enforced.</Text>
            <TouchableOpacity 
              style={styles.actionBtn} 
              onPress={() => navigation.navigate('ProfessorScanRoom')}
            >
              <Text style={styles.btnText}>LAUNCH SCANNER</Text>
            </TouchableOpacity>
          </View>

          {/* Historical Data view */}
          <View style={{flex: 1}}>
            <Text style={styles.sectionTitle}>Historical Records</Text>
            <View style={styles.searchRow}>
              <TextInput
                style={styles.input}
                placeholder="Course ID (e.g. CS101)"
                placeholderTextColor="#888"
                value={courseId}
                onChangeText={setCourseId}
              />
              <TouchableOpacity style={styles.searchBtn} onPress={fetchHistory} disabled={loading}>
                {loading ? <ActivityIndicator color="#0F2027" /> : <Ionicons name="search" size={24} color="#0F2027" />}
              </TouchableOpacity>
            </View>

            {fetched && history.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No attendance records for {courseId}</Text>
              </View>
            ) : (
              <FlatList
                data={history}
                keyExtractor={(item) => item._id}
                renderItem={renderRecord}
                contentContainerStyle={{paddingBottom: 20}}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>

        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingTop: 60, paddingBottom: 10 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#FFF' },
  subtitle: { color: '#00E5FF', fontSize: 14, marginTop: 4 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  
  scanContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(0,229,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#FFF', marginBottom: 8 },
  descText: { color: '#B0BEC5', textAlign: 'center', marginBottom: 20, lineHeight: 22 },
  actionBtn: {
    backgroundColor: '#00E5FF',
    width: '100%',
    padding: 16, borderRadius: 12, alignItems: 'center',
  },
  btnText: { color: '#0F2027', fontWeight: 'bold', fontSize: 16 },

  searchRow: { flexDirection: 'row', marginBottom: 16 },
  input: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    borderWidth: 1,
    borderColor: '#334155',
    marginRight: 10,
  },
  searchBtn: {
    backgroundColor: '#00E5FF',
    borderRadius: 8,
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12, padding: 16, marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  studentIdText: { fontSize: 16, fontWeight: 'bold', color: '#FFF' },
  statusBadge: { backgroundColor: 'rgba(0,229,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { color: '#00E5FF', fontWeight: 'bold', fontSize: 12 },
  cardBody: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  locationText: { color: '#B0BEC5', marginLeft: 6, fontSize: 12 },
  dateText: { color: '#64748B', fontSize: 12 },
  
  emptyCard: { padding: 30, alignItems: 'center' },
  emptyText: { color: '#64748B', fontStyle: 'italic' }
});
