import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import StatsScreen from '../screens/StatsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RoutineScreen from '../screens/RoutineScreen';
import HistoryScreen from '../screens/HistoryScreen';
import { useTheme } from '../context/ThemeContext';

const Tab = createMaterialTopTabNavigator();

export default function MainTabNavigator() {
  const { tokens } = useTheme();
  const c = tokens.colors;
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Perfil"
      tabBarPosition="bottom"
      screenOptions={({ route }) => ({
        swipeEnabled: true,
        animationEnabled: true,
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'help';

          if (route.name === 'Estadísticas')
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          else if (route.name === 'Perfil') iconName = focused ? 'flash' : 'flash-outline';
          else if (route.name === 'Rutina') iconName = focused ? 'barbell' : 'barbell-outline';
          else if (route.name === 'Historial') iconName = focused ? 'calendar' : 'calendar-outline';

          return <Ionicons name={iconName} size={20} color={color} />;
        },
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textTertiary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          textTransform: 'none',
          letterSpacing: 0.1,
          marginTop: 2,
        },
        tabBarIndicatorStyle: {
          backgroundColor: c.accent,
          height: 2,
          borderRadius: 1,
          top: 0,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Math.max(insets.bottom, 12),
          height: 58,
          borderRadius: 18,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          elevation: 0,
          shadowOpacity: 0,
          overflow: 'hidden',
        },
      })}
    >
      <Tab.Screen name="Estadísticas" component={StatsScreen} options={{ tabBarLabel: 'Progreso' }} />
      <Tab.Screen name="Perfil" component={ProfileScreen} options={{ tabBarLabel: 'Entrenar' }} />
      <Tab.Screen name="Rutina" component={RoutineScreen} options={{ tabBarLabel: 'Rutina' }} />
      <Tab.Screen name="Historial" component={HistoryScreen} options={{ tabBarLabel: 'Historial' }} />
    </Tab.Navigator>
  );
}
