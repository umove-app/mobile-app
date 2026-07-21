/**
 * UMove Mobile App - OTP Verification Screen
 * Beautiful OTP input with auto-focus and validation
 */

import React, { useState, useRef, useEffect } from 'react';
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
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing } from '../constants/theme';
import { useAuthStore } from '../store/auth.store';
import { useAppStore } from '../store/app.store';
import { authService } from '../services/auth.service';

const OTP_LENGTH = 6;
const RESEND_TIMER = 60; // 60 seconds

export default function OTPVerificationScreen() {
  const params = useLocalSearchParams();
  const phoneNumber = params.phoneNumber as string;
  const initialPinId = params.pinId as string;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [currentPinId, setCurrentPinId] = useState(initialPinId);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timer, setTimer] = useState(RESEND_TIMER);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const { setPhoneVerified, setError, login } = useAuthStore();
  const { mode } = useAppStore();
  // Prefer the role passed explicitly from the phone-input screen; fall back to
  // the global mode. This prevents using the wrong verify endpoint if mode drifts.
  const roleParam = params.role as string | undefined;
  const isDriver = roleParam ? roleParam === 'DRIVER' : mode === 'DRIVER';

  useEffect(() => {
    // Start countdown timer
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isResending]);

  const handleOtpChange = (text: string, index: number) => {
    // Only accept numeric input
    if (text && !/^\d+$/.test(text)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    // Auto-focus next input
    if (text && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all digits are entered
    if (newOtp.every((digit) => digit !== '') && !isLoading) {
      handleVerify(newOtp.join(''));
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Handle backspace
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (code?: string) => {
    const otpCode = code || otp.join('');

    if (otpCode.length !== OTP_LENGTH) {
      showAlert('Error', 'Please enter the complete verification code');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Verify OTP and login via backend
      // Backend verifies with Termii and returns auth tokens
      // This handles both new users (auto-registration) and existing users (login)
      const authResponse = isDriver
        ? await authService.verifyDriverOTPAndLogin(phoneNumber, currentPinId, otpCode)
        : await authService.verifyOTPAndLogin(phoneNumber, currentPinId, otpCode);

      if (authResponse.user) {
        setPhoneVerified(true);
        login(authResponse.user as any);
        if (authResponse.isNewUser) {
          router.replace('/registration');
        } else {
          // Login successful - navigate to home
          router.replace('/(tabs)/home');
        }
      }
    } catch (error: any) {
      console.error('OTP verification error:', error);
      showAlert(
        'Verification Failed',
        error.message || 'Failed to verify code. Please try again.'
      );
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (timer > 0 || isResending) return;

    setIsResending(true);
    setError(null);

    try {
      const response = isDriver
        ? await authService.sendDriverOTP(phoneNumber)
        : await authService.sendOTP(phoneNumber);

      if (response.success && response.pinId) {
        // Update the pinId for the new OTP
        setCurrentPinId(response.pinId);
        showAlert('Success', 'A new verification code has been sent to your phone');
        setTimer(RESEND_TIMER);
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        showAlert('Error', response.message || 'Failed to resend code. Please try again.');
      }
    } catch (error: any) {
      console.error('Resend OTP error:', error);
      showAlert('Error', 'Failed to resend code. Please check your connection.');
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeNumber = () => {
    router.back();
  };

  // Format phone number for display
  const formatPhoneDisplay = (phone: string) => {
    if (phone.startsWith('+234')) {
      const number = phone.slice(4);
      return `+234 ${number.slice(0, 3)} ${number.slice(3, 7)} ${number.slice(7)}`;
    }
    return phone;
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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={[Colors.primary[600], Colors.primary[400]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconBackground}
            >
              <Text style={styles.icon}>🔐</Text>
            </LinearGradient>
          </View>

          <Text style={styles.title}>Enter Verification Code</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit code to{'\n'}
            <Text style={styles.phoneText}>{formatPhoneDisplay(phoneNumber)}</Text>
          </Text>

          <TouchableOpacity onPress={handleChangeNumber} style={styles.changeNumberButton}>
            <Text style={styles.changeNumberText}>Change Number</Text>
          </TouchableOpacity>
        </View>

        {/* OTP Input */}
        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              style={[
                styles.otpInput,
                digit ? styles.otpInputFilled : null,
                isLoading && styles.otpInputDisabled,
              ]}
              value={digit}
              onChangeText={(text) => handleOtpChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              editable={!isLoading}
            />
          ))}
        </View>

        {/* Resend Code */}
        <View style={styles.resendContainer}>
          {timer > 0 ? (
            <Text style={styles.timerText}>
              Resend code in <Text style={styles.timerBold}>{timer}s</Text>
            </Text>
          ) : (
            <TouchableOpacity onPress={handleResendOTP} disabled={isResending}>
              <Text style={styles.resendText}>
                {isResending ? 'Sending...' : "Didn't receive code? Tap to resend"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Verify Button */}
        <TouchableOpacity
          onPress={() => handleVerify()}
          disabled={isLoading || otp.some((digit) => digit === '')}
          activeOpacity={0.8}
          style={styles.buttonWrapper}
        >
          <LinearGradient
            colors={
              isLoading || otp.some((digit) => digit === '')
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
              <Text style={styles.buttonText}>Verify</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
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
    paddingTop: Spacing.xxl * 2,
    paddingBottom: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  iconContainer: {
    marginBottom: Spacing.xl,
  },
  iconBackground: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  icon: {
    fontSize: 50,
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
  },
  phoneText: {
    color: Colors.primary[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  changeNumberButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  changeNumberText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  otpInput: {
    width: 50,
    height: 60,
    borderWidth: 2,
    borderColor: Colors.gray[300],
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    backgroundColor: Colors.white,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  otpInputFilled: {
    borderColor: Colors.primary[500],
    backgroundColor: Colors.primary[50],
  },
  otpInputDisabled: {
    opacity: 0.6,
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  timerText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  timerBold: {
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  resendText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[600],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  buttonWrapper: {
    marginTop: 'auto',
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
});
