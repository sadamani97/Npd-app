import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text } from 'react-native';
import UserDashboardScreen from '../screens/user/UserDashboardScreen';
import FoodMenuScreen from '../screens/user/FoodMenuScreen';
import FoodConfirmationScreen from '../screens/user/FoodConfirmationScreen';
import ComplaintsScreen from '../screens/user/ComplaintsScreen';
import CircularsScreen from '../screens/user/CircularsScreen';
import PaymentHistoryScreen from '../screens/user/PaymentHistoryScreen';
import ProfileScreen from '../screens/user/ProfileScreen';
import { COLORS } from '../styles/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function ResidentTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: {
          backgroundColor: COLORS.surface,
          elevation: 1,
          shadowOpacity: 0.06,
        },
        headerTitleStyle: { fontWeight: '800', color: COLORS.textPrimary, fontSize: 18 },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
        tabBarStyle: {
          paddingTop: 6,
          height: 64,
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
        },
        tabBarIcon: ({ focused }) => {
          let icon = '🏠';
          if (route.name === 'Home') icon = '🏠';
          if (route.name === 'FoodMenu') icon = '🍱';
          if (route.name === 'Payments') icon = '💳';
          if (route.name === 'Circulars') icon = '📢';
          if (route.name === 'Profile') icon = '👤';
          return <Text style={{ fontSize: focused ? 22 : 19 }}>{icon}</Text>;
        },
      })}
    >
      <Tab.Screen name="Home" component={UserDashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="FoodMenu" component={FoodMenuScreen} options={{ title: 'Food Menu' }} />
      <Tab.Screen name="Payments" component={PaymentHistoryScreen} options={{ title: 'Payments' }} />
      <Tab.Screen name="Circulars" component={CircularsScreen} options={{ title: 'Notices' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function UserTabNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: '800', color: COLORS.textPrimary },
        headerTintColor: COLORS.primary,
      }}
    >
      <Stack.Screen
        name="ResidentTabs"
        component={ResidentTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="FoodConfirmation"
        component={FoodConfirmationScreen}
        options={{ title: 'Food Confirmation' }}
      />
      <Stack.Screen
        name="Complaints"
        component={ComplaintsScreen}
        options={{ title: 'My Complaints' }}
      />
    </Stack.Navigator>
  );
}
