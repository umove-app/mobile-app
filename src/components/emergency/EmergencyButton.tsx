/**
 * Emergency Button Component
 * Floating SOS button for reporting emergencies
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
} from 'react-native';
import { showAlert } from '../ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { emergencyService } from '../../services/emergency.service';

interface EmergencyButtonProps {
    orderId?: string;
}

const EMERGENCY_TYPES = [
    { type: 'ACCIDENT', icon: '🚗', label: 'Accident' },
    { type: 'MEDICAL', icon: '🏥', label: 'Medical' },
    { type: 'SECURITY_THREAT', icon: '⚠️', label: 'Security Threat' },
    { type: 'HARASSMENT', icon: '🚨', label: 'Harassment' },
    { type: 'ROBBERY', icon: '💰', label: 'Robbery' },
    { type: 'VEHICLE_BREAKDOWN', icon: '🔧', label: 'Breakdown' },
    { type: 'OTHER', icon: '❓', label: 'Other' },
];

export default function EmergencyButton({ orderId }: EmergencyButtonProps) {
    const [modalVisible, setModalVisible] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedType, setSelectedType] = useState<string | null>(null);

    const handleEmergency = async (type: string) => {
        setSelectedType(type);
        setIsSubmitting(true);

        try {
            // Get current location
            let latitude: number | undefined;
            let longitude: number | undefined;

            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const location = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.High,
                });
                latitude = location.coords.latitude;
                longitude = location.coords.longitude;
            }

            // Report emergency
            await emergencyService.reportEmergency({
                type,
                latitude,
                longitude,
                orderId,
                platform: 'android',
            });

            setModalVisible(false);
            showAlert(
                'Emergency Reported',
                'Your emergency has been reported. Help is on the way. Please stay calm and safe.',
                [{ text: 'OK' }]
            );
        } catch (error: any) {
            console.error('Emergency report error:', error);
            showAlert(
                'Failed to Report',
                'Unable to report emergency. Please call emergency services directly: 112',
                [{ text: 'OK' }]
            );
        } finally {
            setIsSubmitting(false);
            setSelectedType(null);
        }
    };

    return (
        <>
            {/* Floating SOS Button */}
            <TouchableOpacity
                style={styles.sosButton}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
            >
                <LinearGradient
                    colors={[Colors.danger[600], Colors.danger[500]]}
                    style={styles.sosGradient}
                >
                    <Text style={styles.sosText}>SOS</Text>
                </LinearGradient>
            </TouchableOpacity>

            {/* Emergency Type Selection Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>🚨 Report Emergency</Text>
                            <Text style={styles.modalSubtitle}>
                                Select the type of emergency you&apos;re experiencing
                            </Text>
                        </View>

                        <View style={styles.emergencyGrid}>
                            {EMERGENCY_TYPES.map((item) => (
                                <TouchableOpacity
                                    key={item.type}
                                    style={[
                                        styles.emergencyOption,
                                        selectedType === item.type && styles.emergencyOptionActive,
                                    ]}
                                    onPress={() => handleEmergency(item.type)}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting && selectedType === item.type ? (
                                        <ActivityIndicator color={Colors.danger[600]} />
                                    ) : (
                                        <>
                                            <Text style={styles.emergencyIcon}>{item.icon}</Text>
                                            <Text style={styles.emergencyLabel}>{item.label}</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => setModalVisible(false)}
                            disabled={isSubmitting}
                        >
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>

                        <Text style={styles.disclaimerText}>
                            For immediate life-threatening emergencies, call 112 or 199
                        </Text>
                    </View>
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    sosButton: {
        position: 'absolute',
        bottom: 100,
        right: Spacing.lg,
        zIndex: 100,
        shadowColor: Colors.danger[900],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 10,
    },
    sosGradient: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: Colors.white,
    },
    sosText: {
        color: Colors.white,
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.bold as any,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: Spacing.xl,
        paddingBottom: 40,
    },
    modalHeader: {
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    modalTitle: {
        fontSize: Typography.fontSizes.xl,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.danger[600],
        marginBottom: Spacing.xs,
    },
    modalSubtitle: {
        fontSize: Typography.fontSizes.sm,
        color: Colors.gray[600],
        textAlign: 'center',
    },
    emergencyGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: Spacing.lg,
    },
    emergencyOption: {
        width: '30%',
        aspectRatio: 1,
        backgroundColor: Colors.gray[100],
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.md,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    emergencyOptionActive: {
        borderColor: Colors.danger[500],
        backgroundColor: Colors.danger[50],
    },
    emergencyIcon: {
        fontSize: 28,
        marginBottom: Spacing.xs,
    },
    emergencyLabel: {
        fontSize: Typography.fontSizes.xs,
        color: Colors.gray[700],
        fontWeight: Typography.fontWeights.medium as any,
        textAlign: 'center',
    },
    cancelButton: {
        backgroundColor: Colors.gray[200],
        paddingVertical: Spacing.md,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    cancelText: {
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[700],
    },
    disclaimerText: {
        fontSize: Typography.fontSizes.xs,
        color: Colors.gray[500],
        textAlign: 'center',
    },
});
