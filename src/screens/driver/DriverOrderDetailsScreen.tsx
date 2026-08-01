/**
 * UMove Mobile App - Driver Order Details Screen
 * Complete order management with status updates and payment approval
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { driverOrderService } from '../../services/driver-order.service';
import { Order, OrderStatus, OrderType } from '../../types/api.types';
import RatingModal from '../../components/ui/RatingModal';

export default function DriverOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showRating, setShowRating] = useState(false);

  useEffect(() => {
    if (id) {
      fetchOrderDetails();
    }
  }, [id]);

  const fetchOrderDetails = async () => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const response = await driverOrderService.getOrderById(id);
      setOrder(response);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load order details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (status: OrderStatus, confirmMessage: string) => {
    showAlert(
      'Confirm Action',
      confirmMessage,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setIsUpdating(true);
            try {
              const updated = await driverOrderService.updateOrderStatus(id!, status);
              setOrder(updated);

              if (status === OrderStatus.COMPLETED) {
                // Prompt the driver to rate their experience after completion.
                setShowRating(true);
              }
            } catch (error: any) {
              showAlert('Error', error.message || 'Failed to update order status');
            } finally {
              setIsUpdating(false);
            }
          },
        },
      ]
    );
  };

  const openMapsNavigation = (latitude: number, longitude: number, label: string) => {
    const scheme = Platform.select({ ios: 'maps:0,0?q=', android: 'geo:0,0?q=' });
    const latLng = `${latitude},${longitude}`;
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`,
    });

    Linking.openURL(url!);
  };

  const getNextAction = () => {
    if (!order) return null;

    switch (order.status) {
      case OrderStatus.ACCEPTED:
        return {
          label: 'Start to Pickup',
          status: OrderStatus.EN_ROUTE_TO_PICKUP,
          message: 'Are you heading to the pickup location?',
        };
      case OrderStatus.EN_ROUTE_TO_PICKUP:
        return {
          label: 'Arrived at Pickup',
          status: OrderStatus.ARRIVED_AT_PICKUP,
          message: 'Have you arrived at the pickup location?',
        };
      case OrderStatus.ARRIVED_AT_PICKUP:
        return {
          label: 'Pickup Complete',
          status: OrderStatus.PICKED_UP,
          message: 'Have you picked up the passenger/goods?',
        };
      case OrderStatus.PICKED_UP:
        return {
          label: 'Start to Dropoff',
          status: OrderStatus.EN_ROUTE_TO_DROPOFF,
          message: 'Are you heading to the dropoff location?',
        };
      case OrderStatus.STARTED:
        return {
          label: 'Start to Dropoff',
          status: OrderStatus.EN_ROUTE_TO_DROPOFF,
          message: 'Are you heading to the dropoff location?',
        };
      case OrderStatus.EN_ROUTE_TO_DROPOFF:
        return order.orderType === OrderType.GOODS
          ? {
              label: 'Arrived at Destination',
              status: OrderStatus.DELIVERED,
              message: 'Have the goods arrived at the destination? The sender will be notified.',
            }
          : {
              label: 'Delivered',
              status: OrderStatus.DELIVERED,
              message: 'Have you delivered to the destination?',
            };
      case OrderStatus.DELIVERED:
        return {
          label: 'Complete Order & Approve Payment',
          status: OrderStatus.COMPLETED,
          message: 'Confirm payment approval and complete this order?',
        };
      default:
        return null;
    }
  };

  const getOrderTypeLabel = (orderType: OrderType) => {
    switch (orderType) {
      case OrderType.PASSENGER:
        return 'Passenger';
      case OrderType.GOODS:
        return 'Goods';
      case OrderType.MOVE_TRANSPORT:
        return 'Move';
      case OrderType.PARCEL_DELIVERY:
        return 'Parcel';
      default:
        return 'Order';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[Colors.primary[600], Colors.primary[400]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backIcon}>{'<'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[Colors.primary[600], Colors.primary[400]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backIcon}>{'<'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Order not available.</Text>
        </View>
      </View>
    );
  }

  const nextAction = getNextAction();
  const targetLocation = order.status === OrderStatus.ACCEPTED || order.status === OrderStatus.EN_ROUTE_TO_PICKUP || order.status === OrderStatus.ARRIVED_AT_PICKUP
    ? { lat: order.pickupLatitude, lng: order.pickupLongitude, label: 'Pickup Location' }
    : { lat: order.destinationLatitude, lng: order.destinationLongitude, label: 'Dropoff Location' };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Colors.primary[600], Colors.primary[400]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={styles.headerRight} />
      </LinearGradient>

      <ScrollView style={styles.content}>
        {/* Order Status */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Current Status</Text>
          <Text style={styles.statusValue}>{order.status.replace(/_/g, ' ')}</Text>
        </View>

        {/* Customer Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer Information</Text>
          <View style={styles.customerRow}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerAvatarText}>
                {order.customer?.name?.charAt(0).toUpperCase() || 'C'}
              </Text>
            </View>
            <View style={styles.customerInfo}>
              <Text style={styles.customerName}>{order.customer?.name || 'Customer'}</Text>
              <Text style={styles.customerPhone}>
                {order.customer?.phoneNumber || order.customer?.phone || order.pickupPhone}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.phoneButton}
              onPress={() =>
                Linking.openURL(
                  `tel:${order.customer?.phoneNumber || order.customer?.phone || order.pickupPhone}`
                )
              }
            >
              <Text style={styles.phoneButtonText}>Call</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Trip Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip Details</Text>

          <View style={styles.locationSection}>
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: Colors.success[500] }]} />
              <View style={styles.locationInfo}>
                <Text style={styles.locationLabel}>Pickup Location</Text>
                <Text style={styles.locationAddress}>{order.pickupAddress}</Text>
                {order.pickupNotes && (
                  <Text style={styles.locationNotes}>Note: {order.pickupNotes}</Text>
                )}
              </View>
            </View>

            <View style={styles.locationLine} />

            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: Colors.danger[500] }]} />
              <View style={styles.locationInfo}>
                <Text style={styles.locationLabel}>Dropoff Location</Text>
                <Text style={styles.locationAddress}>{order.destinationAddress}</Text>
                {order.destinationNotes && (
                  <Text style={styles.locationNotes}>Note: {order.destinationNotes}</Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.tripMeta}>
            <View style={styles.tripMetaItem}>
              <Text style={styles.tripMetaLabel}>Distance</Text>
              <Text style={styles.tripMetaValue}>{Number(order.estimatedDistance || 0).toFixed(1)} km</Text>
            </View>
            <View style={styles.tripMetaItem}>
              <Text style={styles.tripMetaLabel}>Duration</Text>
              <Text style={styles.tripMetaValue}>{Math.round(Number(order.estimatedDuration || 0) / 60)} min</Text>
            </View>
            <View style={styles.tripMetaItem}>
              <Text style={styles.tripMetaLabel}>Type</Text>
              <Text style={styles.tripMetaValue}>
                {getOrderTypeLabel(order.orderType)}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Summary</Text>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Subtotal</Text>
            <Text style={styles.paymentValue}>{(order.currency || 'NGN')} {order.subtotal.toLocaleString()}</Text>
          </View>
          {order.vat > 0 && (
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>VAT ({(order.vatRate * 100).toFixed(1)}%)</Text>
              <Text style={styles.paymentValue}>{(order.currency || 'NGN')} {order.vat.toLocaleString()}</Text>
            </View>
          )}
          {order.discount > 0 && (
            <View style={styles.paymentRow}>
              <Text style={[styles.paymentLabel, styles.discountText]}>Discount</Text>
              <Text style={[styles.paymentValue, styles.discountText]}>-{(order.currency || 'NGN')} {order.discount.toLocaleString()}</Text>
            </View>
          )}
          <View style={[styles.paymentRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{(order.currency || 'NGN')} {order.total.toLocaleString()}</Text>
          </View>
        </View>

        {order.status === OrderStatus.COMPLETED && (
          <View style={[styles.card, styles.completedCard]}>
            <Text style={styles.completedIcon}>OK</Text>
            <Text style={styles.completedTitle}>Order Completed!</Text>
            <Text style={styles.completedText}>
              Payment approved and order successfully completed.
            </Text>
          </View>
        )}

        {(order.status === OrderStatus.CANCELLED || order.status === OrderStatus.FAILED) && (
          <View style={[styles.card, styles.cancelledCard]}>
            <Text style={styles.cancelledTitle}>Order {order.status.toLowerCase()}</Text>
            <Text style={styles.cancelledText}>
              This order is no longer active.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      {order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.CANCELLED && (
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.navigateButton}
            onPress={() => openMapsNavigation(targetLocation.lat, targetLocation.lng, targetLocation.label)}
          >
            <Text style={styles.navigateButtonText}>Navigate</Text>
          </TouchableOpacity>

          {nextAction && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => handleStatusUpdate(nextAction.status, nextAction.message)}
              disabled={isUpdating}
            >
              <LinearGradient
                colors={[Colors.primary[600], Colors.primary[400]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryButtonGradient}
              >
                <Text style={styles.primaryButtonText}>
                  {isUpdating ? 'Updating...' : nextAction.label}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      )}

      <RatingModal
        visible={showRating}
        onClose={() => {
          setShowRating(false);
          router.back();
        }}
        subtitle="How was this trip?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: Colors.white,
  },
  headerTitle: {
    flex: 1,
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: Typography.fontSizes.lg,
    color: Colors.gray[600],
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  statusCard: {
    backgroundColor: Colors.primary[50],
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.primary[200],
  },
  statusLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[700],
    marginBottom: 4,
  },
  statusValue: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
    textTransform: 'capitalize',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  customerAvatarText: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
  },
  phoneButton: {
    backgroundColor: Colors.success[500],
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  phoneButtonText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
  locationSection: {
    marginBottom: Spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginTop: 4,
    marginRight: Spacing.md,
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
    marginBottom: 4,
  },
  locationAddress: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  locationNotes: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    fontStyle: 'italic',
  },
  locationLine: {
    width: 2,
    height: 24,
    backgroundColor: Colors.gray[300],
    marginLeft: 7,
    marginVertical: 8,
  },
  tripMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
  },
  tripMetaItem: {
    alignItems: 'center',
  },
  tripMetaLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  tripMetaValue: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  paymentLabel: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
  },
  paymentValue: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  discountText: {
    color: Colors.success[600],
  },
  totalRow: {
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    borderTopWidth: 2,
    borderTopColor: Colors.gray[200],
  },
  totalLabel: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
  },
  totalValue: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  completedCard: {
    backgroundColor: Colors.success[50],
    borderWidth: 2,
    borderColor: Colors.success[200],
    alignItems: 'center',
  },
  completedIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  completedTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.success[700],
    marginBottom: Spacing.sm,
  },
  completedText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.success[600],
    textAlign: 'center',
  },
  cancelledCard: {
    backgroundColor: Colors.danger[50],
    borderWidth: 2,
    borderColor: Colors.danger[200],
    alignItems: 'center',
  },
  cancelledTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.danger[700],
    marginBottom: Spacing.sm,
    textTransform: 'capitalize',
  },
  cancelledText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.danger[600],
    textAlign: 'center',
  },
  actionContainer: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
    gap: Spacing.md,
  },
  navigateButton: {
    backgroundColor: Colors.gray[200],
    paddingVertical: Spacing.md,
    borderRadius: 24,
    alignItems: 'center',
  },
  navigateButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  primaryButton: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  primaryButtonGradient: {
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
});
