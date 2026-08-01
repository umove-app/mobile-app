/**
 * UMove Mobile App - Driver Order Request Screen
 * Detailed view for a single order request
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { driverOrderService } from '../../services/driver-order.service';
import { Order, OrderType } from '../../types/api.types';

export default function DriverOrderRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const available = await driverOrderService.getAvailableOrders();
      const found = available.find((item) => item.id === id);
      setOrder(found || null);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load order request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!order || isActing) return;
    try {
      setIsActing(true);
      const accepted = await driverOrderService.acceptOrder(order.id);
      router.replace(`/driver/order-details?id=${accepted.id}`);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to accept order');
    } finally {
      setIsActing(false);
    }
  };

  const handleDecline = async () => {
    if (!order || isActing) return;
    showAlert('Decline Order', 'Are you sure you want to decline this request?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            setIsActing(true);
            await driverOrderService.declineOrder(order.id, 'Driver declined');
            router.back();
          } catch (error: any) {
            showAlert('Error', error.message || 'Failed to decline order');
          } finally {
            setIsActing(false);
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
          <Text style={styles.headerTitle}>Order Request</Text>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary[600]} />
          <Text style={styles.loadingText}>Loading request...</Text>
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
          <Text style={styles.headerTitle}>Order Request</Text>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>This request is no longer available.</Text>
        </View>
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>Order Request</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Type</Text>
            <Text style={styles.summaryValue}>{getOrderTypeLabel(order.orderType)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Fare</Text>
            <Text style={styles.summaryValue}>
              {(order.currency || 'NGN')} {order.total.toLocaleString()}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Distance</Text>
            <Text style={styles.summaryValue}>
              {Number(order.estimatedDistance || 0).toFixed(1)} km
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Duration</Text>
            <Text style={styles.summaryValue}>
              {Math.round(Number(order.estimatedDuration || 0) / 60)} min
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer</Text>
          <Text style={styles.customerName}>{order.customer?.name || 'Customer'}</Text>
          <Text style={styles.customerPhone}>
            {order.customer?.phoneNumber || order.customer?.phone || order.pickupPhone || 'N/A'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Route</Text>
          <Text style={styles.routeLabel}>Pickup</Text>
          <Text style={styles.routeText}>{order.pickupAddress}</Text>
          {order.pickupNotes && (
            <Text style={styles.routeNotes}>Note: {order.pickupNotes}</Text>
          )}
          <Text style={styles.routeLabel}>Dropoff</Text>
          <Text style={styles.routeText}>{order.destinationAddress}</Text>
          {order.destinationNotes && (
            <Text style={styles.routeNotes}>Note: {order.destinationNotes}</Text>
          )}
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.declineButton]}
          onPress={handleDecline}
          disabled={isActing}
        >
          <Text style={styles.declineText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={handleAccept}
          disabled={isActing}
        >
          <Text style={styles.acceptText}>{isActing ? 'Working...' : 'Accept'}</Text>
        </TouchableOpacity>
      </View>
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
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  summaryValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  customerName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  customerPhone: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
  },
  routeLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[500],
    marginBottom: Spacing.xs,
  },
  routeText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[800],
    marginBottom: Spacing.md,
  },
  routeNotes: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: Spacing.md,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineButton: {
    backgroundColor: Colors.gray[200],
  },
  acceptButton: {
    backgroundColor: Colors.success[600],
  },
  declineText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  acceptText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
});
