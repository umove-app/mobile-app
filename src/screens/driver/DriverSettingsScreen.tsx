/**
 * UMove Mobile App - Driver Settings Screen
 * Preferences and shortcuts for driver features
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';

export default function DriverSettingsScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoAcceptEnabled, setAutoAcceptEnabled] = useState(false);
  const [shareLocationEnabled, setShareLocationEnabled] = useState(true);

  const SettingRow = ({
    title,
    value,
    onValueChange,
  }: {
    title: string;
    value: boolean;
    onValueChange: (next: boolean) => void;
  }) => (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{title}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: Colors.gray[300], true: Colors.primary[500] }}
        thumbColor={Colors.white}
      />
    </View>
  );

  const LinkRow = ({ title, route }: { title: string; route: string }) => (
    <TouchableOpacity
      style={styles.linkRow}
      onPress={() => route ? router.push(route as any) : showAlert('Coming Soon', `${title} coming soon.`)}
    >
      <Text style={styles.linkText}>{title}</Text>
      <Text style={styles.linkArrow}>{'>'}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <SettingRow
            title="Notifications"
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
          />
          <SettingRow
            title="Auto-accept Requests"
            value={autoAcceptEnabled}
            onValueChange={setAutoAcceptEnabled}
          />
          <SettingRow
            title="Share Live Location"
            value={shareLocationEnabled}
            onValueChange={setShareLocationEnabled}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          <LinkRow title="Terms of Service" route="" />
          <LinkRow title="Privacy Policy" route="" />
          <View style={styles.infoRow}>
            <Text style={styles.linkText}>App Version</Text>
            <Text style={styles.versionText}>1.0.0</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  backIcon: {
    fontSize: 20,
    color: Colors.white,
  },
  headerTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  settingLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[800],
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  linkText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[800],
  },
  linkArrow: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[400],
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  versionText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[500],
  },
});
