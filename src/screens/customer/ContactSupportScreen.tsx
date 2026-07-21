/**
 * UMove Mobile App - Contact Support Screen
 * Support contact details with quick actions
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';

const SUPPORT_EMAIL = 'help@umove.com';
const SUPPORT_PHONE = '0802311111';

type ContactAction = {
  icon: string;
  label: string;
  value: string;
  description: string;
  onPress: () => void;
};

const openUrl = async (url: string, fallbackMessage: string) => {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      showAlert('Unavailable', fallbackMessage);
      return;
    }
    await Linking.openURL(url);
  } catch (error) {
    showAlert('Unable to open', fallbackMessage);
  }
};

export default function ContactSupportScreen() {
  const actions: ContactAction[] = [
    {
      icon: '@',
      label: 'Email Support',
      value: SUPPORT_EMAIL,
      description: 'Best for detailed questions or screenshots.',
      onPress: () =>
        openUrl(
          `mailto:${SUPPORT_EMAIL}`,
          'Email is not available on this device.'
        ),
    },
    {
      icon: 'TEL',
      label: 'Call Support',
      value: SUPPORT_PHONE,
      description: 'Reach us quickly for urgent issues.',
      onPress: () =>
        openUrl(
          `tel:${SUPPORT_PHONE}`,
          Platform.OS === 'web'
            ? 'Phone calls are not supported in this browser.'
            : 'Phone calls are not available on this device.'
        ),
    },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}></Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Contact Us</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>We are here to help</Text>
          <Text style={styles.heroSubtitle}>
            Our support team responds within 24 hours. Reach out anytime.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support Channels</Text>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={action.label}
              style={[
                styles.actionCard,
                index !== actions.length - 1 && styles.actionCardSpacing,
              ]}
              onPress={action.onPress}
              activeOpacity={0.8}
            >
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>{action.icon}</Text>
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>{action.label}</Text>
                <Text style={styles.actionValue}>{action.value}</Text>
                <Text style={styles.actionDescription}>{action.description}</Text>
              </View>
              <Text style={styles.actionArrow}>{'>'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support Hours</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Monday - Sunday</Text>
            <Text style={styles.infoValue}>8:00 AM - 8:00 PM WAT</Text>
            <Text style={styles.infoHint}>
              Messages outside these hours will be answered next day.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Tips</Text>
          <View style={styles.tipCard}>
            <Text style={styles.tipText}>
              Include your phone number and a brief description of the issue for
              faster support.
            </Text>
          </View>
        </View>

        <View style={styles.footerSpacing} />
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
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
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
    fontSize: 24,
    color: Colors.white,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  content: {
    flex: 1,
  },
  heroCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: 16,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heroTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  heroSubtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    lineHeight: 20,
  },
  section: {
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[600],
    marginLeft: Spacing.lg,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  actionCardSpacing: {
    marginBottom: Spacing.md,
  },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionIconText: {
    fontSize: 14,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[700],
    letterSpacing: 0.5,
  },
  actionText: {
    flex: 1,
  },
  actionLabel: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  actionValue: {
    fontSize: Typography.fontSizes.md,
    color: Colors.primary[600],
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
  },
  actionArrow: {
    fontSize: 28,
    color: Colors.gray[300],
    fontWeight: '300',
  },
  infoCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  infoTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 6,
  },
  infoValue: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    marginBottom: 6,
  },
  infoHint: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[500],
  },
  tipCard: {
    backgroundColor: Colors.primary[50],
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },
  tipText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[700],
    lineHeight: 20,
  },
  footerSpacing: {
    height: Spacing.xxl,
  },
});
