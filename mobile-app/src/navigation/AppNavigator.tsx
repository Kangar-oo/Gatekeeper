import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';

import LoginScreen from '../screens/LoginScreen';
import AdminDashboard from '../screens/Admin/AdminDashboard';
import ProfessorDashboard from '../screens/Professor/ProfessorDashboard';
import ScanRoomScreen from '../screens/Professor/ScanRoomScreen';
import HistoryScreen from '../screens/Student/HistoryScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="LoginScreen" component={LoginScreen} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        <Stack.Screen name="ProfessorDashboard" component={ProfessorDashboard} />
        <Stack.Screen name="ProfessorScanRoom" component={ScanRoomScreen} />
        <Stack.Screen name="StudentHistory" component={HistoryScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
