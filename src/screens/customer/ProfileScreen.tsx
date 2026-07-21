/**
 * UMove Mobile App - Profile Screen
 * Modern, beautiful user profile screen with enhanced UI
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { authService } from '../../services/auth.service';

export default function ProfileScreen() {
  const { user, setUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
  });

  const handleEdit = () => {
    setIsEditing(true);
    setFormData({
      name: user?.name || '',
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!formData.firstName.trim()) {
      showAlert('Validation Error', 'First name is required');
      return;
    }

    if (!formData.lastName.trim()) {
      showAlert('Validation Error', 'Last name is required');
      return;
    }

    if (!formData.email.trim()) {
      showAlert('Validation Error', 'Email is required');
      return;
    }

    try {
      setIsSaving(true);
      const updatedUser = await authService.updateProfile({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        email: formData.email.trim().toLowerCase(),
      });

      setUser(updatedUser);
      setIsEditing(false);
      showAlert('Success', 'Profile updated successfully');
    } catch (error: any) {
      console.error('Update profile error:', error);
      showAlert(
        'Update Failed',
        error.response?.data?.message || 'Failed to update profile'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const InfoCard = ({
    icon,
    label,
    value,
    editable = false,
    editValue,
    onChangeText,
    placeholder,
    keyboardType = 'default',
  }: {
    icon: keyof typeof MaterialIcons.glyphMap;
    label: string;
    value: string;
    editable?: boolean;
    editValue?: string;
    onChangeText?: (text: string) => void;
    placeholder?: string;
    keyboardType?: 'default' | 'email-address';
  }) => (
    <View style={styles.infoCard}>
      <View style={styles.infoIconContainer}>
        <MaterialIcons name={icon} size={20} color={Colors.primary[600]} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        {isEditing && editable ? (
          <TextInput
            style={styles.infoInput}
            value={editValue}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={Colors.gray[400]}
            keyboardType={keyboardType}
            autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
          />
        ) : (
          <Text style={styles.infoValue}>{value || 'Not set'}</Text>
        )}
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
          <Text style={styles.headerTitle}>My Profile</Text>
          {!isEditing ? (
            <TouchableOpacity
              style={styles.editButton}
              onPress={handleEdit}
            >
              <MaterialIcons name="edit" size={20} color={Colors.white} />
            </TouchableOpacity>
          ) : (
            <View style={styles.editButtonPlaceholder} />
          )}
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
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </LinearGradient>
            )}
            {isEditing && (
              <TouchableOpacity style={styles.cameraButton}>
                <MaterialIcons name="camera-alt" size={18} color={Colors.white} />
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>
          <Text style={styles.userRole}>Customer</Text>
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
              label="First Name"
              value={user?.firstName || user?.name?.split(' ')[0] || ''}
              editable
              editValue={formData.firstName}
              onChangeText={(text) => setFormData({ ...formData, firstName: text })}
              placeholder="Enter first name"
            />
            <View style={styles.cardDivider} />
            <InfoCard
              icon="person-outline"
              label="Last Name"
              value={user?.lastName || user?.name?.split(' ').slice(1).join(' ') || ''}
              editable
              editValue={formData.lastName}
              onChangeText={(text) => setFormData({ ...formData, lastName: text })}
              placeholder="Enter last name"
            />
            <View style={styles.cardDivider} />
            <InfoCard
              icon="email"
              label="Email Address"
              value={user?.email || ''}
              editable
              editValue={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              placeholder="Enter email"
              keyboardType="email-address"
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

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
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
                <Text style={styles.statLabel}>Spent</Text>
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

        {/* Spacer for footer */}
        <View style={styles.footerSpacer} />
      </ScrollView>

      {/* Save/Cancel Footer when editing */}
      {isEditing && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancel}
            disabled={isSaving}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
            style={styles.saveButtonWrapper}
          >
            <LinearGradient
              colors={[Colors.primary[600], Colors.primary[400]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <>
                  <MaterialIcons name="check" size={20} color={Colors.white} />
                  <Text style={styles.saveButtonText}>Save</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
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
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButtonPlaceholder: {
    width: 40,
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
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary[700],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  userName: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  userRole: {
    fontSize: Typography.fontSizes.sm,
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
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
  infoInput: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    fontWeight: Typography.fontWeights.medium as any,
    borderWidth: 1,
    borderColor: Colors.primary[200],
    borderRadius: 8,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.primary[50],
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
  footerSpacer: {
    height: Spacing.xxl,
  },
  footer: {
    flexDirection: 'row',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
    gap: Spacing.md,
  },
  cancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.gray[200],
  },
  cancelButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[700],
  },
  saveButtonWrapper: {
    flex: 1,
  },
  saveButton: {
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  saveButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
});
