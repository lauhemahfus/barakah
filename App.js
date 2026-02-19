import React, { useEffect, useState, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet, ActivityIndicator, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider, useApp } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import OnboardingScreen from './src/screens/OnboardingScreen';
import { Colors } from './src/constants/theme';

// Suppress known Expo Go limitations
LogBox.ignoreLogs([
  'expo-notifications',
  'Notifications not supported',
]);

function AppContent() {
  const { isReady, onboardingComplete, updateSetting } = useApp();
  const [showOnboarding, setShowOnboarding] = useState(null);

  useEffect(() => {
    if (isReady) {
      setShowOnboarding(!onboardingComplete);
    }
  }, [isReady, onboardingComplete]);

  if (!isReady || showOnboarding === null) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingTitle}>﷽</Text>
        <Text style={styles.loadingName}>Barakah</Text>
        <ActivityIndicator size="small" color={Colors.primary} style={styles.spinner} />
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <OnboardingScreen
        onComplete={() => setShowOnboarding(false)}
        updateSetting={updateSetting}
      />
    );
  }

  return (
    <>
      <StatusBar style="dark" backgroundColor={Colors.background} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  loadingTitle: {
    fontSize: 36,
    color: Colors.primary,
    marginBottom: 12,
  },
  loadingName: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  spinner: {
    marginTop: 20,
  },
});
