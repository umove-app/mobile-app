/**
 * Driver Vehicle Screen
 * Allows drivers to add and manage vehicle details
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    TextInput,
    RefreshControl,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Picker } from '@react-native-picker/picker';
import { Colors, Typography, Spacing } from '../../constants/theme';
import {
    verificationService,
    Vehicle,
    CreateVehicleRequest,
} from '../../services/verification.service';

const VEHICLE_TYPES = ['Sedan', 'SUV', 'Mini Van', 'Pickup Truck', 'Motorcycle', 'Truck'];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR - i);

export default function DriverVehicleScreen() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showForm, setShowForm] = useState(false);

    // Form state
    const [formData, setFormData] = useState<CreateVehicleRequest>({
        type: 'Sedan',
        make: '',
        model: '',
        year: CURRENT_YEAR,
        color: '',
        plateNumber: '',
        capacity: 200,
        capacityUnit: 'kg',
    });
    const [vehiclePhotos, setVehiclePhotos] = useState<string[]>([]);

    useEffect(() => {
        fetchVehicles();
    }, []);

    const fetchVehicles = async () => {
        try {
            setLoading(true);
            const data = await verificationService.getVehicles();
            setVehicles(data);
            // Show form if no vehicles
            if (data.length === 0) {
                setShowForm(true);
            }
        } catch (error: any) {
            console.error('Error fetching vehicles:', error);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchVehicles();
        setRefreshing(false);
    }, []);

    const handlePickPhoto = async () => {
        if (vehiclePhotos.length >= 5) {
            showAlert('Limit Reached', 'You can upload up to 5 photos.');
            return;
        }

        showAlert(
            'Add Vehicle Photo',
            'Choose an option',
            [
                {
                    text: 'Take Photo',
                    onPress: () => pickPhoto('camera'),
                },
                {
                    text: 'Choose from Gallery',
                    onPress: () => pickPhoto('gallery'),
                },
                { text: 'Cancel', style: 'cancel' },
            ]
        );
    };

    const pickPhoto = async (source: 'camera' | 'gallery') => {
        try {
            let result;

            if (source === 'camera') {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                    showAlert('Permission Required', 'Please grant camera access.');
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                    allowsEditing: true,
                    aspect: [16, 9],
                    quality: 0.8,
                    base64: true,
                });
            } else {
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    showAlert('Permission Required', 'Please grant gallery access.');
                    return;
                }
                result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                    allowsEditing: true,
                    aspect: [16, 9],
                    quality: 0.8,
                    base64: true,
                });
            }

            if (!result.canceled && result.assets[0]) {
                const base64Data = result.assets[0].base64
                    ? `data:image/jpeg;base64,${result.assets[0].base64}`
                    : result.assets[0].uri;
                setVehiclePhotos([...vehiclePhotos, base64Data]);
            }
        } catch (error) {
            console.error('Error picking photo:', error);
        }
    };

    const removePhoto = (index: number) => {
        const newPhotos = [...vehiclePhotos];
        newPhotos.splice(index, 1);
        setVehiclePhotos(newPhotos);
    };

    const validateForm = (): boolean => {
        if (!formData.make.trim()) {
            showAlert('Validation Error', 'Please enter vehicle make/brand.');
            return false;
        }
        if (!formData.model.trim()) {
            showAlert('Validation Error', 'Please enter vehicle model.');
            return false;
        }
        if (!formData.color.trim()) {
            showAlert('Validation Error', 'Please enter vehicle color.');
            return false;
        }
        if (!formData.plateNumber.trim()) {
            showAlert('Validation Error', 'Please enter plate number.');
            return false;
        }
        if (vehiclePhotos.length === 0) {
            showAlert('Validation Error', 'Please add at least one vehicle photo.');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        try {
            setSubmitting(true);

            await verificationService.createVehicle({
                ...formData,
                photos: vehiclePhotos,
            });

            showAlert(
                'Success',
                'Vehicle details submitted for verification!',
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            setShowForm(false);
                            fetchVehicles();
                        },
                    },
                ]
            );
        } catch (error: any) {
            console.error('Submit error:', error);
            showAlert('Submission Failed', error.message || 'Failed to submit vehicle details.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteVehicle = async (vehicleId: string) => {
        showAlert(
            'Delete Vehicle',
            'Are you sure you want to delete this vehicle?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await verificationService.deleteVehicle(vehicleId);
                            showAlert('Deleted', 'Vehicle deleted successfully.');
                            await fetchVehicles();
                        } catch (error: any) {
                            showAlert('Error', error.message || 'Failed to delete vehicle.');
                        }
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary[600]} />
                <Text style={styles.loadingText}>Loading vehicles...</Text>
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
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backIcon}>←</Text>
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>Vehicle Details</Text>
                    <Text style={styles.headerSubtitle}>
                        {vehicles.length > 0 ? `${vehicles.length} vehicle(s) registered` : 'Add your vehicle'}
                    </Text>
                </View>
            </LinearGradient>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollViewContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                showsVerticalScrollIndicator={true}
                keyboardShouldPersistTaps="handled"
            >
                {/* Existing Vehicles */}
                {vehicles.length > 0 && !showForm && (
                    <View>
                        <Text style={styles.sectionTitle}>Your Vehicles</Text>
                        {vehicles.map((vehicle) => (
                            <View key={vehicle.id} style={styles.vehicleCard}>
                                <View style={styles.vehicleHeader}>
                                    <View style={styles.vehicleInfo}>
                                        <Text style={styles.vehicleName}>
                                            {vehicle.make} {vehicle.model}
                                        </Text>
                                        <Text style={styles.vehicleDetails}>
                                            {vehicle.year} • {vehicle.color} • {vehicle.plateNumber}
                                        </Text>
                                        <View style={styles.statusBadge}>
                                            <Text style={[
                                                styles.statusText,
                                                { color: vehicle.verified ? Colors.success[600] : Colors.warning[600] }
                                            ]}>
                                                {vehicle.verified ? '✓ Verified' : '⏳ Pending Verification'}
                                            </Text>
                                        </View>
                                    </View>
                                    {vehicle.photos && vehicle.photos.length > 0 && (
                                        <Image source={{ uri: vehicle.photos[0] }} style={styles.vehicleThumbnail} />
                                    )}
                                </View>
                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    onPress={() => handleDeleteVehicle(vehicle.id)}
                                >
                                    <Text style={styles.deleteButtonText}>🗑️ Remove</Text>
                                </TouchableOpacity>
                            </View>
                        ))}

                        <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => setShowForm(true)}
                        >
                            <Text style={styles.addButtonText}>+ Add Another Vehicle</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Add Vehicle Form */}
                {showForm && (
                    <View style={styles.formContainer}>
                        <Text style={styles.sectionTitle}>Add Vehicle</Text>

                        {/* Vehicle Type */}
                        <Text style={styles.label}>Vehicle Type</Text>
                        <View style={styles.pickerContainer}>
                            <Picker
                                selectedValue={formData.type}
                                onValueChange={(value) => setFormData({ ...formData, type: value })}
                            >
                                {VEHICLE_TYPES.map((type) => (
                                    <Picker.Item key={type} label={type} value={type} />
                                ))}
                            </Picker>
                        </View>

                        {/* Make */}
                        <Text style={styles.label}>Make / Brand *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., Toyota, Honda, Ford"
                            value={formData.make}
                            onChangeText={(text) => setFormData({ ...formData, make: text })}
                        />

                        {/* Model */}
                        <Text style={styles.label}>Model *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., Camry, Civic, F-150"
                            value={formData.model}
                            onChangeText={(text) => setFormData({ ...formData, model: text })}
                        />

                        {/* Year */}
                        <Text style={styles.label}>Year</Text>
                        <View style={styles.pickerContainer}>
                            <Picker
                                selectedValue={formData.year}
                                onValueChange={(value) => setFormData({ ...formData, year: value })}
                            >
                                {YEARS.map((year) => (
                                    <Picker.Item key={year} label={year.toString()} value={year} />
                                ))}
                            </Picker>
                        </View>

                        {/* Color */}
                        <Text style={styles.label}>Color *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., Black, White, Silver"
                            value={formData.color}
                            onChangeText={(text) => setFormData({ ...formData, color: text })}
                        />

                        {/* Plate Number */}
                        <Text style={styles.label}>Plate Number *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., LAG-123-XYZ"
                            value={formData.plateNumber}
                            onChangeText={(text) => setFormData({ ...formData, plateNumber: text.toUpperCase() })}
                            autoCapitalize="characters"
                        />

                        {/* Vehicle Photos */}
                        <Text style={styles.label}>Vehicle Photos * (min 1, max 5)</Text>
                        <View style={styles.photosContainer}>
                            {vehiclePhotos.map((photo, index) => (
                                <View key={index} style={styles.photoItem}>
                                    <Image source={{ uri: photo }} style={styles.photoThumbnail} />
                                    <TouchableOpacity
                                        style={styles.removePhotoButton}
                                        onPress={() => removePhoto(index)}
                                    >
                                        <Text style={styles.removePhotoText}>✕</Text>
                                    </TouchableOpacity>
                                </View>
                            ))}
                            {vehiclePhotos.length < 5 && (
                                <TouchableOpacity style={styles.addPhotoButton} onPress={handlePickPhoto}>
                                    <Text style={styles.addPhotoText}>+</Text>
                                    <Text style={styles.addPhotoLabel}>Add Photo</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Submit Button */}
                        <TouchableOpacity
                            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            <LinearGradient
                                colors={[Colors.primary[600], Colors.primary[400]]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.submitGradient}
                            >
                                {submitting ? (
                                    <ActivityIndicator color={Colors.white} />
                                ) : (
                                    <Text style={styles.submitButtonText}>Submit Vehicle</Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                        {vehicles.length > 0 && (
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={() => setShowForm(false)}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.gray[50],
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
        paddingTop: 50,
        paddingBottom: Spacing.lg,
        paddingHorizontal: Spacing.lg,
    },
    backButton: {
        marginBottom: Spacing.sm,
    },
    backIcon: {
        fontSize: 24,
        color: Colors.white,
    },
    headerContent: {},
    headerTitle: {
        fontSize: Typography.fontSizes.xxl,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.white,
    },
    headerSubtitle: {
        fontSize: Typography.fontSizes.sm,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: Spacing.xs,
    },
    scrollView: {
        flex: 1,
    },
    scrollViewContent: {
        padding: Spacing.lg,
        paddingBottom: 100, // Extra padding for submit button visibility
    },
    sectionTitle: {
        fontSize: Typography.fontSizes.lg,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[900],
        marginBottom: Spacing.md,
    },
    vehicleCard: {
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
    vehicleHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    vehicleInfo: {
        flex: 1,
    },
    vehicleName: {
        fontSize: Typography.fontSizes.lg,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.gray[900],
    },
    vehicleDetails: {
        fontSize: Typography.fontSizes.sm,
        color: Colors.gray[600],
        marginTop: Spacing.xs,
    },
    statusBadge: {
        marginTop: Spacing.sm,
    },
    statusText: {
        fontSize: Typography.fontSizes.sm,
        fontWeight: Typography.fontWeights.medium as any,
    },
    vehicleThumbnail: {
        width: 80,
        height: 60,
        borderRadius: 8,
    },
    deleteButton: {
        marginTop: Spacing.md,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.gray[200],
        alignItems: 'center',
    },
    deleteButtonText: {
        color: Colors.danger[600],
        fontSize: Typography.fontSizes.sm,
    },
    addButton: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: Spacing.lg,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.primary[200],
        borderStyle: 'dashed',
    },
    addButtonText: {
        color: Colors.primary[600],
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
    },
    formContainer: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: Spacing.lg,
        shadowColor: Colors.gray[900],
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    label: {
        fontSize: Typography.fontSizes.sm,
        fontWeight: Typography.fontWeights.medium as any,
        color: Colors.gray[700],
        marginTop: Spacing.md,
        marginBottom: Spacing.xs,
    },
    input: {
        backgroundColor: Colors.gray[50],
        borderRadius: 12,
        padding: Spacing.md,
        fontSize: Typography.fontSizes.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    pickerContainer: {
        backgroundColor: Colors.gray[50],
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        overflow: 'hidden',
    },
    photosContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: Spacing.sm,
        gap: Spacing.sm,
    },
    photoItem: {
        position: 'relative',
    },
    photoThumbnail: {
        width: 100,
        height: 75,
        borderRadius: 8,
    },
    removePhotoButton: {
        position: 'absolute',
        top: -8,
        right: -8,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.danger[500],
        justifyContent: 'center',
        alignItems: 'center',
    },
    removePhotoText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: Typography.fontWeights.bold as any,
    },
    addPhotoButton: {
        width: 100,
        height: 75,
        borderRadius: 8,
        backgroundColor: Colors.gray[100],
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.gray[300],
        borderStyle: 'dashed',
    },
    addPhotoText: {
        fontSize: 24,
        color: Colors.gray[500],
    },
    addPhotoLabel: {
        fontSize: Typography.fontSizes.xs,
        color: Colors.gray[500],
    },
    submitButton: {
        marginTop: Spacing.xl,
        borderRadius: 25,
        overflow: 'hidden',
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitGradient: {
        paddingVertical: Spacing.md,
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.white,
    },
    cancelButton: {
        marginTop: Spacing.md,
        padding: Spacing.md,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: Typography.fontSizes.md,
        color: Colors.gray[600],
    },
});
