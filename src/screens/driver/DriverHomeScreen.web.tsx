/**
 * UMove Mobile App - Driver Home Screen (Web Fallback)
 * Web doesn't support react-native-maps, so we show a message
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing } from '../../constants/theme';

export default function DriverHomeScreenWeb() {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>DRIVER</Text>
      <Text style={styles.title}>Driver Mode Not Available on Web</Text>
      <Text style={styles.text}>
        The driver interface requires native maps functionality.{'\n'}
        Please use the Android or iOS app to access driver features.
      </Text>
      <Text style={styles.hint}>
        This is a placeholder for web. The full driver interface works on mobile.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
    backgroundColor: Colors.gray[50],
  },
  icon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  text: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  hint: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[600],
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
