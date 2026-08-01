/**
 * UMove Mobile App - Trip Type Selection Screen
 * Beautiful modal for selecting PASSENGER or GOODS trip type
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { OrderType } from '../../types/api.types';

const { width } = Dimensions.get('window');

interface TripTypeOption {
  type: OrderType;
  icon: string;
  title: string;
  description: string;
  gradient: readonly [string, string, ...string[]];
}

const TRIP_TYPES: TripTypeOption[] = [
  {
    type: OrderType.GOODS,
    icon: '📦',
    title: 'Package Delivery',
    description: 'Send packages and items across the city',
    gradient: [Colors.secondary[600], Colors.secondary[400]],
  },
  {
    type: OrderType.PASSENGER,
    icon: '👤',
    title: 'Passenger Ride',
    description: 'Book a ride for yourself or others',
    gradient: [Colors.primary[600], Colors.primary[400]],
  },
];

export default function TripTypeScreen() {
  const { setOrderType } = useOrderStore();
  const [selectedType, setSelectedType] = useState<OrderType | null>(null);
  const scaleAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSelectType = (type: OrderType) => {
    setSelectedType(type);
    setOrderType(type);

    // Navigate to vehicle selection after short delay
    setTimeout(() => {
      router.push('/customer/vehicle-selection');
    }, 300);
  };

  const renderTripType = (option: TripTypeOption) => {
    const isSelected = selectedType === option.type;
    // Passenger transport is shown as a smaller, secondary card.
    const isCompact = option.type === OrderType.PASSENGER;

    return (
      <TouchableOpacity
        key={option.type}
        style={[styles.tripTypeCard, isCompact && styles.tripTypeCardCompact]}
        onPress={() => handleSelectType(option.type)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={option.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.tripTypeGradient,
            isCompact && styles.tripTypeGradientCompact,
            isSelected && styles.tripTypeSelected,
          ]}
        >
          {isSelected && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>✓</Text>
            </View>
          )}

          <View style={[styles.tripTypeIcon, isCompact && styles.tripTypeIconCompact]}>
            <Text style={[styles.iconText, isCompact && styles.iconTextCompact]}>
              {option.icon}
            </Text>
          </View>

          <Text style={styles.tripTypeTitle}>{option.title}</Text>
          <Text style={styles.tripTypeDescription}>{option.description}</Text>

          <View style={styles.selectButton}>
            <Text style={styles.selectButtonText}>
              {isSelected ? 'Selected' : 'Select'}
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Background */}
      <LinearGradient
        colors={[Colors.gray[50], Colors.white]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>What are you sending?</Text>
      </View>

      {/* Content */}
      <Animated.ScrollView
        style={[styles.content, { transform: [{ scale: scaleAnim }] }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>🚗</Text>
          <Text style={styles.infoTitle}>Choose Your Trip Type</Text>
          <Text style={styles.infoText}>
            Select whether you need a ride for passengers or delivery for goods
          </Text>
        </View>

        <View style={styles.tripTypesContainer}>
          {TRIP_TYPES.map(renderTripType)}
        </View>
      </Animated.ScrollView>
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
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.gray[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.gray[900],
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    flexGrow: 1,
  },
  infoCard: {
    backgroundColor: Colors.primary[50],
    borderRadius: 16,
    padding: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  infoIcon: {
    fontSize: 40,
    marginBottom: Spacing.sm,
  },
  infoTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  infoText: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 22,
  },
  tripTypesContainer: {
    gap: Spacing.lg,
    alignItems: 'center',
  },
  tripTypeCard: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  // Smaller, secondary card (passenger ride) — narrower than the primary card.
  tripTypeCardCompact: {
    width: '80%',
    alignSelf: 'center',
  },
  tripTypeGradient: {
    padding: Spacing.lg,
    alignItems: 'center',
    minHeight: 150,
    position: 'relative',
  },
  // Smaller, secondary card (passenger transport).
  tripTypeGradientCompact: {
    padding: Spacing.md,
    minHeight: 110,
  },
  tripTypeSelected: {
    borderWidth: 3,
    borderColor: Colors.white,
  },
  selectedBadge: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadgeText: {
    fontSize: 16,
    color: Colors.success[600],
    fontWeight: Typography.fontWeights.bold as any,
  },
  tripTypeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  tripTypeIconCompact: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: Spacing.xs,
  },
  iconText: {
    fontSize: 28,
  },
  iconTextCompact: {
    fontSize: 22,
  },
  tripTypeTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  tripTypeDescription: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.white,
    textAlign: 'center',
    opacity: 0.9,
    marginBottom: Spacing.md,
  },
  selectButton: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: 24,
  },
  selectButtonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[600],
  },
});
