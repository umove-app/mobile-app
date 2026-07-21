/**
 * UMove Mobile App - Waiting for Driver Screen
 * Shows searching animation while waiting for driver to accept order
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ScrollView,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { websocketService } from '../../services/websocket.service';
import { orderService } from '../../services/order.service';
import { OrderStatus } from '../../types/api.types';

export default function WaitingForDriverScreen() {
  const { activeOrder, setActiveOrder, clearOrderCreation } = useOrderStore();
  const [searchingAnimation] = useState(new Animated.Value(0));
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!activeOrder) {
      router.replace('/(tabs)/home');
      return;
    }

    const orderId = activeOrder.id;

    // Start searching animation
    startSearchingAnimation();

    // Connect realtime, subscribe to this order, and listen for dispatch outcome.
    websocketService.connect().then(() => {
      websocketService.subscribeToOrder(orderId);
    });
    websocketService.on('order:accepted', handleOrderAccepted);
    websocketService.on('order:rejected', handleOrderRejected);
    websocketService.on('order:cancelled', handleOrderCancelled);
    websocketService.onNoDrivers(handleNoDrivers);

    // Polling fallback: if realtime is unavailable, poll the order status so the
    // screen still advances when a driver accepts.
    const poll = setInterval(async () => {
      try {
        const order = await orderService.getOrder(orderId);
        if (order.status === OrderStatus.ACCEPTED || order.driverId) {
          handleOrderAccepted({ orderId, order, driver: order.driver });
        } else if (
          order.status === OrderStatus.CANCELLED ||
          order.status === OrderStatus.FAILED
        ) {
          handleOrderCancelled({ orderId });
        }
      } catch (err) {
        // Non-fatal; realtime remains primary.
      }
    }, 5000);

    return () => {
      clearInterval(poll);
      websocketService.unsubscribeFromOrder(orderId);
      websocketService.off('order:accepted', handleOrderAccepted);
      websocketService.off('order:rejected', handleOrderRejected);
      websocketService.off('order:cancelled', handleOrderCancelled);
      websocketService.offNoDrivers(handleNoDrivers);
    };
  }, []);

  const handleNoDrivers = (data: any) => {
    showAlert(
      'No Drivers Available',
      data?.message || 'No drivers are available right now. Please try again shortly.',
      [
        { text: 'Keep Waiting' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: () => router.replace('/(tabs)/home'),
        },
      ]
    );
  };

  const startSearchingAnimation = () => {
    // Rotating animation
    Animated.loop(
      Animated.timing(searchingAnimation, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    // Pulsing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleOrderAccepted = (data: any) => {
    console.log('Order accepted by driver:', data);

    // Prefer the full order object from the server; fall back to a merge.
    const updated = data?.order
      ? data.order
      : {
          ...activeOrder!,
          status: OrderStatus.ACCEPTED,
          driver: data?.driver,
          driverId: data?.driver?.id ?? data?.driverId,
        };

    setActiveOrder(updated);

    // Navigate to driver en route screen
    router.replace('/customer/driver-en-route');
  };

  const handleOrderRejected = (data: any) => {
    console.log('Order rejected:', data);
    // Continue searching for another driver
    showAlert(
      'Driver Unavailable',
      'Looking for another driver nearby...',
      [{ text: 'OK' }]
    );
  };

  const handleOrderCancelled = (data: any) => {
    console.log('Order cancelled:', data);
    showAlert(
      'Order Cancelled',
      'The order has been cancelled.',
      [
        {
          text: 'OK',
          onPress: () => {
            clearOrderCreation();
            router.replace('/(tabs)/home');
          },
        },
      ]
    );
  };

  const handleCancelOrder = () => {
    showAlert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await orderService.cancelOrder(
                activeOrder!.id,
                'Cancelled by customer while waiting for a driver',
              );
              clearOrderCreation();
              router.replace('/(tabs)/home');
            } catch (error) {
              console.error('Cancel order error:', error);
              showAlert('Error', 'Failed to cancel order');
            }
          },
        },
      ]
    );
  };

  const rotate = searchingAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!activeOrder) return null;

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Finding Your Driver</Text>
      </LinearGradient>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Searching Animation */}
        <View style={styles.animationContainer}>
          <Animated.View
            style={[
              styles.searchCircle,
              {
                transform: [{ rotate }, { scale: pulseAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={[Colors.primary[500], Colors.secondary[500]]}
              style={styles.circleGradient}
            >
              <Text style={styles.searchIcon}>🔍</Text>
            </LinearGradient>
          </Animated.View>

          <View style={styles.ripple1} />
          <View style={styles.ripple2} />
          <View style={styles.ripple3} />
        </View>

        {/* Status Text */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusTitle}>Searching for nearby drivers...</Text>
          <Text style={styles.statusSubtitle}>
            This usually takes less than a minute
          </Text>
        </View>

        {/* Order Details Card */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Order Details</Text>

          <View style={styles.locationContainer}>
            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.primary[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Pickup</Text>
                <Text style={styles.locationText} numberOfLines={1}>
                  {activeOrder.pickupAddress}
                </Text>
              </View>
            </View>

            <View style={styles.locationLine} />

            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.success[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Destination</Text>
                <Text style={styles.locationText} numberOfLines={1}>
                  {activeOrder.destinationAddress}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Estimated Price</Text>
            <Text style={styles.priceValue}>
              ₦{activeOrder.total?.toLocaleString() || '0'}
            </Text>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            We&apos;re notifying nearby drivers about your trip. You&apos;ll be matched with a
            driver shortly.
          </Text>
        </View>
      </ScrollView>

      {/* Cancel Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancelOrder}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelButtonText}>Cancel Order</Text>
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
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  animationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 220,
    marginBottom: Spacing.xl,
    position: 'relative',
  },
  searchCircle: {
    zIndex: 10,
  },
  circleGradient: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  searchIcon: {
    fontSize: 70,
  },
  ripple1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: Colors.primary[300],
    opacity: 0.3,
  },
  ripple2: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    borderColor: Colors.primary[200],
    opacity: 0.2,
  },
  ripple3: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    borderWidth: 2,
    borderColor: Colors.primary[100],
    opacity: 0.1,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  statusTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  statusSubtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  detailsCard: {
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
  locationContainer: {
    marginBottom: Spacing.md,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
    marginRight: Spacing.sm,
  },
  locationLine: {
    width: 2,
    height: 20,
    backgroundColor: Colors.gray[300],
    marginLeft: 4,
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
  divider: {
    height: 1,
    backgroundColor: Colors.gray[200],
    marginVertical: Spacing.md,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  priceValue: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary[50],
    padding: Spacing.md,
    borderRadius: 12,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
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
  cancelButton: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.danger[500],
  },
  cancelButtonText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.danger[500],
  },
});
