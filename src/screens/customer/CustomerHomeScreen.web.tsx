/**
 * UMove Mobile App - Customer Home Screen (Web Fallback)
 * Web doesn't support full location tracking and maps, so we show a simplified interface
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import DrawerMenu from '../../components/navigation/DrawerMenu';

export default function CustomerHomeScreenWeb() {
  const [drawerVisible, setDrawerVisible] = useState(false);

  return (
    <View style={styles.container}>
      {/* Hamburger Menu Button */}
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setDrawerVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
      </TouchableOpacity>

      {/* Drawer Menu */}
      <DrawerMenu
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Main Content */}
      <View style={styles.content}>
        <Text style={styles.icon}>🚕</Text>
        <Text style={styles.title}>Customer Interface</Text>
        <Text style={styles.subtitle}>Web Version - Limited Features</Text>

        <Text style={styles.text}>
          The full customer interface with live maps and location tracking
          requires native functionality.{'\n\n'}
          For the complete experience, please use the Android or iOS app.
        </Text>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/customer/order-history')}
          >
            <Text style={styles.actionIcon}>🕐</Text>
            <Text style={styles.actionText}>Order History</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/customer/profile')}
          >
            <Text style={styles.actionIcon}>👤</Text>
            <Text style={styles.actionText}>Profile</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.hint}>
          Switch to Driver mode from the menu to test driver features.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  menuButton: {
    position: 'absolute',
    top: 50,
    left: Spacing.lg,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    padding: Spacing.sm,
    zIndex: 1000,
  },
  menuIconLine: {
    width: 24,
    height: 3,
    backgroundColor: Colors.primary[600],
    borderRadius: 2,
    marginVertical: 2,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  icon: {
    fontSize: 72,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSizes['2xl'],
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.primary[600],
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  text: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
    maxWidth: 500,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  actionButton: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: Spacing.lg,
    alignItems: 'center',
    minWidth: 120,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  actionText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  hint: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[600],
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: Spacing.lg,
  },
});
