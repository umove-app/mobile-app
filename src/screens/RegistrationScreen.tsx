/**
 * UMove Mobile App - Registration Screen
 * Beautiful registration form with validation
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../constants/theme';
import { useAuthStore } from '../store/auth.store';
import { useAppStore } from '../store/app.store';
import { authService } from '../services/auth.service';
import { UserRole } from '../types/api.types';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
}

export default function RegistrationScreen() {
  const { phoneNumber, setUser, setError } = useAuthStore();
  const { mode, setModeLocal } = useAppStore();
  const isDriver = mode === 'DRIVER';
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // First Name validation
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    } else if (formData.firstName.trim().length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters';
    }

    // Last Name validation
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    } else if (formData.lastName.trim().length < 2) {
      newErrors.lastName = 'Last name must be at least 2 characters';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    if (!phoneNumber) {
      showAlert('Error', 'Phone number is missing. Please start over.');
      router.replace('/phone-input');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const firstName = formData.firstName.trim();
      const lastName = formData.lastName.trim();
      const fullName = `${firstName} ${lastName}`.trim();

      const updatedUser = await authService.updateProfile({
        firstName,
        lastName,
        name: fullName,
        email: formData.email.trim().toLowerCase(),
        role: isDriver ? UserRole.DRIVER : UserRole.CUSTOMER,
      });

      setUser(updatedUser);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      console.error('Registration error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Registration failed. Please try again.';
      showAlert('Registration Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={[Colors.white, Colors.gray[50]]}
        style={StyleSheet.absoluteFillObject}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Role Selector */}
        <View style={styles.roleContainer}>
          <Text style={styles.roleLabel}>Registering as</Text>
          <View style={styles.roleToggle}>
            <TouchableOpacity
              style={[styles.roleOption, !isDriver && styles.roleOptionActive]}
              onPress={() => setModeLocal('CUSTOMER')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  !isDriver && styles.roleOptionTextActive,
                ]}
              >
                Customer
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleOption, isDriver && styles.roleOptionActive]}
              onPress={() => setModeLocal('DRIVER')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  isDriver && styles.roleOptionTextActive,
                ]}
              >
                Driver
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={[Colors.primary[600], Colors.primary[400]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconBackground}
            >
              <Text style={styles.icon}>👤</Text>
            </LinearGradient>
          </View>

          <Text style={styles.title}>Complete Your Profile</Text>
          <Text style={styles.subtitle}>
            Just a few more details to get you started
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* First Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>First Name</Text>
            <View style={[styles.inputWrapper, errors.firstName && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={formData.firstName}
                onChangeText={(text) => handleInputChange('firstName', text)}
                placeholder="Enter your first name"
                placeholderTextColor={Colors.gray[400]}
                autoCapitalize="words"
                editable={!isLoading}
              />
            </View>
            {errors.firstName && (
              <Text style={styles.errorText}>{errors.firstName}</Text>
            )}
          </View>

          {/* Last Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Last Name</Text>
            <View style={[styles.inputWrapper, errors.lastName && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={formData.lastName}
                onChangeText={(text) => handleInputChange('lastName', text)}
                placeholder="Enter your last name"
                placeholderTextColor={Colors.gray[400]}
                autoCapitalize="words"
                editable={!isLoading}
              />
            </View>
            {errors.lastName && (
              <Text style={styles.errorText}>{errors.lastName}</Text>
            )}
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address</Text>
            <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={formData.email}
                onChangeText={(text) => handleInputChange('email', text)}
                placeholder="Enter your email"
                placeholderTextColor={Colors.gray[400]}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                editable={!isLoading}
              />
            </View>
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>

          {/* Phone Number (Read-only) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={[styles.inputWrapper, styles.inputDisabled]}>
              <Text style={styles.inputDisabledText}>{phoneNumber}</Text>
              <Text style={styles.verifiedBadge}>Verified</Text>
            </View>
          </View>
        </View>

        {/* Register Button */}
        <TouchableOpacity
          onPress={handleRegister}
          disabled={isLoading}
          activeOpacity={0.8}
          style={styles.buttonWrapper}
        >
          <LinearGradient
            colors={
              isLoading
                ? [Colors.gray[300], Colors.gray[400]]
                : [Colors.primary[600], Colors.primary[400]]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.button}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Terms */}
        <Text style={styles.termsText}>
          By creating an account, you agree to our{' '}
          <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
          <Text style={styles.termsLink}>Privacy Policy</Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: Spacing.xxl,
  },
  roleContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  roleLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    marginBottom: Spacing.sm,
    fontWeight: Typography.fontWeights.semibold as any,
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.gray[100],
    borderRadius: 999,
    padding: 4,
  },
  roleOption: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    borderRadius: 999,
  },
  roleOptionActive: {
    backgroundColor: Colors.primary[600],
  },
  roleOptionText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  roleOptionTextActive: {
    color: Colors.white,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  iconContainer: {
    marginBottom: Spacing.md,
  },
  iconBackground: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  icon: {
    fontSize: 40,
  },
  title: {
    fontSize: Typography.fontSizes['2xl'],
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 20,
  },
  form: {
    marginBottom: Spacing.lg,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
    marginBottom: Spacing.xs,
  },
  inputWrapper: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputError: {
    borderColor: Colors.error[500],
  },
  input: {
    height: 56,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
  },
  errorText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.error[500],
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
  },
  inputDisabled: {
    backgroundColor: Colors.gray[50],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    height: 56,
  },
  inputDisabledText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
  },
  verifiedBadge: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.success[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  buttonWrapper: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  button: {
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    letterSpacing: 0.5,
  },
  termsText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: Colors.primary[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
});
