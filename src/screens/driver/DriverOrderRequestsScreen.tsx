/**
 * UMove Mobile App - Driver Order Requests Screen
 * List nearby available orders for drivers to accept or decline
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { driverOrderService } from '../../services/driver-order.service';
import { locationTrackingService } from '../../services/location-tracking.service';
import { Order, OrderType } from '../../types/api.types';

export default function DriverOrderRequestsScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    initialize();
  }, []);

  const initialize = async () => {
    await refreshLocation();
    await loadOrders();
  };

  const refreshLocation = async () => {
    try {
      const hasPermission = await locationTrackingService.requestLocationPermission();
      if (!hasPermission) {
        return;
      }

      const location = await locationTrackingService.getCurrentLocation();
      if (location) {
        await locationTrackingService.updateDriverLocation(location);
      }
    } catch (error) {
      console.error('Error updating driver location:', error);
    }
  };

  const loadOrders = async () => {
    try {
      setIsLoading(true);
      const data = await driverOrderService.getAvailableOrders();
      setOrders(data || []);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load order requests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshLocation();
    await loadOrders();
    setIsRefreshing(false);
  };

  const handleAccept = async (orderId: string) => {
    try {
      const order = await driverOrderService.acceptOrder(orderId);
      router.replace(`/driver/order-details?id=${order.id}`);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to accept order');
    }
  };

  const handleDecline = async (orderId: string) => {
    showAlert('Decline Order', 'Are you sure you want to decline this request?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            await driverOrderService.declineOrder(orderId, 'Driver declined');
            await loadOrders();
          } catch (error: any) {
            showAlert('Error', error.message || 'Failed to decline order');
          }
        },
      },
    ]);
  };

  const getOrderTypeLabel = (orderType: OrderType) => {
    if (orderType === OrderType.PASSENGER) return 'Passenger';
    if (orderType === OrderType.GOODS) return 'Goods';
    if (orderType === OrderType.MOVE_TRANSPORT) return 'Move';
    if (orderType === OrderType.PARCEL_DELIVERY) return 'Delivery';
    return 'Order';
  };

  const renderOrder = ({ item }: { item: Order }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderType}>{getOrderTypeLabel(item.orderType)}</Text>
        <Text style={styles.orderPrice}>
          {(item.currency || 'NGN')} {item.total.toLocaleString()}
        </Text>
      </View>

      <View style={styles.routeSection}>
        <Text style={styles.routeLabel}>Pickup</Text>
        <Text style={styles.routeText}>{item.pickupAddress}</Text>
        <Text style={styles.routeLabel}>Dropoff</Text>
        <Text style={styles.routeText}>{item.destinationAddress}</Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          {Number(item.estimatedDistance || 0).toFixed(1)} km
        </Text>
        <Text style={styles.metaText}>
          {Math.round(Number(item.estimatedDuration || 0) / 60)} min
        </Text>
        <Text style={styles.metaText}>
          {item.customer?.name || 'Customer'}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => router.push(`/driver/order-request?id=${item.id}`)}
        >
          <Text style={styles.viewButtonText}>View</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.declineButton]}
          onPress={() => handleDecline(item.id)}
        >
          <Text style={styles.declineText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={() => handleAccept(item.id)}
        >
          <Text style={styles.acceptText}>Accept</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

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
        <Text style={styles.headerTitle}>Order Requests</Text>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary[600]} />
          <Text style={styles.loadingText}>Loading requests...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrder}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            orders.length === 0 && styles.emptyContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary[600]]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No requests yet</Text>
              <Text style={styles.emptyText}>
                Pull to refresh and check for new orders.
              </Text>
            </View>
          }
        />
      )}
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
    marginRight: Spacing.md,
  },
  backIcon: {
    fontSize: 20,
    color: Colors.white,
  },
  headerTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Spacing.md,
    color: Colors.gray[600],
  },
  listContent: {
    padding: Spacing.lg,
  },
  emptyContent: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  orderCard: {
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
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  orderType: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  orderPrice: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
  routeSection: {
    marginBottom: Spacing.md,
  },
  routeLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[500],
    marginBottom: 2,
  },
  routeText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[800],
    marginBottom: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  metaText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  viewButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 16,
    backgroundColor: Colors.gray[200],
  },
  viewButtonText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    fontWeight: Typography.fontWeights.semibold as any,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: 18,
    alignItems: 'center',
  },
  declineButton: {
    backgroundColor: Colors.gray[200],
  },
  acceptButton: {
    backgroundColor: Colors.success[600],
  },
  declineText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  acceptText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
});
