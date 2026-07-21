/**
 * UMove Mobile App - Trip Summary Screen
 * Display completed trip details and proceed to payment
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import RatingModal from '../../components/ui/RatingModal';

export default function TripSummaryScreen() {
  const { activeOrder, pickupLocation, deliveryLocation, distance, duration } = useOrderStore();
  const [driverRating, setDriverRating] = useState(0);
  const [showRating, setShowRating] = useState(false);

  // Prompt for a rating shortly after the completed-trip summary appears.
  useEffect(() => {
    const t = setTimeout(() => setShowRating(true), 800);
    return () => clearTimeout(t);
  }, []);

  const handleProceedToPayment = () => {
    router.push('/customer/payment');
  };

  const renderStar = (index: number) => {
    const isFilled = index < driverRating;
    return (
      <TouchableOpacity
        key={index}
        onPress={() => setDriverRating(index + 1)}
        style={styles.starButton}
      >
        <Text style={[styles.star, isFilled && styles.starFilled]}>
          {isFilled ? '⭐' : '☆'}
        </Text>
      </TouchableOpacity>
    );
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
        <View style={styles.headerContent}>
          <Text style={styles.headerIcon}>✓</Text>
          <Text style={styles.headerTitle}>Trip Completed!</Text>
          <Text style={styles.headerSubtitle}>Thank you for riding with us</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Driver Rating Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rate Your Driver</Text>
          <View style={styles.driverInfo}>
            <View style={styles.driverAvatar}>
              <Text style={styles.driverAvatarText}>
                {activeOrder?.driver?.name?.charAt(0) || 'D'}
              </Text>
            </View>
            <View style={styles.driverDetails}>
              <Text style={styles.driverName}>
                {activeOrder?.driver?.name || 'Your Driver'}
              </Text>
              <Text style={styles.driverVehicle}>
                {activeOrder?.vehicleType || 'Vehicle'}
              </Text>
            </View>
          </View>

          <View style={styles.ratingContainer}>
            {[0, 1, 2, 3, 4].map(renderStar)}
          </View>
          <Text style={styles.ratingText}>Tap to rate</Text>
        </View>

        {/* Trip Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip Details</Text>

          <View style={styles.locationContainer}>
            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.primary[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Pickup</Text>
                <Text style={styles.locationText}>
                  {pickupLocation?.address || 'Pickup location'}
                </Text>
              </View>
            </View>

            <View style={styles.locationLine} />

            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.success[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Destination</Text>
                <Text style={styles.locationText}>
                  {deliveryLocation?.address || 'Destination'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tripStats}>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>📏</Text>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>
                {distance?.toFixed(1) || '0'} km
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>
                {duration || '0'} min
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>💰</Text>
              <Text style={styles.statLabel}>Amount</Text>
              <Text style={styles.statValue}>
                ₦{activeOrder?.total?.toLocaleString() || '0'}
              </Text>
            </View>
          </View>
        </View>

        {/* Price Breakdown Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Price Breakdown</Text>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Base Fare</Text>
            <Text style={styles.priceValue}>
              ₦{((activeOrder?.total || 0) * 0.7).toLocaleString()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Distance ({distance?.toFixed(1)} km)</Text>
            <Text style={styles.priceValue}>
              ₦{((activeOrder?.total || 0) * 0.2).toLocaleString()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Service Fee</Text>
            <Text style={styles.priceValue}>
              ₦{((activeOrder?.total || 0) * 0.05).toLocaleString()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Tax</Text>
            <Text style={styles.priceValue}>
              ₦{((activeOrder?.total || 0) * 0.05).toLocaleString()}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              ₦{(activeOrder?.total || 0).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Payment Info */}
        <View style={styles.paymentInfo}>
          <Text style={styles.paymentInfoIcon}>💳</Text>
          <Text style={styles.paymentInfoText}>
            Secure payment powered by Paystack
          </Text>
        </View>
      </ScrollView>

      {/* Pay Now Button */}
      <View style={styles.footer}>
        <TouchableOpacity onPress={handleProceedToPayment} activeOpacity={0.8}>
          <LinearGradient
            colors={[Colors.primary[600], Colors.primary[400]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.payButton}
          >
            <Text style={styles.payButtonText}>Proceed to Payment</Text>
            <Text style={styles.payButtonAmount}>
              ₦{(activeOrder?.total || 0).toLocaleString()}
            </Text>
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
  header: {
    paddingTop: 50,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    fontSize: Typography.fontSizes.md,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  card: {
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
  cardTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  driverAvatarText: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  driverVehicle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  starButton: {
    padding: Spacing.xs,
  },
  star: {
    fontSize: 36,
    color: Colors.gray[300],
  },
  starFilled: {
    color: Colors.warning[500],
  },
  ratingText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  locationContainer: {
    marginBottom: Spacing.md,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: Spacing.sm,
  },
  locationLine: {
    width: 2,
    height: 24,
    backgroundColor: Colors.gray[300],
    marginLeft: 5,
    marginVertical: Spacing.xs,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  locationText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[900],
  },
  tripStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
  },
  statItem: {
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  statValue: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  priceLabel: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[700],
  },
  priceValue: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray[200],
    marginVertical: Spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  totalLabel: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
  },
  totalValue: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray[50],
    padding: Spacing.md,
    borderRadius: 12,
    marginBottom: Spacing.lg,
  },
  paymentInfoIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  paymentInfoText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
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
});
