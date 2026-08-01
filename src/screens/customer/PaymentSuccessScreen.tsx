/**
 * UMove Mobile App - Payment Success Screen
 * Display payment confirmation and trip receipt
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import RatingModal from '../../components/ui/RatingModal';

export default function PaymentSuccessScreen() {
  const params = useLocalSearchParams();
  const reference = params.reference as string;
  const amount = parseFloat(params.amount as string);

  const { activeOrder, clearOrderCreation } = useOrderStore();
  const scaleAnim = React.useRef(new Animated.Value(0)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const [showRating, setShowRating] = useState(false);

  useEffect(() => {
    // Success animation
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Prompt the customer to rate their experience after payment succeeds.
    const t = setTimeout(() => setShowRating(true), 1200);
    return () => clearTimeout(t);
  }, []);

  const handleDone = () => {
    // Clear order state
    clearOrderCreation();

    // Navigate to home
    router.replace('/(tabs)/home');
  };

  const handleDownloadReceipt = () => {
    // TODO: Implement receipt download
    console.log('Download receipt');
  };

  return (
    <View style={styles.container}>
      {/* Success Animation */}
      <View style={styles.successContainer}>
        <Animated.View
          style={[
            styles.successCircle,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={[Colors.success[500], Colors.success[400]]}
            style={styles.successGradient}
          >
            <Text style={styles.successIcon}>✓</Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.successTextContainer, { opacity: fadeAnim }]}>
          <Text style={styles.successTitle}>Payment Successful!</Text>
          <Text style={styles.successSubtitle}>
            Thank you for your payment
          </Text>
        </Animated.View>
      </View>

      {/* Receipt */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.receiptCard}>
          <Text style={styles.receiptTitle}>Payment Receipt</Text>

          <View style={styles.receiptRow}>
            <Text style={styles.receiptLabel}>Transaction ID</Text>
            <Text style={styles.receiptValue}>{reference?.slice(0, 16) || 'N/A'}</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.receiptLabel}>Order ID</Text>
            <Text style={styles.receiptValue}>
              {activeOrder?.id?.slice(0, 8).toUpperCase() || 'N/A'}
            </Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.receiptLabel}>Payment Method</Text>
            <Text style={styles.receiptValue}>Card Payment</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.receiptLabel}>Date & Time</Text>
            <Text style={styles.receiptValue}>
              {new Date().toLocaleString('en-NG', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Amount Paid</Text>
            <Text style={styles.amountValue}>₦{amount?.toLocaleString() || '0'}</Text>
          </View>
        </View>

        {/* Trip Summary */}
        <View style={styles.tripCard}>
          <Text style={styles.tripTitle}>Trip Summary</Text>

          <View style={styles.locationContainer}>
            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.primary[600] }]} />
              <Text style={styles.locationText}>
                {activeOrder?.pickupAddress || 'Pickup location'}
              </Text>
            </View>

            <View style={styles.locationLine} />

            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.success[600] }]} />
              <Text style={styles.locationText}>
                {activeOrder?.destinationAddress || 'Destination'}
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleDownloadReceipt}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>📥</Text>
            <Text style={styles.actionText}>Download Receipt</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/customer/order-history')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>📋</Text>
            <Text style={styles.actionText}>View Order History</Text>
          </TouchableOpacity>
        </View>

        {/* Thank You Message */}
        <View style={styles.thankYouCard}>
          <Text style={styles.thankYouIcon}>🎉</Text>
          <Text style={styles.thankYouText}>
            We appreciate your business! Your payment has been processed successfully.
          </Text>
        </View>
      </ScrollView>

      {/* Done Button */}
      <View style={styles.footer}>
        <TouchableOpacity onPress={handleDone} activeOpacity={0.8}>
          <LinearGradient
            colors={[Colors.primary[600], Colors.primary[400]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.doneButton}
          >
            <Text style={styles.doneButtonText}>Done</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <RatingModal
        visible={showRating}
        onClose={() => setShowRating(false)}
        subtitle="How was your trip with UMove?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  successContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: Spacing.xxl,
  },
  successCircle: {
    marginBottom: Spacing.xl,
  },
  successGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.success[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  successIcon: {
    fontSize: 60,
    color: Colors.white,
    fontWeight: Typography.fontWeights.bold as any,
  },
  successTextContainer: {
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 32,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  successSubtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  receiptCard: {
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
  receiptTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  receiptLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  receiptValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray[200],
    marginVertical: Spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
  },
  amountValue: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.success[600],
  },
  tripCard: {
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tripTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  locationContainer: {
    marginLeft: Spacing.sm,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.sm,
  },
  locationLine: {
    width: 2,
    height: 20,
    backgroundColor: Colors.gray[300],
    marginLeft: 4,
    marginVertical: 4,
  },
  locationText: {
    flex: 1,
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary[50],
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary[200],
  },
  actionIcon: {
    fontSize: 20,
    marginRight: Spacing.xs,
  },
  actionText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.primary[700],
  },
  thankYouCard: {
    backgroundColor: Colors.primary[50],
    borderRadius: 16,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  thankYouIcon: {
    fontSize: 48,
    marginBottom: Spacing.sm,
  },
  thankYouText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    textAlign: 'center',
    lineHeight: 20,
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
  doneButton: {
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
  doneButtonText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
});
