/**
 * UMove Mobile App - Vehicle Selection Screen
 * Display available vehicles with real-time availability and pricing
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { orderService } from '../../services/order.service';
import { OrderType } from '../../types/api.types';

/** Shape returned by orderService.getVehicleTypes(). */
interface VehicleTypeOption {
  id: string;
  name: string;
  description: string;
  capacity: number;
  pricePerKm: number;
  baseFare: number;
  image?: string;
}

interface VehicleOption extends VehicleTypeOption {
  estimatedPrice?: number;
  estimatedTime?: number;
  distance?: number;
}

/** Normalize a raw vehicle type into a VehicleOption (no quote yet). */
const toVehicleOption = (vehicle: VehicleTypeOption): VehicleOption => ({ ...vehicle });

export default function VehicleSelectionScreen() {
  const {
    pickupLocation,
    deliveryLocation,
    orderType,
    setSelectedVehicle,
    setEstimatedPrice,
    setDistance,
    setDuration,
  } = useOrderStore();

  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    if (!pickupLocation || !deliveryLocation) {
      showAlert('Error', 'Pickup or delivery location missing');
      router.back();
      return;
    }

    setIsLoading(true);
    try {
      // Get available vehicles
      const allVehicleTypes = await orderService.getVehicleTypes();

      // Passenger rides can't use cargo-only vehicles (Mini Van, Pickup Truck, Truck).
      const excludedForPassenger = ['mini van', 'pickup truck', 'truck'];
      const vehicleTypes =
        orderType === OrderType.PASSENGER
          ? allVehicleTypes.filter(
              (v) => !excludedForPassenger.includes(v.name.trim().toLowerCase()),
            )
          : allVehicleTypes;

      // Get price quotes for each vehicle
      const vehiclesWithPrices: VehicleOption[] = await Promise.all(
        vehicleTypes.map(async (vehicle): Promise<VehicleOption> => {
          try {
            const quote = await orderService.getPriceQuote({
              pickupLatitude: pickupLocation.latitude,
              pickupLongitude: pickupLocation.longitude,
              deliveryLatitude: deliveryLocation.latitude,
              deliveryLongitude: deliveryLocation.longitude,
              // Backend prices by vehicle type NAME (e.g. "Sedan"), not id.
              vehicleType: vehicle.name,
            });

            return {
              ...toVehicleOption(vehicle),
              estimatedPrice: quote.estimatedPrice ?? quote.totalPrice,
              estimatedTime: quote.duration,
              distance: quote.distance,
            };
          } catch (error) {
            console.error(`Error getting quote for ${vehicle.name}:`, error);
            return toVehicleOption(vehicle);
          }
        })
      );

      setVehicles(vehiclesWithPrices);
    } catch (error) {
      console.error('Error loading vehicles:', error);
      showAlert('Error', 'Failed to load available vehicles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectVehicle = (vehicle: VehicleOption) => {
    setSelectedVehicleId(vehicle.id);
    // Store the vehicle type NAME (e.g. "Sedan"): the backend createOrder and
    // driver auto-assignment key off the type name, not the vehicle id.
    setSelectedVehicle(vehicle.name);

    if (vehicle.estimatedPrice) {
      setEstimatedPrice(vehicle.estimatedPrice);
    }
    if (vehicle.distance) {
      setDistance(vehicle.distance);
    }
    if (vehicle.estimatedTime) {
      setDuration(vehicle.estimatedTime);
    }

    // Navigate to order confirmation
    setTimeout(() => {
      router.push('/customer/order-confirmation');
    }, 300);
  };

  const renderVehicle = ({ item }: { item: VehicleOption }) => {
    const isSelected = selectedVehicleId === item.id;

    // Map vehicle names to icons
    const getVehicleIcon = (name: string) => {
      const lowerName = name.toLowerCase();
      if (lowerName.includes('bike') || lowerName.includes('motorcycle')) return '🏍️';
      if (lowerName.includes('car') || lowerName.includes('sedan')) return '🚗';
      if (lowerName.includes('suv')) return '🚙';
      if (lowerName.includes('van') || lowerName.includes('minibus')) return '🚐';
      if (lowerName.includes('truck')) return '🚚';
      return '🚗';
    };

    return (
      <TouchableOpacity
        style={[styles.vehicleCard, isSelected && styles.vehicleCardSelected]}
        onPress={() => handleSelectVehicle(item)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={
            isSelected
              ? [Colors.primary[600], Colors.primary[400]]
              : [Colors.white, Colors.gray[50]]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.vehicleGradient}
        >
          {isSelected && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>✓</Text>
            </View>
          )}

          <View style={styles.vehicleHeader}>
            <View style={styles.vehicleIconContainer}>
              <Text style={styles.vehicleIcon}>{getVehicleIcon(item.name)}</Text>
            </View>
            <View style={styles.vehicleInfo}>
              <Text
                style={[
                  styles.vehicleName,
                  isSelected && styles.vehicleNameSelected,
                ]}
              >
                {item.name}
              </Text>
              <Text
                style={[
                  styles.vehicleCapacity,
                  isSelected && styles.vehicleCapacitySelected,
                ]}
              >
                {item.capacity} passengers
              </Text>
            </View>
            {item.estimatedTime && (
              <View
                style={[
                  styles.timeContainer,
                  isSelected && styles.timeContainerSelected,
                ]}
              >
                <Text
                  style={[
                    styles.timeText,
                    isSelected && styles.timeTextSelected,
                  ]}
                >
                  {item.estimatedTime} min
                </Text>
              </View>
            )}
          </View>

          <View style={styles.vehicleDetails}>
            {item.distance && (
              <View style={styles.detailItem}>
                <Text
                  style={[
                    styles.detailLabel,
                    isSelected && styles.detailLabelSelected,
                  ]}
                >
                  Distance
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    isSelected && styles.detailValueSelected,
                  ]}
                >
                  {Number(item.distance || 0).toFixed(1)} km
                </Text>
              </View>
            )}
            {item.estimatedPrice && (
              <View style={styles.detailItem}>
                <Text
                  style={[
                    styles.detailLabel,
                    isSelected && styles.detailLabelSelected,
                  ]}
                >
                  Estimated Price
                </Text>
                <Text
                  style={[
                    styles.priceText,
                    isSelected && styles.priceTextSelected,
                  ]}
                >
                  ₦{item.estimatedPrice.toLocaleString()}
                </Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
        <Text style={styles.loadingText}>Finding available vehicles...</Text>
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
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Vehicle</Text>
      </LinearGradient>

      {/* Route Info */}
      <View style={styles.routeInfo}>
        <View style={styles.routeItem}>
          <View style={[styles.routeDot, { backgroundColor: Colors.primary[600] }]} />
          <Text style={styles.routeText} numberOfLines={1}>
            {pickupLocation?.address || 'Your location'}
          </Text>
        </View>
        <View style={styles.routeLine} />
        <View style={styles.routeItem}>
          <View style={[styles.routeDot, { backgroundColor: Colors.success[600] }]} />
          <Text style={styles.routeText} numberOfLines={1}>
            {deliveryLocation?.address || 'Destination'}
          </Text>
        </View>
      </View>

      {/* Vehicle List */}
      <FlatList
        data={vehicles}
        renderItem={renderVehicle}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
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
  routeInfo: {
    backgroundColor: Colors.gray[50],
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    borderRadius: 12,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.sm,
  },
  routeText: {
    flex: 1,
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
  },
  routeLine: {
    width: 2,
    height: 16,
    backgroundColor: Colors.gray[300],
    marginLeft: 5,
    marginVertical: 4,
  },
  listContent: {
    padding: Spacing.lg,
  },
  vehicleCard: {
    borderRadius: 16,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  vehicleCardSelected: {
    shadowColor: Colors.primary[600],
    shadowOpacity: 0.3,
    elevation: 8,
  },
  vehicleGradient: {
    padding: Spacing.lg,
    position: 'relative',
  },
  selectedBadge: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  selectedBadgeText: {
    fontSize: 14,
    color: Colors.success[600],
    fontWeight: Typography.fontWeights.bold as any,
  },
  vehicleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  vehicleIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  vehicleIcon: {
    fontSize: 32,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  vehicleNameSelected: {
    color: Colors.white,
  },
  vehicleCapacity: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  vehicleCapacitySelected: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  timeContainer: {
    backgroundColor: Colors.primary[50],
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: 8,
  },
  timeContainerSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  timeText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.primary[600],
  },
  timeTextSelected: {
    color: Colors.white,
  },
  vehicleDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  detailLabelSelected: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  detailValue: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
  },
  detailValueSelected: {
    color: Colors.white,
  },
  priceText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.success[600],
  },
  priceTextSelected: {
    color: Colors.white,
  },
});
