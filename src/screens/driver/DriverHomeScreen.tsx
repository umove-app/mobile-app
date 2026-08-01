/**
 * UMove Mobile App - Driver Home Screen
 * Real-time order requests and active order management
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
  Platform,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { MapView, Marker, PROVIDER_GOOGLE } from '../../components/maps';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import DrawerMenu from '../../components/navigation/DrawerMenu';
import EmergencyButton from '../../components/emergency/EmergencyButton';
import { useAuthStore } from '../../store/auth.store';
import { driverService } from '../../services/driver.service';
import { driverOrderService } from '../../services/driver-order.service';
import { locationTrackingService } from '../../services/location-tracking.service';
import { verificationService, VerificationStatus } from '../../services/verification.service';
import { websocketService } from '../../services/websocket.service';
import { DriverAvailabilityStatus, Order, OrderStatus, OrderType } from '../../types/api.types';
import { formatShortName } from '../../utils/name';

export default function DriverHomeScreen() {
  const { user } = useAuthStore();
  const [availabilityStatus, setAvailabilityStatus] = useState<DriverAvailabilityStatus>(
    DriverAvailabilityStatus.OFFLINE
  );
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [verification, setVerification] = useState<VerificationStatus | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const canGoOnline = verification?.canGoOnline ?? false;
  const isRejected = verification?.kycStatus === 'REJECTED';
  // Driver has submitted everything and is waiting on admin approval.
  const awaitingReview =
    !!verification?.documentsCompleted &&
    !!verification?.vehicleCompleted &&
    !isRejected &&
    (verification?.kycStatus === 'PENDING' ||
      verification?.kycStatus === 'UNDER_REVIEW');

  const isOnline = availabilityStatus === DriverAvailabilityStatus.ONLINE;
  const isOnTrip = availabilityStatus === DriverAvailabilityStatus.ON_TRIP;
  const availabilityActive = isOnline || isOnTrip;
  // Allow tapping while offline-but-unverified so we can show guidance;
  // only hard-disable while a request is in flight or mid-trip.
  const availabilityDisabled = availabilityLoading || isOnTrip;
  const availabilityLabel = availabilityLoading
    ? 'Updating...'
    : isOnTrip
      ? 'On Trip'
      : isOnline
        ? 'Online'
        : 'Offline';

  useEffect(() => {
    fetchVerification();
    initializeDriver().then(fetchData);
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const fetchVerification = async () => {
    try {
      const status = await verificationService.getVerificationStatus();
      setVerification(status);
    } catch (error) {
      console.error('Error fetching verification status:', error);
    }
  };

  useEffect(() => {
    if (isOnline) {
      fetchData();
    }
  }, [isOnline]);

  // Realtime dispatch: connect while online/on-trip and react to order offers
  // pushed by the dispatch engine. Polling (every 30s) remains as a fallback.
  useEffect(() => {
    if (availabilityStatus === DriverAvailabilityStatus.OFFLINE) {
      websocketService.disconnect();
      return;
    }

    let mounted = true;

    const handleOffer = (offer: any) => {
      // A new order was offered to this driver — pull it into the list now
      // instead of waiting for the next poll.
      if (mounted) {
        fetchData();
        showAlert(
          'New Order Request',
          `Pickup: ${offer?.pickupAddress || 'nearby'}\nFare: ${offer?.currency || 'NGN'} ${
            offer?.total != null ? Number(offer.total).toLocaleString() : ''
          }`,
          [{ text: 'View' }]
        );
      }
    };

    const handleOfferExpired = () => {
      if (mounted) {
        fetchData();
      }
    };

    websocketService.connect().then(() => {
      websocketService.onOrderOffer(handleOffer);
      websocketService.onOrderOfferExpired(handleOfferExpired);
    });

    return () => {
      mounted = false;
      websocketService.offOrderOffer(handleOffer);
      websocketService.offOrderOfferExpired(handleOfferExpired);
    };
  }, [availabilityStatus]);

  useEffect(() => {
    if (activeOrder) {
      setAvailabilityStatus(DriverAvailabilityStatus.ON_TRIP);
    } else {
      setAvailabilityStatus((prev) =>
        prev === DriverAvailabilityStatus.ON_TRIP ? DriverAvailabilityStatus.ONLINE : prev
      );
    }
  }, [activeOrder]);

  useEffect(() => {
    // Start location tracking when order is accepted
    if (activeOrder && activeOrder.status !== OrderStatus.COMPLETED && activeOrder.status !== OrderStatus.CANCELLED) {
      locationTrackingService.startOrderTracking(activeOrder.id);
    } else {
      locationTrackingService.stopOrderTracking();
    }

    return () => {
      locationTrackingService.stopOrderTracking();
    };
  }, [activeOrder]);

  useEffect(() => {
    if (availabilityStatus === DriverAvailabilityStatus.OFFLINE) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const location = await locationTrackingService.getCurrentLocation();
        if (location) {
          setCurrentLocation({
            latitude: location.latitude,
            longitude: location.longitude,
          });
          await locationTrackingService.updateDriverLocation(location);
        }
      } catch (error) {
        console.error('Error updating driver location:', error);
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [availabilityStatus]);

  // While on an active trip, stream live location to the customer over the
  // realtime channel (every 15s) so they can watch the driver approach.
  useEffect(() => {
    if (!activeOrder || activeOrder.status === OrderStatus.COMPLETED || activeOrder.status === OrderStatus.CANCELLED) {
      return;
    }

    const orderId = activeOrder.id;
    const interval = setInterval(async () => {
      try {
        const location = await locationTrackingService.getCurrentLocation();
        if (location && websocketService.isConnected()) {
          websocketService.sendDriverLocation({
            orderId,
            latitude: location.latitude,
            longitude: location.longitude,
            heading: location.heading,
          });
        }
      } catch (error) {
        console.error('Error streaming driver location:', error);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [activeOrder]);

  const initializeDriver = async () => {
    try {
      const hasPermission = await locationTrackingService.requestLocationPermission();

      if (!hasPermission) {
        showAlert(
          'Location Permission Required',
          'Please enable location permission to receive orders.',
          [{ text: 'OK' }]
        );
        return;
      }

      const location = await locationTrackingService.getCurrentLocation();
      if (location) {
        setCurrentLocation({
          latitude: location.latitude,
          longitude: location.longitude,
        });

        // Update driver location on server
        await locationTrackingService.updateDriverLocation(location);
      }
    } catch (error) {
      console.error('Error initializing driver:', error);
    }
  };

  const isPendingAssignment = (order: Order | null) => {
    if (!order) {
      return false;
    }

    return [
      OrderStatus.PENDING,
      OrderStatus.CREATED,
      OrderStatus.ASSIGNED,
      OrderStatus.DRIVER_ASSIGNED,
    ].includes(order.status);
  };

  const fetchData = async () => {
    try {
      const [active, available] = await Promise.all([
        driverOrderService.getActiveOrder(),
        isOnline ? driverOrderService.getAvailableOrders() : Promise.resolve([]),
      ]);

      if (active && isPendingAssignment(active)) {
        const list = available || [];
        const alreadyListed = list.some((item) => item.id === active.id);
        setActiveOrder(null);
        setAvailableOrders(alreadyListed ? list : [active, ...list]);
        return;
      }

      setActiveOrder(active);
      setAvailableOrders(available || []);
    } catch (error) {
      console.error('Error fetching driver data:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchData(), fetchVerification()]);
    setRefreshing(false);
  }, [isOnline]);

  const goToVerification = () => {
    // Send the driver to whichever onboarding step is still outstanding.
    if (verification && !verification.documentsCompleted) {
      router.push('/driver/documents');
    } else {
      router.push('/driver/vehicle');
    }
  };

  const toggleOnlineStatus = async () => {
    if (availabilityLoading || isOnTrip) {
      return;
    }

    // Only block the transition to ONLINE; always allow going OFFLINE.
    if (!isOnline && !canGoOnline) {
      showAlert(
        'Complete verification first',
        verification?.kycStatus === 'REJECTED'
          ? `Your verification was rejected${verification?.rejectionReason ? `: ${verification.rejectionReason}` : '.'} Please update your details and resubmit.`
          : 'You need approved documents and a verified vehicle before you can go online and receive orders.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Complete now', onPress: goToVerification },
        ]
      );
      return;
    }

    if (!currentLocation) {
      showAlert('Location Required', 'Please enable location to go online.');
      return;
    }

    const nextStatus = isOnline ? DriverAvailabilityStatus.OFFLINE : DriverAvailabilityStatus.ONLINE;

    try {
      setAvailabilityLoading(true);
      await driverService.updateAvailability(nextStatus);
      setAvailabilityStatus(nextStatus);

      if (nextStatus === DriverAvailabilityStatus.ONLINE) {
        await fetchData();
      } else {
        setAvailableOrders([]);
      }
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to update availability');
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      const order = await driverOrderService.acceptOrder(orderId);
      setActiveOrder(order);
      setAvailableOrders([]);
      showAlert('Order Accepted', 'You have successfully accepted the order.', [
        { text: 'View Details', onPress: () => router.push(`/driver/order-details?id=${order.id}`) },
      ]);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to accept order');
    }
  };

  const handleDeclineOrder = async (orderId: string) => {
    showAlert(
      'Decline Order',
      'Are you sure you want to decline this order?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            try {
              await driverOrderService.declineOrder(orderId, 'Driver declined');
              await fetchData();
            } catch (error: any) {
              showAlert('Error', error.message || 'Failed to decline order');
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

  const getCustomerPhone = (order: Order | null) =>
    order?.customer?.phoneNumber || order?.customer?.phone || order?.pickupPhone || '';

  const handleCallCustomer = (phone?: string) => {
    if (!phone) {
      showAlert('Phone unavailable', 'Customer phone number is not available.');
      return;
    }

    Linking.openURL(`tel:${phone}`);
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

  const renderAvailableOrder = (order: Order) => (
    <View key={order.id} style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View style={styles.orderTypeContainer}>
          <Text style={styles.orderTypeIcon}>
            {getOrderTypeLabel(order.orderType).charAt(0)}
          </Text>
          <Text style={styles.orderTypeText}>
            {getOrderTypeLabel(order.orderType)}
          </Text>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Fare</Text>
          <Text style={styles.priceAmount}>
            {(order.currency || 'NGN')} {order.total.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.orderRoute}>
        <View style={styles.routePoint}>
          <View style={[styles.routeDot, { backgroundColor: Colors.success[500] }]} />
          <Text style={styles.routeLabel}>Pickup</Text>
        </View>
        <Text style={styles.routeAddress}>{order.pickupAddress}</Text>

        <View style={styles.routeLine} />

        <View style={styles.routePoint}>
          <View style={[styles.routeDot, { backgroundColor: Colors.danger[500] }]} />
          <Text style={styles.routeLabel}>Dropoff</Text>
        </View>
        <Text style={styles.routeAddress}>{order.destinationAddress}</Text>
      </View>

      <View style={styles.orderFooter}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderInfoText}>
            Distance {Number(order.estimatedDistance || 0).toFixed(1)} km | Duration {Math.round(Number(order.estimatedDuration || 0) / 60)} min
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.detailsLink}
        onPress={() => router.push(`/driver/order-request?id=${order.id}`)}
      >
        <Text style={styles.detailsLinkText}>View Details</Text>
      </TouchableOpacity>

      <View style={styles.orderActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.declineButton]}
          onPress={() => handleDeclineOrder(order.id)}
        >
          <Text style={styles.declineButtonText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={() => handleAcceptOrder(order.id)}
        >
          <LinearGradient
            colors={[Colors.success[600], Colors.success[400]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.acceptButtonGradient}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (activeOrder) {
    // Show active order management screen
    const customerPhone = getCustomerPhone(activeOrder);

    return (
      <View style={styles.container}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          region={{
            latitude: currentLocation?.latitude || activeOrder.pickupLatitude,
            longitude: currentLocation?.longitude || activeOrder.pickupLongitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {currentLocation && (
            <Marker
              coordinate={currentLocation}
              title="Your Location"
              description="You are here"
              pinColor={Colors.primary[600]}
            />
          )}
          <Marker
            coordinate={{
              latitude: activeOrder.pickupLatitude,
              longitude: activeOrder.pickupLongitude,
            }}
            title="Pickup Location"
            pinColor={Colors.success[500]}
          />
          <Marker
            coordinate={{
              latitude: activeOrder.destinationLatitude,
              longitude: activeOrder.destinationLongitude,
            }}
            title="Dropoff Location"
            pinColor={Colors.danger[500]}
          />
        </MapView>

        <TouchableOpacity
          style={styles.activeOrderCard}
          onPress={() => router.push(`/driver/order-details?id=${activeOrder.id}`)}
        >
          <View style={styles.activeOrderHeader}>
            <Text style={styles.activeOrderStatus}>
              {activeOrder.status.replace(/_/g, ' ')}
            </Text>
            <Text style={styles.activeOrderAmount}>{(activeOrder.currency || 'NGN')} {activeOrder.total.toLocaleString()}</Text>
          </View>

          <View style={styles.customerInfo}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerAvatarText}>
                {activeOrder.customer?.name?.charAt(0).toUpperCase() || 'C'}
              </Text>
            </View>
            <View style={styles.customerDetails}>
              <Text style={styles.customerName}>{activeOrder.customer?.name || 'Customer'}</Text>
              <Text style={styles.customerPhone}>
                {customerPhone || 'N/A'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.callButton}
              onPress={() => handleCallCustomer(customerPhone)}
            >
              <Text style={styles.callButtonText}>Call</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.navigateButton}
            onPress={() => {
              const targetLat = activeOrder.status === OrderStatus.EN_ROUTE_TO_PICKUP || activeOrder.status === OrderStatus.ARRIVED_AT_PICKUP
                ? activeOrder.pickupLatitude
                : activeOrder.destinationLatitude;
              const targetLng = activeOrder.status === OrderStatus.EN_ROUTE_TO_PICKUP || activeOrder.status === OrderStatus.ARRIVED_AT_PICKUP
                ? activeOrder.pickupLongitude
                : activeOrder.destinationLongitude;
              const label = activeOrder.status === OrderStatus.EN_ROUTE_TO_PICKUP || activeOrder.status === OrderStatus.ARRIVED_AT_PICKUP
                ? 'Pickup Location'
                : 'Dropoff Location';

              openMapsNavigation(targetLat, targetLng, label);
            }}
          >
            <LinearGradient
              colors={[Colors.primary[600], Colors.primary[400]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.navigateButtonGradient}
            >
              <Text style={styles.navigateButtonText}>Navigate</Text>
            </LinearGradient>
          </TouchableOpacity>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setDrawerVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.menuIconLine} />
          <View style={styles.menuIconLine} />
          <View style={styles.menuIconLine} />
        </TouchableOpacity>

        <DrawerMenu
          visible={drawerVisible}
          onClose={() => setDrawerVisible(false)}
        />

        {/* Emergency SOS Button */}
        <EmergencyButton orderId={activeOrder.id} />
      </View>
    );
  }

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
          <View style={styles.greetingColumn}>
            <Text style={styles.greeting} numberOfLines={1} ellipsizeMode="tail">
              Hello, {formatShortName(user, 'Driver')}!
            </Text>
            <Text style={styles.subtitle}>Ready to earn?</Text>
          </View>
          <TouchableOpacity
            style={[styles.onlineToggle, availabilityActive && styles.onlineToggleActive]}
            onPress={toggleOnlineStatus}
            disabled={availabilityDisabled}
          >
            <Text style={[styles.onlineToggleText, availabilityActive && styles.onlineToggleTextActive]}>
              {availabilityLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setDrawerVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
      </TouchableOpacity>

      <DrawerMenu
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {!canGoOnline ? (
          <View style={styles.offlineContainer}>
            <Text style={styles.offlineIcon}>
              {isRejected ? 'REJECTED' : awaitingReview ? 'REVIEW' : 'SETUP'}
            </Text>
            <Text style={styles.offlineTitle}>
              {isRejected
                ? 'Verification Rejected'
                : awaitingReview
                ? 'Awaiting Review'
                : 'Complete Your Verification'}
            </Text>
            <Text style={styles.offlineText}>
              {isRejected
                ? verification?.rejectionReason ||
                  'Your verification was rejected. Please update your details and resubmit.'
                : awaitingReview
                ? 'Your documents and vehicle have been submitted and are awaiting admin approval. You can go online once approved.'
                : 'Add your documents and a vehicle to get verified and start receiving orders.'}
            </Text>
            {!awaitingReview && (
              <TouchableOpacity style={styles.setupButton} onPress={goToVerification}>
                <LinearGradient
                  colors={[Colors.primary[600], Colors.primary[400]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.setupButtonGradient}
                >
                  <Text style={styles.setupButtonText}>
                    {!verification?.documentsCompleted ? 'Add Documents' : 'Add Vehicle'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        ) : !isOnline ? (
          <View style={styles.offlineContainer}>
            <Text style={styles.offlineIcon}>OFF</Text>
            <Text style={styles.offlineTitle}>You&apos;re Offline</Text>
            <Text style={styles.offlineText}>
              Go online to start receiving order requests
            </Text>
          </View>
        ) : availableOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>NONE</Text>
            <Text style={styles.emptyTitle}>No Orders Available</Text>
            <Text style={styles.emptyText}>
              Waiting for new order requests nearby...
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>
              Available Orders ({availableOrders.length})
            </Text>
            {availableOrders.map(renderAvailableOrder)}
          </>
        )}
      </ScrollView>

      {/* Emergency SOS Button */}
      <EmergencyButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    paddingTop: 50,
    paddingBottom: Spacing.lg,
    paddingRight: Spacing.lg,
    paddingLeft: Spacing.lg + 56,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingColumn: {
    flex: 1,
    marginRight: Spacing.md,
  },
  menuButton: {
    position: 'absolute',
    top: 50,
    left: Spacing.lg,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  menuIconLine: {
    width: 22,
    height: 3,
    backgroundColor: Colors.primary[600],
    borderRadius: 2,
    marginVertical: 2,
  },
  greeting: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.white,
    opacity: 0.9,
  },
  onlineToggle: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    flexShrink: 0,
  },
  onlineToggleActive: {
    backgroundColor: Colors.white,
  },
  onlineToggleText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
  onlineToggleTextActive: {
    color: Colors.primary[700],
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  offlineContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  offlineIcon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  offlineTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
  },
  offlineText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  setupButton: {
    marginTop: Spacing.xl,
    borderRadius: 24,
    overflow: 'hidden',
  },
  setupButtonGradient: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  setupButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  orderCard: {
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
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  orderTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderTypeIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  orderTypeText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
  },
  priceAmount: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  orderRoute: {
    marginBottom: Spacing.md,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.sm,
  },
  routeLabel: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  routeAddress: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    marginLeft: 20,
    marginBottom: Spacing.sm,
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: Colors.gray[300],
    marginLeft: 5,
    marginBottom: 4,
  },
  orderFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
    paddingTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  detailsLink: {
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
  },
  detailsLinkText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.primary[600],
  },
  orderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderInfoText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  orderActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButton: {
    backgroundColor: Colors.gray[200],
  },
  declineButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  acceptButton: {
    overflow: 'hidden',
  },
  acceptButtonGradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  map: {
    flex: 1,
  },
  activeOrderCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 16,
  },
  activeOrderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  activeOrderStatus: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
    textTransform: 'capitalize',
  },
  activeOrderAmount: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.gray[50],
    borderRadius: 12,
  },
  customerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  customerAvatarText: {
    fontSize: 20,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 2,
  },
  customerPhone: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.success[500],
    justifyContent: 'center',
    alignItems: 'center',
  },
  callButtonText: {
    fontSize: 12,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
  navigateButton: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  navigateButtonGradient: {
    paddingVertical: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navigateButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
});

