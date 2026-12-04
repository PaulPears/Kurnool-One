import React, { useEffect, useRef } from 'react';
import { Platform, BackHandler, ToastAndroid } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import DirectoryScreen from '../screens/DirectoryScreen';
import ExploreScreen from '../screens/ExploreScreen';
import OffersScreen from '../screens/OffersScreen';
import ProfileScreen from '../screens/ProfileScreen';

import BusinessDetailScreen from '../screens/BusinessDetailScreen';
import ProfessionalDetailScreen from '../screens/ProfessionalDetailScreen';
import RegisterBusinessScreen from '../screens/RegisterBusinessScreen';
import SearchScreen from '../screens/SearchScreen';
import MobileFirebaseLogin from '../screens/MobileFirebaseLogin';
import EditProfileScreen from '../screens/EditProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import NotificationScreen from '../screens/NotificationScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import ManageBusinessScreen from '../screens/ManageBusinessScreen';
import RegisterProfessionalScreen from '../screens/RegisterProfessionalScreen';
import ManageProfessionalScreen from '../screens/ManageProfessionalScreen';
import SplashScreen from '../screens/SplashScreen';
import NewsScreen from '../screens/NewsScreen';
import TermsScreen from '../screens/TermsScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import DisclaimerScreen from '../screens/DisclaimerScreen';
import HouseRentScreen from '../screens/HouseRentScreen';
import PartnerProgramScreen from '../screens/PartnerProgramScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef<any>();

const linking = {
  prefixes: ['kurnoolone://', 'com.kurnoolone://', 'https://kurnoolone.com'],
  config: {
    screens: {
      Main: {
        screens: {
          Home: 'home',
          Directory: 'directory',
          Explore: 'explore',
          Offers: 'offers',
          Profile: 'profile',
        },
      },
      BusinessDetail: 'business/:businessId',
      ProfessionalDetail: 'professional/:professionalId',
      ManageBusiness: 'manage-business',
      ManageProfessional: 'manage-professional',
      News: 'news',
      HouseRent: 'rent',
      PartnerProgram: 'partner',
      Notifications: 'notifications',
      PrivacyPolicy: 'privacy',
      Terms: 'terms',
      Disclaimer: 'disclaimer',
    },
  },
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      backBehavior="initialRoute"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginBottom: Platform.OS === 'ios' ? 0 : 4,
          letterSpacing: 0.2,
        },
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: (Platform.OS === 'ios' ? 62 : 60) + insets.bottom,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#F3F4F6',
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 6),
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 20,
          elevation: 20,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: any;
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Directory') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'Explore') {
            iconName = focused ? 'compass' : 'compass-outline';
          } else if (route.name === 'Offers') {
            iconName = focused ? 'pricetag' : 'pricetag-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person-circle' : 'person-circle-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Directory" component={DirectoryScreen} options={{ tabBarLabel: 'Businesses' }} />
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ tabBarLabel: 'Explore' }} />
      <Tab.Screen name="Offers" component={OffersScreen} options={{ tabBarLabel: 'Offers' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const lastBackPressedRef = useRef<number>(0);

  /**
   * SINGLE CENTRALIZED ANDROID HARDWARE BACK HANDLER
   * Guarantees the app NEVER accidentally closes from nested/stack screens or tabs:
   * 1. Open React Native <Modal> components natively intercept back via `onRequestClose` first.
   * 2. If the Root Stack has a previous screen (`canGoBack()`), pop cleanly to it.
   * 3. If on a non-Home bottom tab (`Directory`, `Explore`, `Offers`, `Profile`), switch to `Home`.
   * 4. Only when strictly on `Main -> Home` (or `MobileFirebaseLogin`), require double-tap within 2s to exit.
   */
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const onHardwareBackPress = () => {
      if (!navigationRef.isReady()) return false;

      // 1. Pop any screen on the root stack
      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
        return true;
      }

      // 2. Check current active route
      const currentRoute = navigationRef.getCurrentRoute();
      const routeName = currentRoute?.name;

      // If on any non-Home tab inside MainTabs, navigate back to Home tab
      if (routeName && ['Directory', 'Explore', 'Offers', 'Profile'].includes(routeName)) {
        navigationRef.navigate('Main', { screen: 'Home' });
        return true;
      }

      // If somehow on a non-Home/non-Login root screen with empty stack, return to Home instead of closing
      if (routeName && routeName !== 'Home' && routeName !== 'Main' && routeName !== 'MobileFirebaseLogin' && routeName !== 'Splash') {
        navigationRef.navigate('Main', { screen: 'Home' });
        return true;
      }

      // 3. On Home or Login root: require double-tap within 2s to exit
      const now = Date.now();
      if (lastBackPressedRef.current && now - lastBackPressedRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastBackPressedRef.current = now;
      ToastAndroid.show('Press back again to exit Kurnool One', ToastAndroid.SHORT);
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBackPress);
    return () => subscription.remove();
  }, []);

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="MobileFirebaseLogin" component={MobileFirebaseLogin} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
        <Stack.Screen name="ProfessionalDetail" component={ProfessionalDetailScreen} />
        <Stack.Screen name="RegisterBusiness" component={RegisterBusinessScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Notifications" component={NotificationScreen} />
        <Stack.Screen name="UserProfile" component={ProfileScreen} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="ManageBusiness" component={ManageBusinessScreen} />
        <Stack.Screen name="RegisterProfessional" component={RegisterProfessionalScreen} />
        <Stack.Screen name="ManageProfessional" component={ManageProfessionalScreen} />
        <Stack.Screen name="News" component={NewsScreen} />
        <Stack.Screen name="Terms" component={TermsScreen} />
        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
        <Stack.Screen name="Disclaimer" component={DisclaimerScreen} />
        <Stack.Screen name="HouseRent" component={HouseRentScreen} />
        <Stack.Screen name="PartnerProgram" component={PartnerProgramScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
