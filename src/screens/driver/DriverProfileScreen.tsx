/**
 * UMove Mobile App - Driver Profile Screen
 * Modern, beautiful driver profile with KYC status and earnings stats
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { authService } from '../../services/auth.service';

export default function DriverProfileScreen() {
  const { user, setUser } = useAuthStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshProfile = async () => {
    try {
      setIsRefreshing(true);
      const updated = await authService.getCurrentUser();
      setUser(updated);
    } catch (error) {
      console.error('Refresh profile error:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const InfoCard = ({
    icon,
    label,
    value,
  }: {
    icon: keyof typeof MaterialIcons.glyphMap;
    label: string;
    value: string;
  }) => (
    <View style={styles.infoCard}>
      <View style={styles.infoIconContainer}>
        <MaterialIcons name={icon} size={20} color={Colors.primary[600]} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || 'Not set'}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Gradient Header with Avatar */}
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <MaterialIcons name="arrow-back" size={24} color={Colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Driver Profile</Text>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={refreshProfile}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <MaterialIcons name="refresh" size={22} color={Colors.white} />
            )}
          </TouchableOpacity>
        </View>

        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarContainer}>
            {user?.profilePicture ? (
              <Image
                source={{ uri: user.profilePicture }}
                style={styles.avatar}
              />
            ) : (
              <LinearGradient
                colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
                style={styles.avatarPlaceholder}
              >
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0).toUpperCase() || 'D'}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.onlineIndicator} />
          </View>
          <Text style={styles.userName}>{user?.name || 'Driver'}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.roleBadge}>
              <MaterialIcons name="local-shipping" size={14} color={Colors.white} />
              <Text style={styles.roleText}>Driver</Text>
            </View>
            <View style={[styles.kycBadge, { backgroundColor: 'rgba(34, 197, 94, 0.2)' }]}>
              <Text style={[styles.kycText, { color: Colors.success[400] }]}>KYC Pending</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Personal Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.sectionCard}>
            <InfoCard
              icon="person"
              label="Full Name"
              value={user?.name || ''}
            />
            <View style={styles.cardDivider} />
            <InfoCard
              icon="email"
              label="Email Address"
              value={user?.email || ''}
            />
            <View style={styles.cardDivider} />
            <InfoCard
              icon="phone"
              label="Phone Number"
              value={user?.phoneNumber || user?.phone || ''}
            />
          </View>
        </View>

        {/* Account Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.sectionCard}>
            <InfoCard
              icon="verified-user"
              label="Account Status"
              value={user?.status === 'ACTIVE' ? 'Verified' : 'Pending'}
            />
            <View style={styles.cardDivider} />
            <InfoCard
              icon="calendar-today"
              label="Member Since"
              value={
                user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-NG', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                  : 'N/A'
              }
            />
          </View>
        </View>

        {/* Driver Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <LinearGradient
                colors={[Colors.primary[500], Colors.primary[400]]}
                style={styles.statGradient}
              >
                <Text style={styles.statIcon}>🚗</Text>
                <Text style={styles.statValue}>0</Text>
                <Text style={styles.statLabel}>Trips</Text>
              </LinearGradient>
            </View>
            <View style={styles.statCard}>
              <LinearGradient
                colors={[Colors.success[500], Colors.success[400]]}
                style={styles.statGradient}
              >
                <Text style={styles.statIcon}>💰</Text>
                <Text style={styles.statValue}>₦0</Text>
                <Text style={styles.statLabel}>Earned</Text>
              </LinearGradient>
            </View>
            <View style={styles.statCard}>
              <LinearGradient
                colors={[Colors.warning[500], Colors.warning[400]]}
                style={styles.statGradient}
              >
                <Text style={styles.statIcon}>⭐</Text>
                <Text style={styles.statValue}>5.0</Text>
                <Text style={styles.statLabel}>Rating</Text>
              </LinearGradient>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/driver/earnings')}
            >
              <View style={[styles.actionIcon, { backgroundColor: Colors.success[50] }]}>
                <MaterialIcons name="account-balance-wallet" size={24} color={Colors.success[600]} />
              </View>
              <Text style={styles.actionLabel}>Earnings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/driver/order-history')}
            >
              <View style={[styles.actionIcon, { backgroundColor: Colors.primary[50] }]}>
                <MaterialIcons name="history" size={24} color={Colors.primary[600]} />
              </View>
              <Text style={styles.actionLabel}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/driver/settings')}
            >
              <View style={[styles.actionIcon, { backgroundColor: Colors.gray[100] }]}>
                <MaterialIcons name="settings" size={24} color={Colors.gray[600]} />
              </View>
              <Text style={styles.actionLabel}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Spacer for footer */}
        <View style={styles.footerSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[100],
  },
  headerGradient: {
    paddingTop: 50,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.white,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.success[500],
    borderWidth: 3,
    borderColor: Colors.white,
  },
  userName: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: Spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
    gap: Spacing.xs,
  },
  roleText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.white,
    fontWeight: Typography.fontWeights.medium as any,
  },
  kycBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
  },
  kycText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium as any,
  },
  content: {
    flex: 1,
    marginTop: -Spacing.lg,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[600],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[500],
    marginBottom: 2,
  },
  infoValue: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    fontWeight: Typography.fontWeights.medium as any,
  },
  cardDivider: {
    height: 1,
    backgroundColor: Colors.gray[100],
    marginLeft: 56,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statGradient: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: Spacing.xs,
  },
  statValue: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  statLabel: {
    fontSize: Typography.fontSizes.xs,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: Typography.fontWeights.medium as any,
  },
  actionsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  actionLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[700],
    fontWeight: Typography.fontWeights.medium as any,
  },
  footerSpacer: {
    height: Spacing.xxl,
  },
});
