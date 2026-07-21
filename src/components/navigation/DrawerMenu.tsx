/**
 * UMove Mobile App - Drawer Menu Component
 * Beautiful side navigation drawer with smooth animations
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import { showAlert } from '../ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { useAppStore } from '../../store/app.store';
import { authService } from '../../services/auth.service';
import ModeSwitcher from '../ui/ModeSwitcher';
import { formatShortName } from '../../utils/name';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;

interface DrawerMenuProps {
  visible: boolean;
  onClose: () => void;
}

export default function DrawerMenu({ visible, onClose }: DrawerMenuProps) {
  const slideAnim = React.useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;
  const { user, logout } = useAuthStore();
  const { mode } = useAppStore();

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleNavigation = (route: string) => {
    onClose();
    setTimeout(() => {
      router.push(route as any);
    }, 300);
  };

  const handleLogout = () => {
    showAlert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              onClose();
              await authService.logout();
              logout();
              router.replace('/phone-input');
            } catch (error) {
              console.error('Logout error:', error);
              logout();
              router.replace('/phone-input');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    showAlert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            showAlert('Coming Soon', 'Account deletion will be available soon.');
          },
        },
      ]
    );
  };

  const DrawerItem = ({
    icon,
    label,
    route,
    badge,
  }: {
    icon: string;
    label: string;
    route: string;
    badge?: string;
  }) => (
    <TouchableOpacity
      style={styles.drawerItem}
      onPress={() => handleNavigation(route)}
      activeOpacity={0.7}
    >
      <View style={styles.drawerItemIcon}>
        <Text style={styles.drawerItemIconEmoji}>{icon}</Text>
      </View>
      <Text style={styles.drawerItemLabel}>{label}</Text>
      {badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      <MaterialIcons name="chevron-right" size={24} color={Colors.gray[400]} />
    </TouchableOpacity>
  );

  const DrawerSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.drawerSection}>
      <Text style={styles.drawerSectionTitle}>{title}</Text>
      {children}
    </View>
  );

  const isDriver = mode === 'DRIVER';

  const mainItems = isDriver
    ? [
      { icon: '🏠', label: 'Home', route: '/(tabs)/home' },
      { icon: '📋', label: 'Requests', route: '/driver/order-requests' },
      { icon: '🕓', label: 'Order History', route: '/driver/order-history' },
      { icon: '💰', label: 'Earnings', route: '/driver/earnings' },
    ]
    : [
      { icon: '🏠', label: 'Home', route: '/(tabs)/home' },
      { icon: '📋', label: 'Order History', route: '/customer/order-history' },
      { icon: '👤', label: 'Profile', route: '/customer/profile' },
    ];

  // Verification items only for driver mode
  const verificationItems = isDriver
    ? [
      { icon: '📄', label: 'Documents', route: '/driver/documents' },
      { icon: '🚗', label: 'Vehicle', route: '/driver/vehicle' },
    ]
    : [];

  const accountItems = isDriver
    ? [
      { icon: '👤', label: 'Profile', route: '/driver/profile' },
      { icon: '⚙️', label: 'Settings', route: '/driver/settings' },
    ]
    : [
      { icon: '⚙️', label: 'Settings', route: '/customer/settings' },
    ];

  const supportItems = isDriver
    ? [
      { icon: '❓', label: 'Help Center', route: '/driver/help-center' },
      { icon: '📞', label: 'Contact Us', route: '/driver/contact' },
      { icon: '⭐', label: 'Rate App', route: '/driver/rate-app' },
    ]
    : [
      { icon: '❓', label: 'Help Center', route: '/customer/help-center' },
      { icon: '📞', label: 'Contact Us', route: '/customer/contact' },
      { icon: '⭐', label: 'Rate App', route: '/customer/rate-app' },
    ];

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={onClose}
      animationType="none"
    >
      <View style={styles.container}>
        {/* Overlay */}
        <Pressable style={styles.overlay} onPress={onClose}>
          <Animated.View
            style={[
              styles.overlayBackground,
              {
                opacity: overlayOpacity,
              },
            ]}
          />
        </Pressable>

        {/* Drawer */}
        <Animated.View
          style={[
            styles.drawer,
            {
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {/* Header */}
          <LinearGradient
            colors={[Colors.primary[600], Colors.primary[400]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <MaterialIcons name="close" size={20} color={Colors.white} />
            </TouchableOpacity>

            <View style={styles.profileSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.userName} numberOfLines={1} ellipsizeMode="tail">
                  {user ? formatShortName(user, 'Guest User') : 'Guest User'}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1} ellipsizeMode="tail">
                  {user?.email || user?.phone || ''}
                </Text>
              </View>
            </View>

            {/* Mode Switcher */}
            <View style={styles.modeSwitcherContainer}>
              <ModeSwitcher onSwitched={onClose} />
            </View>
          </LinearGradient>

          {/* Menu Items */}
          <ScrollView
            style={styles.menuContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Main Navigation */}
            <DrawerSection title="Main">
              {mainItems.map((item) => (
                <DrawerItem
                  key={`${item.label}-${item.route}`}
                  icon={item.icon}
                  label={item.label}
                  route={item.route}
                />
              ))}
            </DrawerSection>

            {/* Verification - Driver Only */}
            {verificationItems.length > 0 && (
              <DrawerSection title="Verification">
                {verificationItems.map((item) => (
                  <DrawerItem
                    key={`${item.label}-${item.route}`}
                    icon={item.icon}
                    label={item.label}
                    route={item.route}
                  />
                ))}
              </DrawerSection>
            )}

            {/* Account */}
            <DrawerSection title="Account">
              {accountItems.map((item) => (
                <DrawerItem
                  key={`${item.label}-${item.route}`}
                  icon={item.icon}
                  label={item.label}
                  route={item.route}
                />
              ))}
            </DrawerSection>

            {/* Support */}
            <DrawerSection title="Support">
              {supportItems.map((item) => (
                <DrawerItem
                  key={`${item.label}-${item.route}`}
                  icon={item.icon}
                  label={item.label}
                  route={item.route}
                />
              ))}
            </DrawerSection>

            {/* Footer Spacing */}
            <View style={styles.footerSpacing} />
          </ScrollView>

          {/* Compact Danger Zone Footer */}
          <View style={styles.drawerFooter}>
            <View style={styles.dangerRow}>
              <TouchableOpacity
                style={styles.dangerButton}
                onPress={handleLogout}
                activeOpacity={0.7}
              >
                <Text style={styles.dangerIcon}>🚪</Text>
                <Text style={styles.dangerText}>Logout</Text>
              </TouchableOpacity>

              <View style={styles.dangerDivider} />

              <TouchableOpacity
                style={styles.dangerButton}
                onPress={handleDeleteAccount}
                activeOpacity={0.7}
              >
                <Text style={styles.dangerIcon}>🗑️</Text>
                <Text style={styles.dangerText}>Delete</Text>
              </TouchableOpacity>
            </View>

            {/* App Version - inline with danger buttons */}
            <Text style={styles.appInfoText}>UMove v1.0.0</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Colors.white,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 16,
  },
  header: {
    paddingTop: 50,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    // Reserve space for the absolutely-positioned close button (top-right) so a
    // long name truncates before it reaches the icon.
    paddingRight: 44,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  profileInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  userName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: Typography.fontSizes.sm,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: Spacing.lg,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    flex: 1,
  },
  drawerSection: {
    marginTop: Spacing.lg,
  },
  drawerSectionTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[500],
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  drawerItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  drawerItemIconEmoji: {
    fontSize: 20,
  },
  drawerItemLabel: {
    flex: 1,
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.medium as any,
    color: Colors.gray[900],
  },
  badge: {
    backgroundColor: Colors.danger[500],
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: Spacing.sm,
  },
  badgeText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  modeSwitcherContainer: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  dangerIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  dangerText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.danger[600],
  },
  dangerDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.gray[300],
    marginHorizontal: Spacing.sm,
  },
  appInfoText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[400],
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  footerSpacing: {
    height: Spacing.md,
  },
});


