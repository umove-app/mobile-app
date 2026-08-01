/**
 * UMove Mobile App - Order Confirmation Screen
 * Review and confirm order before sending to driver
 */

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Animated,
  Easing,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { orderService } from '../../services/order.service';
import { websocketService } from '../../services/websocket.service';
import { OrderType, OrderPaymentMode } from '../../types/api.types';
import SchedulePickerModal from '../../components/ui/SchedulePickerModal';

export default function OrderConfirmationScreen() {
  const {
    pickupLocation,
    deliveryLocation,
    orderType,
    selectedVehicleId,
    estimatedPrice,
    distance,
    duration,
    setActiveOrder,
    setPickupLocation,
    setDeliveryLocation,
  } = useOrderStore();

  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  // Editable addresses (kept in sync with the store).
  const updatePickupAddress = (address: string) => {
    if (pickupLocation) setPickupLocation({ ...pickupLocation, address });
  };
  const updateDestinationAddress = (address: string) => {
    if (deliveryLocation) setDeliveryLocation({ ...deliveryLocation, address });
  };

  // Goods orders may choose pay-on-delivery; passenger orders must prepay.
  const isGoods = orderType === OrderType.GOODS;
  const [payOnDelivery, setPayOnDelivery] = useState(false);

  // Scheduling: book now (default) or for a future date/time.
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<Date>(
    new Date(Date.now() + 60 * 60 * 1000), // default: 1 hour from now
  );
  const [showPicker, setShowPicker] = useState(false);

  // Floating "scroll for more" arrow: visible until the user nears the bottom.
  const [showScrollHint, setShowScrollHint] = useState(true);
  const arrowAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowAnim, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(arrowAnim, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [arrowAnim]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const distanceToBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    setShowScrollHint(distanceToBottom > 40);
  };

  // Payment mode:
  //  - Passenger rides are paid AFTER the ride (PAY_ON_DELIVERY): no upfront
  //    payment; the customer pays once the driver completes the ride.
  //  - Package delivery: prepaid by default, or pay-on-delivery if chosen.
  const paymentMode = !isGoods
    ? OrderPaymentMode.PAY_ON_DELIVERY
    : payOnDelivery
    ? OrderPaymentMode.PAY_ON_DELIVERY
    : OrderPaymentMode.PREPAID;

  const handleConfirmOrder = async () => {
    if (!pickupLocation || !deliveryLocation || !selectedVehicleId) {
      showAlert('Error', 'Missing order information');
      return;
    }

    setIsCreatingOrder(true);
    try {
      // Create order via API. Pricing is computed server-side from the
      // pickup/destination and vehicle type, so we do not send a price.
      const order = await orderService.createOrder({
        orderType: orderType!,
        vehicleType: selectedVehicleId,
        paymentMode,
        ...(isScheduled ? { scheduledAt: scheduledAt.toISOString() } : {}),
        pickupLatitude: pickupLocation.latitude,
        pickupLongitude: pickupLocation.longitude,
        // The backend requires a non-empty address. Fall back to coordinates
        // if reverse-geocoding did not produce one.
        pickupAddress:
          pickupLocation.address ||
          `${pickupLocation.latitude.toFixed(5)}, ${pickupLocation.longitude.toFixed(5)}`,
        destinationLatitude: deliveryLocation.latitude,
        destinationLongitude: deliveryLocation.longitude,
        destinationAddress:
          deliveryLocation.address ||
          `${deliveryLocation.latitude.toFixed(5)}, ${deliveryLocation.longitude.toFixed(5)}`,
      });

      // Set active order
      setActiveOrder(order);

      // Ensure WebSocket is connected
      if (!websocketService.isConnected()) {
        await websocketService.connect();
      }

      // Decide where to go next:
      //  - PREPAID: must pay first. After payment, scheduled orders are queued
      //    (dispatched when due) while immediate orders go to the waiting screen.
      //  - PAY_ON_DELIVERY immediate: straight to waiting.
      //  - PAY_ON_DELIVERY scheduled: confirm; it dispatches when due.
      if (paymentMode === OrderPaymentMode.PREPAID) {
        router.replace({
          pathname: '/customer/payment',
          params: {
            next: isScheduled ? '/(tabs)/home' : '/customer/waiting-for-driver',
            scheduled: isScheduled ? '1' : '0',
          },
        });
      } else if (isScheduled) {
        showAlert(
          'Trip Scheduled',
          `Your ${isGoods ? 'delivery' : 'trip'} is scheduled for ${scheduledAt.toLocaleString()}. We'll find a driver at that time.`,
          [{ text: 'OK', onPress: () => router.replace('/(tabs)/home') }]
        );
      } else {
        router.replace('/customer/waiting-for-driver');
      }
    } catch (error: any) {
      console.error('Create order error:', error);
      showAlert(
        'Order Failed',
        error.response?.data?.message || 'Failed to create order. Please try again.'
      );
    } finally {
      setIsCreatingOrder(false);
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
          disabled={isCreatingOrder}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Order</Text>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Trip Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip Details</Text>

          <View style={styles.locationContainer}>
            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.primary[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Pickup</Text>
                <TextInput
                  style={styles.locationInput}
                  value={pickupLocation?.address || ''}
                  onChangeText={updatePickupAddress}
                  placeholder="Enter pickup address"
                  placeholderTextColor={Colors.gray[400]}
                  multiline
                />
              </View>
            </View>

            <View style={styles.locationLine} />

            <View style={styles.locationItem}>
              <View style={[styles.locationDot, { backgroundColor: Colors.success[600] }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Destination</Text>
                <TextInput
                  style={styles.locationInput}
                  value={deliveryLocation?.address || ''}
                  onChangeText={updateDestinationAddress}
                  placeholder="Enter destination address"
                  placeholderTextColor={Colors.gray[400]}
                  multiline
                />
              </View>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Trip Type</Text>
              <Text style={styles.detailValue}>
                {orderType === 'PASSENGER' ? '👤 Passenger' : '📦 Goods'}
              </Text>
            </View>
            {distance && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Distance</Text>
                <Text style={styles.detailValue}>{distance.toFixed(1)} km</Text>
              </View>
            )}
            {duration && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Est. Duration</Text>
                <Text style={styles.detailValue}>{duration} min</Text>
              </View>
            )}
          </View>
        </View>

        {/* When Card (immediately after Trip Details) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>When</Text>
          <View style={styles.payOptions}>
            <TouchableOpacity
              style={[styles.payOption, !isScheduled && styles.payOptionActive]}
              onPress={() => setIsScheduled(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.paymentIcon}>⚡</Text>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentText}>Now</Text>
                <Text style={styles.paymentSubtext}>Find a driver right away</Text>
              </View>
              {!isScheduled && <Text style={styles.payCheck}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.payOption, isScheduled && styles.payOptionActive]}
              onPress={() => {
                setIsScheduled(true);
                setShowPicker(true);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.paymentIcon}>🗓️</Text>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentText}>Schedule for later</Text>
                <Text style={styles.paymentSubtext}>
                  {isScheduled
                    ? scheduledAt.toLocaleString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Pick a future date & time'}
                </Text>
              </View>
              {isScheduled && <Text style={styles.payCheck}>✓</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* Price Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Price Summary</Text>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Base Fare</Text>
            <Text style={styles.priceValue}>
              ₦{((estimatedPrice || 0) * 0.8).toLocaleString()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Distance Charge</Text>
            <Text style={styles.priceValue}>
              ₦{((estimatedPrice || 0) * 0.15).toLocaleString()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Service Fee</Text>
            <Text style={styles.priceValue}>
              ₦{((estimatedPrice || 0) * 0.05).toLocaleString()}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              ₦{(estimatedPrice || 0).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Payment Method Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Method</Text>

          {isGoods ? (
            <View style={styles.payOptions}>
              <TouchableOpacity
                style={[styles.payOption, !payOnDelivery && styles.payOptionActive]}
                onPress={() => setPayOnDelivery(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.paymentIcon}>💳</Text>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentText}>Pay now</Text>
                  <Text style={styles.paymentSubtext}>Card, bank or USSD via Paystack</Text>
                </View>
                {!payOnDelivery && <Text style={styles.payCheck}>✓</Text>}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.payOption, payOnDelivery && styles.payOptionActive]}
                onPress={() => setPayOnDelivery(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.paymentIcon}>💵</Text>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentText}>Pay on delivery</Text>
                  <Text style={styles.paymentSubtext}>Pay the driver when goods arrive</Text>
                </View>
                {payOnDelivery && <Text style={styles.payCheck}>✓</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.paymentMethod}>
              <Text style={styles.paymentIcon}>🏁</Text>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentText}>Pay after your ride</Text>
                <Text style={styles.paymentSubtext}>
                  You&apos;ll pay via Paystack once the driver completes the trip
                </Text>
              </View>
            </View>
          )}
        </View>


        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={styles.infoText}>
            Once confirmed, we&apos;ll notify nearby drivers. You&apos;ll be matched with a
            driver shortly.
          </Text>
        </View>
      </ScrollView>

      {/* Floating "scroll for more" arrow */}
      {showScrollHint && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.scrollHint,
            {
              opacity: arrowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
              transform: [
                {
                  translateY: arrowAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 6],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.scrollHintText}>⌄</Text>
        </Animated.View>
      )}

      {/* Schedule picker (pure-JS, works without native modules) */}
      <SchedulePickerModal
        visible={showPicker}
        value={scheduledAt}
        minimumDate={new Date()}
        onClose={() => setShowPicker(false)}
        onConfirm={(date) => {
          setScheduledAt(date);
          setIsScheduled(true);
        }}
      />

      {/* Confirm Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={handleConfirmOrder}
          disabled={isCreatingOrder}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              isCreatingOrder
                ? [Colors.gray[300], Colors.gray[400]]
                : [Colors.primary[600], Colors.primary[400]]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmButton}
          >
            {isCreatingOrder ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <Text style={styles.confirmButtonText}>Confirm Order</Text>
                <Text style={styles.confirmButtonPrice}>
                  ₦{(estimatedPrice || 0).toLocaleString()}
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
    color: Colors.white,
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
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
  },
  locationInput: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: 8,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.gray[50],
  },
  scrollHint: {
    position: 'absolute',
    bottom: 140,
    alignSelf: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  scrollHintText: {
    color: Colors.white,
    fontSize: 22,
    lineHeight: 24,
    marginTop: -4,
    fontWeight: '700',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  detailItem: {
    flex: 1,
    minWidth: '30%',
  },
  detailLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  detailValue: {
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
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    padding: Spacing.md,
    borderRadius: 12,
  },
  payOptions: {
    gap: Spacing.sm,
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  payOptionActive: {
    borderColor: Colors.primary[500],
    backgroundColor: Colors.primary[50],
  },
  payCheck: {
    fontSize: 18,
    color: Colors.primary[600],
    fontWeight: '700',
    marginLeft: Spacing.sm,
  },
  paymentIcon: {
    fontSize: 32,
    marginRight: Spacing.md,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  paymentSubtext: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary[50],
    padding: Spacing.md,
    borderRadius: 12,
    marginBottom: Spacing.lg,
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
  confirmButton: {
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
  confirmButtonText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  confirmButtonPrice: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
});
