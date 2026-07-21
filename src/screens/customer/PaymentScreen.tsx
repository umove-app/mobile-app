/**
 * UMove Mobile App - Payment Screen
 * Production-grade Paystack payment integration with WebView
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
// (Modal removed: Paystack v5 renders its own checkout popup via usePaystack())
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  PaystackProvider,
  usePaystack,
  PaystackProps,
} from 'react-native-paystack-webview';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { useAuthStore } from '../../store/auth.store';
import { paymentService } from '../../services/payment.service';
import { PAYSTACK_PUBLIC_KEY } from '../../config/payment.config';
import { PaymentStatus } from '../../types/api.types';

/**
 * Outer screen: provides the Paystack context so the inner content can call
 * the checkout popup via the usePaystack() hook (react-native-paystack-webview v5).
 */
export default function PaymentScreen() {
  return (
    <PaystackProvider publicKey={PAYSTACK_PUBLIC_KEY} currency="NGN">
      <PaymentScreenContent />
    </PaystackProvider>
  );
}

function PaymentScreenContent() {
  const { activeOrder } = useOrderStore();
  const { user } = useAuthStore();
  const { popup } = usePaystack();
  const params = useLocalSearchParams();
  // Where to go after a successful payment. Pre-dispatch (prepaid booking) flows
  // pass next=/customer/waiting-for-driver; the post-trip flow defaults to the
  // payment-success screen.
  const nextRoute = (params.next as string) || '/customer/payment-success';

  const [isInitializing, setIsInitializing] = useState(false);

  const verifyAndComplete = async (reference: string) => {
    try {
      const verification = await paymentService.verifyPayment(reference);

      // The backend returns status as 'success' (lowercase) on the verify
      // response, while the Payment entity uses the SUCCESS enum. Accept either.
      const verifiedOk =
        String(verification?.status).toUpperCase() === PaymentStatus.SUCCESS;

      if (verifiedOk) {
        router.replace({
          pathname: nextRoute as any,
          params: {
            reference,
            amount: Number(activeOrder?.total || 0),
          },
        });
      } else {
        showAlert(
          'Payment Verification Failed',
          'Please contact support if money was deducted.'
        );
      }
    } catch (error: any) {
      console.error('Payment verification error:', error);
      showAlert(
        'Verification Error',
        'Failed to verify payment. Please contact support if money was deducted.'
      );
    }
  };

  const handlePaymentCancel = () => {
    showAlert(
      'Payment Cancelled',
      'You cancelled the payment. Would you like to try again?',
      [
        { text: 'Go Back', onPress: () => router.back() },
        { text: 'Try Again', onPress: handleInitializePayment },
      ]
    );
  };

  const handleInitializePayment = async () => {
    if (!activeOrder || !user) {
      showAlert('Error', 'Order or user information missing');
      return;
    }

    // A missing/placeholder public key makes the Paystack popup open and close
    // immediately (blank flash). Fail clearly instead.
    if (!PAYSTACK_PUBLIC_KEY || !PAYSTACK_PUBLIC_KEY.startsWith('pk_')) {
      showAlert(
        'Payment unavailable',
        'Payment is not configured correctly. Please contact support.',
      );
      return;
    }

    setIsInitializing(true);
    try {
      // Initialize payment on backend to obtain a transaction reference.
      // Amount, email and currency are derived server-side from the order.
      const response = await paymentService.initiatePayment({
        orderId: activeOrder.id,
      });

      // The order total is a decimal that the API serializes as a string;
      // Paystack requires a numeric amount, so coerce it.
      const amountValue = Number(activeOrder.total);
      if (!Number.isFinite(amountValue) || amountValue <= 0) {
        showAlert('Payment Error', 'This order has an invalid amount. Please try again.');
        setIsInitializing(false);
        return;
      }

      // Launch the Paystack checkout popup with the backend reference so the
      // server-side verification matches the transaction.
      popup.checkout({
        email: user.email,
        amount: amountValue,
        reference: response.reference,
        metadata: {
          orderId: activeOrder.id,
          customerId: user.id,
        },
        onSuccess: (data: PaystackProps.PaystackTransactionResponse) => {
          void verifyAndComplete(data.reference || response.reference);
        },
        onCancel: () => {
          handlePaymentCancel();
        },
        onError: (err: any) => {
          console.error('Paystack error:', err);
          showAlert('Payment Error', err?.message || 'Payment failed. Please try again.');
        },
      });
    } catch (error: any) {
      console.error('Initialize payment error:', error);
      showAlert(
        'Payment Initialization Failed',
        error.response?.data?.message || 'Failed to initialize payment. Please try again.'
      );
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={isInitializing}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
      </LinearGradient>

      {/* Content */}
      <View style={styles.content}>
        {/* Amount Card */}
        <View style={styles.amountCard}>
          <LinearGradient
            colors={[Colors.primary[500], Colors.secondary[500]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.amountGradient}
          >
            <Text style={styles.amountLabel}>Amount to Pay</Text>
            <Text
              style={styles.amountValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              ₦{Number(activeOrder?.total || 0).toLocaleString()}
            </Text>
            <Text style={styles.amountSubtext}>
              Order #{activeOrder?.id?.slice(0, 8).toUpperCase() || 'N/A'}
            </Text>
          </LinearGradient>
        </View>

        {/* Payment Method Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Text style={styles.infoIcon}>💳</Text>
            <Text style={styles.infoTitle}>Secure Payment</Text>
          </View>
          <Text style={styles.infoText}>
            Your payment is processed securely through Paystack. We never store your card details.
          </Text>
        </View>

        {/* Accepted Cards */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Text style={styles.infoIcon}>✓</Text>
            <Text style={styles.infoTitle}>Accepted Payment Methods</Text>
          </View>
          <View style={styles.paymentMethods}>
            <View style={styles.methodBadge}>
              <Text style={styles.methodText}>💳 Visa</Text>
            </View>
            <View style={styles.methodBadge}>
              <Text style={styles.methodText}>💳 Mastercard</Text>
            </View>
            <View style={styles.methodBadge}>
              <Text style={styles.methodText}>🏦 Bank Transfer</Text>
            </View>
            <View style={styles.methodBadge}>
              <Text style={styles.methodText}>📱 USSD</Text>
            </View>
          </View>
        </View>

        {/* Test Card Info (Development Only) */}
        {__DEV__ && (
          <View style={[styles.infoCard, { backgroundColor: Colors.warning[50] }]}>
            <View style={styles.infoHeader}>
              <Text style={styles.infoIcon}>🧪</Text>
              <Text style={styles.infoTitle}>Test Card (Development)</Text>
            </View>
            <Text style={styles.testCardText}>
              Card: 4084 0840 8408 4081{'\n'}
              CVV: 408{'\n'}
              Expiry: 12/30{'\n'}
              PIN: 0000
            </Text>
          </View>
        )}

        {/* Security Info */}
        <View style={styles.securityBadge}>
          <Text style={styles.securityIcon}>🔒</Text>
          <Text style={styles.securityText}>256-bit SSL Encryption</Text>
        </View>
      </View>

      {/* Pay Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={handleInitializePayment}
          disabled={isInitializing}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              isInitializing
                ? [Colors.gray[300], Colors.gray[400]]
                : [Colors.primary[600], Colors.primary[400]]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.payButton}
          >
            {isInitializing ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <Text style={styles.payButtonText}>Pay Now</Text>
                <Text style={styles.payButtonAmount}>
                  ₦{Number(activeOrder?.total || 0).toLocaleString()}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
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
    lineHeight: 28,
    color: Colors.white,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    marginTop: -2,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  amountCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  amountGradient: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: Typography.fontSizes.sm,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: Spacing.xs,
  },
  amountValue: {
    fontSize: 30,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  amountSubtext: {
    fontSize: Typography.fontSizes.sm,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  infoCard: {
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  infoTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  infoText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    lineHeight: 20,
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  methodBadge: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  methodText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
  },
  testCardText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.warning[900],
    fontFamily: 'monospace',
    marginTop: Spacing.sm,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.success[50],
    padding: Spacing.md,
    borderRadius: 12,
    marginTop: Spacing.md,
  },
  securityIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  securityText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.success[800],
  },
  footer: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  payButton: {
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  payButtonText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  payButtonAmount: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    paddingTop: 50,
    backgroundColor: Colors.primary[600],
  },
  modalTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 20,
    color: Colors.white,
    fontWeight: Typography.fontWeights.bold as any,
  },
});
