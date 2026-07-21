/**
 * UMove Mobile App - Splash Screen
 * Beautiful animated splash screen with blue theme
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../constants/theme';
import { useAuthStore } from '../store/auth.store';
import { useAppStore } from '../store/app.store';
import { migrateTokensToSecureStore } from '../services/token-storage';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const { initializeAuth, isAuthenticated, isLoading } = useAuthStore();
  const { initializeMode } = useAppStore();

  // Animation values
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start animations
    startAnimations();

    // Migrate any legacy AsyncStorage tokens into SecureStore BEFORE reading
    // auth state, so already-logged-in users keep their session. Then restore
    // the persisted mode hint and initialize authentication. initializeAuth()
    // re-syncs mode with the authenticated role afterwards, so the
    // authenticated role always wins over the persisted hint.
    (async () => {
      await migrateTokensToSecureStore();
      await initializeMode();
      await initializeAuth();
    })();
  }, []);

  useEffect(() => {
    // Navigate after auth check is complete
    if (!isLoading) {
      const timer = setTimeout(() => {
        if (isAuthenticated) {
          router.replace('/(tabs)/home');
        } else {
          router.replace('/onboarding');
        }
      }, 2500); // Show splash for at least 2.5 seconds

      return () => clearTimeout(timer);
    }
  }, [isLoading, isAuthenticated]);

  const startAnimations = () => {
    // Logo scale and fade in
    Animated.parallel([
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 800,
        easing: Easing.elastic(1.2),
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Text fade in (delayed)
    Animated.timing(textOpacity, {
      toValue: 1,
      duration: 600,
      delay: 400,
      useNativeDriver: true,
    }).start();

    // Continuous pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[Colors.primary[900], Colors.primary[700], Colors.primary[500]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Animated Circles - Background decoration */}
      <View style={styles.circleContainer}>
        <Animated.View
          style={[
            styles.circle,
            styles.circle1,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.circle,
            styles.circle2,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      </View>

      {/* Logo and Brand */}
      <View style={styles.content}>
        {/* Logo Container with animated background */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <View style={styles.logoBackground}>
            <Text style={styles.logoIcon}>🚚</Text>
          </View>
        </Animated.View>

        {/* App Name */}
        <Animated.View style={[styles.brandContainer, { opacity: textOpacity }]}>
          <Text style={styles.appName}>UMove</Text>
          <Text style={styles.tagline}>Your Logistics Partner</Text>
        </Animated.View>
      </View>

      {/* Loading Indicator */}
      <Animated.View style={[styles.loadingContainer, { opacity: textOpacity }]}>
        <View style={styles.loadingDot} />
        <View style={[styles.loadingDot, styles.loadingDotDelay1]} />
        <View style={[styles.loadingDot, styles.loadingDotDelay2]} />
      </Animated.View>

      {/* Version */}
      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary[900],
  },
  circleContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  circle1: {
    width: width * 1.5,
    height: width * 1.5,
    top: -width * 0.5,
    right: -width * 0.3,
  },
  circle2: {
    width: width * 1.2,
    height: width * 1.2,
    bottom: -width * 0.4,
    left: -width * 0.4,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoContainer: {
    marginBottom: Spacing.xl,
  },
  logoBackground: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  logoIcon: {
    fontSize: 70,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  appName: {
    fontSize: 48,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  tagline: {
    fontSize: Typography.fontSizes.lg,
    color: Colors.gray[100],
    marginTop: Spacing.xs,
    letterSpacing: 1,
    opacity: 0.9,
  },
  loadingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xxl * 2,
  },
  loadingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.white,
    marginHorizontal: 5,
    opacity: 0.7,
  },
  loadingDotDelay1: {
    opacity: 0.5,
  },
  loadingDotDelay2: {
    opacity: 0.3,
  },
  footer: {
    position: 'absolute',
    bottom: Spacing.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  versionText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[100],
    opacity: 0.7,
  },
});
