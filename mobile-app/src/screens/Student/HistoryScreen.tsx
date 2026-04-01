import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

export default function HistoryScreen({ navigation, route }: any) {
  const studentId = route?.params?.studentId || '123';
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get(`/student/${studentId}/history`);
      setHistory(res.data.history);
    } catch (e) {
      console.log('Error fetching history', e);
    } finally {
      setLoading(false);
    }
  };

  const presentCount = history.filter(item => item.status === 'present').length;
  const absentCount = history.filter(item => item.status === 'absent').length;
  const totalRecords = history.length;
  const overallPercentage = totalRecords > 0 ? Math.round((presentCount / totalRecords) * 100) : 0;

  const renderItem = ({ item }: any) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.courseText}>{item.course_id}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Ionicons name="location" size={16} color="#00E5FF" />
        <Text style={styles.locationText}>Location Verified</Text>
      </View>
      <Text style={styles.dateText}>{new Date(item.timestamp).toLocaleString()}</Text>
    </View>
  );

  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header Block */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Attendance</Text>
            <Text style={styles.subtitle}>Welcome, {studentId}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.replace('LoginScreen')}>
            <Ionicons name="log-out-outline" size={18} color="#FF9800" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
        
        {/* Separator Line */}
        <View style={styles.separatorLine} />

        <View style={styles.content}>
          {loading ? (
            <ActivityIndicator size="large" color="#00E5FF" style={{ marginTop: 50 }} />
          ) : (
            <>
              {/* Summary Block */}
              <View style={styles.summaryContainer}>
                <Text style={styles.summaryTitle}>ATTENDANCE SUMMARY</Text>
                
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{overallPercentage}%</Text>
                    <Text style={styles.statLabel}>Overall</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{presentCount}</Text>
                    <Text style={styles.statLabel}>Present</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{absentCount}</Text>
                    <Text style={styles.statLabel}>Absent</Text>
                  </View>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarBackground}>
                  <View style={[styles.progressBarFill, { width: `${overallPercentage}%` }]} />
                </View>
              </View>

              {/* Recent Records List */}
              <Text style={styles.sectionTitle}>Recent Records</Text>
              
              <FlatList
                data={history}
                keyExtractor={(_, i) => i.toString()}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>No attendance records found.</Text>
                  </View>
                }
              />
            </>
          )}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  safeArea: { flex: 1, paddingTop: 40 },
  
  // Header Styles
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
  
  content: { paddingHorizontal: 20, flex: 1 },
  
  // Summary Block
  summaryContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 30,
  },
  summaryTitle: {
    color: '#00E5FF',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#0F2027',
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00E5FF',
    borderRadius: 4,
  },

  // List section
  sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  list: { paddingBottom: 40 },
  
  emptyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  emptyText: { color: '#64748B', fontStyle: 'italic' },
  
  // Record Cards
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16, padding: 20, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  courseText: { fontSize: 20, fontWeight: 'bold', color: '#FFF' },
  statusBadge: { backgroundColor: 'rgba(0,229,255,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#00E5FF', fontWeight: 'bold', fontSize: 12 },
  cardBody: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  locationText: { color: '#00E5FF', marginLeft: 8, fontSize: 14, fontWeight: '500' },
  dateText: { color: '#90A4AE', fontSize: 12 }
});
