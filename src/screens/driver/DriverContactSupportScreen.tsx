/**
 * UMove Mobile App - Driver Contact Support Screen
 * Driver-specific support contact details with quick actions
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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors, Typography, Spacing } from '../../constants/theme';

const DRIVER_SUPPORT_EMAIL = 'driver-support@umove.com';
const DRIVER_SUPPORT_PHONE = '0802311112';

type ContactAction = {
  icon: keyof typeof MaterialIcons.glyphMap;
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

export default function DriverContactSupportScreen() {
  const actions: ContactAction[] = [
    {
      icon: 'email',
      label: 'Email Driver Support',
      value: DRIVER_SUPPORT_EMAIL,
      description: 'Best for detailed questions, document issues, or screenshots.',
      onPress: () =>
        openUrl(
          `mailto:${DRIVER_SUPPORT_EMAIL}`,
          'Email is not available on this device.'
        ),
    },
    {
      icon: 'phone',
      label: 'Call Driver Support',
      value: DRIVER_SUPPORT_PHONE,
      description: 'Priority line for urgent driver issues.',
      onPress: () =>
        openUrl(
          `tel:${DRIVER_SUPPORT_PHONE}`,
          Platform.OS === 'web'
            ? 'Phone calls are not supported in this browser.'
            : 'Phone calls are not available on this device.'
        ),
    },
    {
      icon: 'chat',
      label: 'WhatsApp Support',
      value: 'Chat with us',
      description: 'Quick responses for active trip issues.',
      onPress: () =>
        openUrl(
          `https://wa.me/234802311112`,
          'WhatsApp is not available on this device.'
        ),
    },
  ];

  const quickLinks = [
    {
      icon: 'account-balance-wallet' as keyof typeof MaterialIcons.glyphMap,
      label: 'Earnings Issues',
      route: '/driver/earnings',
    },
    {
      icon: 'help-outline' as keyof typeof MaterialIcons.glyphMap,
      label: 'FAQ & Help Center',
      route: '/driver/help-center',
    },
    {
      icon: 'history' as keyof typeof MaterialIcons.glyphMap,
      label: 'Order History',
      route: '/driver/order-history',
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
          <MaterialIcons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Driver Support</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.heroIconContainer}>
            <MaterialIcons name="support-agent" size={40} color={Colors.primary[600]} />
          </View>
          <Text style={styles.heroTitle}>Dedicated Driver Support</Text>
          <Text style={styles.heroSubtitle}>
            Our driver support team is available to help with earnings, orders, verification, and account issues.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Channels</Text>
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
                <MaterialIcons name={action.icon} size={24} color={Colors.primary[600]} />
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>{action.label}</Text>
                <Text style={styles.actionValue}>{action.value}</Text>
                <Text style={styles.actionDescription}>{action.description}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={Colors.gray[400]} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Links</Text>
          <View style={styles.quickLinksContainer}>
            {quickLinks.map((link) => (
              <TouchableOpacity
                key={link.label}
                style={styles.quickLinkCard}
                onPress={() => router.push(link.route as any)}
                activeOpacity={0.8}
              >
                <View style={styles.quickLinkIcon}>
                  <MaterialIcons name={link.icon} size={22} color={Colors.primary[600]} />
                </View>
                <Text style={styles.quickLinkLabel}>{link.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driver Support Hours</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MaterialIcons name="schedule" size={20} color={Colors.primary[600]} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoTitle}>24/7 Support</Text>
                <Text style={styles.infoValue}>We&apos;re here around the clock for active drivers</Text>
              </View>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <MaterialIcons name="priority-high" size={20} color={Colors.warning[600]} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoTitle}>Priority Response</Text>
                <Text style={styles.infoValue}>Active trip issues get immediate attention</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tips for Faster Support</Text>
          <View style={styles.tipCard}>
            <View style={styles.tipItem}>
              <MaterialIcons name="check-circle" size={18} color={Colors.success[600]} />
              <Text style={styles.tipText}>Include your driver ID when contacting support</Text>
            </View>
            <View style={styles.tipItem}>
              <MaterialIcons name="check-circle" size={18} color={Colors.success[600]} />
              <Text style={styles.tipText}>Provide order ID for trip-related issues</Text>
            </View>
            <View style={styles.tipItem}>
              <MaterialIcons name="check-circle" size={18} color={Colors.success[600]} />
              <Text style={styles.tipText}>Attach screenshots when reporting app problems</Text>
            </View>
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
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heroIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  heroTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    lineHeight: 20,
    textAlign: 'center',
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
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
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
  quickLinksContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  quickLinkCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: Spacing.md,
    alignItems: 'center',
    flex: 1,
    minWidth: 100,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  quickLinkIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  quickLinkLabel: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium as any,
    color: Colors.gray[700],
    textAlign: 'center',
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoTextContainer: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  infoTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 2,
  },
  infoValue: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.gray[200],
    marginVertical: Spacing.md,
  },
  tipCard: {
    backgroundColor: Colors.success[50],
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.success[100],
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  tipText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.success[800],
    marginLeft: Spacing.sm,
    flex: 1,
    lineHeight: 20,
  },
  footerSpacing: {
    height: Spacing.xxl,
  },
});
