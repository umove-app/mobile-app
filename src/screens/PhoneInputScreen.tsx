/**
 * UMove Mobile App - Phone Input Screen
 * Beautiful phone number input with Nigerian format validation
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
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../constants/theme';
import { useAuthStore } from '../store/auth.store';
import { useAppStore } from '../store/app.store';
import { authService } from '../services/auth.service';

export default function PhoneInputScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { setPhoneNumber: setStorePhoneNumber, setError } = useAuthStore();
  const { mode, setModeLocal } = useAppStore();
  const isDriver = mode === 'DRIVER';

  // Format phone number as user types (e.g., 080 1234 5678)
  const formatPhoneNumber = (text: string) => {
    // Remove all non-numeric characters
    const cleaned = text.replace(/\D/g, '');

    // Limit to 11 digits
    const limited = cleaned.slice(0, 11);

    // Format: XXX XXXX XXXX
    if (limited.length <= 3) {
      return limited;
    } else if (limited.length <= 7) {
      return `${limited.slice(0, 3)} ${limited.slice(3)}`;
    } else {
      return `${limited.slice(0, 3)} ${limited.slice(3, 7)} ${limited.slice(7)}`;
    }
  };

  const handlePhoneChange = (text: string) => {
    const formatted = formatPhoneNumber(text);
    setPhoneNumber(formatted);
  };

  const validatePhoneNumber = (phone: string): boolean => {
    // Remove spaces and check if it's a valid Nigerian number
    const cleaned = phone.replace(/\s/g, '');

    // Must be 11 digits and start with 0
    if (cleaned.length !== 11) {
      return false;
    }

    if (!cleaned.startsWith('0')) {
      return false;
    }

    // Valid Nigerian mobile network prefixes (3-digit, after the leading 0).
    const validPrefixes = [
      '070', '071',
      '080', '081',
      '090', '091',
    ];
    const prefix = cleaned.slice(0, 3);

    return validPrefixes.includes(prefix);
  };

  const handleContinue = async () => {
    // Validate phone number
    if (!phoneNumber) {
      showAlert('Error', 'Please enter your phone number');
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      showAlert(
        'Invalid Phone Number',
        'Please enter a valid Nigerian phone number (e.g., 080 1234 5678)'
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Remove spaces and format to +234 format
      const cleaned = phoneNumber.replace(/\s/g, '');
      const formattedPhone = `+234${cleaned.slice(1)}`; // Convert 0801234567 to +2348012345678

      console.log('[PhoneInput] Sending OTP to:', formattedPhone);

      // Send OTP via backend (customer or driver)
      const response = isDriver
        ? await authService.sendDriverOTP(formattedPhone)
        : await authService.sendOTP(formattedPhone);

      console.log('[PhoneInput] OTP Response:', response);

      if (response.success) {
        // Store phone number in auth store
        setStorePhoneNumber(formattedPhone);

        // Navigate to OTP verification screen
        router.push({
          pathname: '/otp-verification',
          params: {
            phoneNumber: formattedPhone,
            pinId: response.pinId,
            // Pass the chosen role explicitly so OTP verification uses the
            // correct (driver/customer) endpoint regardless of global mode state.
            role: isDriver ? 'DRIVER' : 'CUSTOMER',
          },
        });
      } else {
        showAlert('Error', response.message || 'Failed to send OTP. Please try again.');
      }
    } catch (error: any) {
      console.error('[PhoneInput] Send OTP error:', error);
      console.error('[PhoneInput] Error details:', {
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status,
      });
      showAlert(
        'Error',
        error?.message || 'Failed to send OTP. Please check your connection.'
      );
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

      <View style={styles.content}>
        {/* Role Selector */}
        <View style={styles.roleContainer}>
          <Text style={styles.roleLabel}>Registering as</Text>
          <View style={styles.roleToggle}>
            <TouchableOpacity
              style={[styles.roleOption, mode === 'CUSTOMER' && styles.roleOptionActive]}
              onPress={() => setModeLocal('CUSTOMER')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  mode === 'CUSTOMER' && styles.roleOptionTextActive,
                ]}
              >
                Customer
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleOption, mode === 'DRIVER' && styles.roleOptionActive]}
              onPress={() => setModeLocal('DRIVER')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  mode === 'DRIVER' && styles.roleOptionTextActive,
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
              <Text style={styles.icon}>📱</Text>
            </LinearGradient>
          </View>

          <Text style={styles.title}>Enter Your Phone Number</Text>
          <Text style={styles.subtitle}>
            We&apos;ll send you a verification code to confirm your number
          </Text>
        </View>

        {/* Phone Input */}
        <View style={styles.inputContainer}>
          {/* Country Code */}
          <View style={styles.countryCodeContainer}>
            <Text style={styles.flag}>🇳🇬</Text>
            <Text style={styles.countryCode}>+234</Text>
          </View>

          {/* Phone Number Input */}
          <View style={styles.phoneInputWrapper}>
            <TextInput
              style={styles.phoneInput}
              value={phoneNumber}
              onChangeText={handlePhoneChange}
              placeholder="080 1234 5678"
              placeholderTextColor={Colors.gray[400]}
              keyboardType="phone-pad"
              maxLength={13} // Formatted: XXX XXXX XXXX
              autoFocus
              editable={!isLoading}
            />
          </View>
        </View>

        {/* Helper Text */}
        <Text style={styles.helperText}>
          Enter your phone number without the country code
        </Text>

        {/* Continue Button */}
        <TouchableOpacity
          onPress={handleContinue}
          disabled={isLoading || !phoneNumber}
          activeOpacity={0.8}
          style={styles.buttonWrapper}
        >
          <LinearGradient
            colors={
              isLoading || !phoneNumber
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
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Terms */}
        <Text style={styles.termsText}>
          By continuing, you agree to our{' '}
          <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
          <Text style={styles.termsLink}>Privacy Policy</Text>
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
    justifyContent: 'center',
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
    marginBottom: Spacing.xl,
  },
  iconContainer: {
    marginBottom: Spacing.lg,
  },
  iconBackground: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  icon: {
    fontSize: 36,
  },
  title: {
    fontSize: 28,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  countryCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    marginRight: Spacing.sm,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  flag: {
    fontSize: 24,
    marginRight: Spacing.xs,
  },
  countryCode: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  phoneInputWrapper: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary[500],
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  phoneInput: {
    height: 56,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.medium as any,
    color: Colors.gray[900],
  },
  helperText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[500],
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  buttonWrapper: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  button: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    letterSpacing: 0.5,
  },
  termsText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 20,
  },
  termsLink: {
    color: Colors.primary[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
});
