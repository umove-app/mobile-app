/**
 * Driver Documents Screen
 * Allows drivers to upload and manage verification documents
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
    RefreshControl,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import {
    verificationService,
    DriverDocument,
    DOCUMENT_TYPES,
    REQUIRED_DOCUMENTS,
} from '../../services/verification.service';

interface DocumentItem {
    type: string;
    label: string;
    icon: string;
    required: boolean;
    document?: DriverDocument;
}

const DOCUMENT_CONFIG: DocumentItem[] = [
    { type: DOCUMENT_TYPES.DRIVERS_LICENSE, label: "Driver's License", icon: '🪪', required: true },
    { type: DOCUMENT_TYPES.NATIONAL_ID, label: 'National ID', icon: '🆔', required: true },
    { type: DOCUMENT_TYPES.VEHICLE_REGISTRATION, label: 'Vehicle Registration', icon: '📄', required: false },
    { type: DOCUMENT_TYPES.VEHICLE_INSURANCE, label: 'Vehicle Insurance', icon: '🛡️', required: false },
    { type: DOCUMENT_TYPES.PASSPORT, label: 'Passport', icon: '🛂', required: false },
    { type: DOCUMENT_TYPES.PROOF_OF_ADDRESS, label: 'Proof of Address', icon: '🏠', required: false },
];

export default function DriverDocumentsScreen() {
    const [documents, setDocuments] = useState<DriverDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        try {
            setLoading(true);
            const docs = await verificationService.getDocuments();
            setDocuments(docs);
        } catch (error: any) {
            console.error('Error fetching documents:', error);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchDocuments();
        setRefreshing(false);
    }, []);

    const handlePickImage = async (documentType: string) => {
        try {
            // Request permission
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                showAlert('Permission Required', 'Please grant camera roll access to upload documents.');
                return;
            }

            // Show action sheet for camera or gallery
            showAlert(
                'Upload Document',
                'Choose an option',
                [
                    {
                        text: 'Take Photo',
                        onPress: () => pickImage(documentType, 'camera'),
                    },
                    {
                        text: 'Choose from Gallery',
                        onPress: () => pickImage(documentType, 'gallery'),
                    },
                    { text: 'Cancel', style: 'cancel' },
                ]
            );
        } catch (error) {
            console.error('Error picking image:', error);
        }
    };

    const pickImage = async (documentType: string, source: 'camera' | 'gallery') => {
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
                    aspect: [4, 3],
                    quality: 0.8,
                    base64: true,
                });
            } else {
                result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 0.8,
                    base64: true,
                });
            }

            if (!result.canceled && result.assets[0]) {
                await uploadDocument(documentType, result.assets[0]);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            showAlert('Error', 'Failed to capture image. Please try again.');
        }
    };

    const uploadDocument = async (documentType: string, asset: ImagePicker.ImagePickerAsset) => {
        try {
            setUploading(documentType);

            const fileData = asset.base64
                ? `data:image/jpeg;base64,${asset.base64}`
                : await verificationService.imageToBase64(asset.uri);

            await verificationService.uploadDocument({
                documentType,
                fileData,
                contentType: 'image/jpeg',
            });

            showAlert('Success', 'Document uploaded successfully!');
            await fetchDocuments();
        } catch (error: any) {
            console.error('Upload error:', error);
            showAlert('Upload Failed', error.message || 'Failed to upload document. Please try again.');
        } finally {
            setUploading(null);
        }
    };

    const handleDeleteDocument = async (documentId: string) => {
        showAlert(
            'Delete Document',
            'Are you sure you want to delete this document?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await verificationService.deleteDocument(documentId);
                            showAlert('Deleted', 'Document deleted successfully.');
                            await fetchDocuments();
                        } catch (error: any) {
                            showAlert('Error', error.message || 'Failed to delete document.');
                        }
                    },
                },
            ]
        );
    };

    const getDocumentForType = (type: string): DriverDocument | undefined => {
        return documents.find(d => d.documentType === type);
    };

    const getRequiredDocsCompleted = () => {
        const completed = REQUIRED_DOCUMENTS.filter(type => {
            const doc = getDocumentForType(type);
            return doc !== undefined;
        });
        return completed.length;
    };

    const allRequiredComplete = getRequiredDocsCompleted() === REQUIRED_DOCUMENTS.length;

    if (loading && documents.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary[600]} />
                <Text style={styles.loadingText}>Loading documents...</Text>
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
                    <Text style={styles.headerTitle}>Documents</Text>
                    <Text style={styles.headerSubtitle}>
                        {getRequiredDocsCompleted()}/{REQUIRED_DOCUMENTS.length} required documents uploaded
                    </Text>
                </View>
            </LinearGradient>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                    <View
                        style={[
                            styles.progressFill,
                            { width: `${(getRequiredDocsCompleted() / REQUIRED_DOCUMENTS.length) * 100}%` },
                        ]}
                    />
                </View>
                {allRequiredComplete && (
                    <Text style={styles.completeText}>✓ All required documents uploaded</Text>
                )}
            </View>

            {/* Document List */}
            <ScrollView
                style={styles.scrollView}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                <Text style={styles.sectionTitle}>Required Documents</Text>
                {DOCUMENT_CONFIG.filter(d => d.required).map((item) => {
                    const doc = getDocumentForType(item.type);
                    const isUploading = uploading === item.type;

                    return (
                        <TouchableOpacity
                            key={item.type}
                            style={[styles.documentCard, doc && styles.documentCardComplete]}
                            onPress={() => !isUploading && handlePickImage(item.type)}
                            disabled={isUploading}
                        >
                            <View style={styles.documentInfo}>
                                <Text style={styles.documentIcon}>{item.icon}</Text>
                                <View style={styles.documentDetails}>
                                    <Text style={styles.documentLabel}>{item.label}</Text>
                                    <Text style={styles.documentStatus}>
                                        {isUploading
                                            ? 'Uploading...'
                                            : doc
                                                ? doc.verified
                                                    ? '✓ Verified'
                                                    : '⏳ Pending Review'
                                                : '📷 Tap to upload'}
                                    </Text>
                                </View>
                                {isUploading ? (
                                    <ActivityIndicator size="small" color={Colors.primary[600]} />
                                ) : doc ? (
                                    <Image source={{ uri: doc.documentUrl }} style={styles.documentThumbnail} />
                                ) : (
                                    <View style={styles.uploadIcon}>
                                        <Text style={styles.uploadIconText}>+</Text>
                                    </View>
                                )}
                            </View>
                            {doc && (
                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    onPress={() => handleDeleteDocument(doc.id)}
                                >
                                    <Text style={styles.deleteButtonText}>🗑️</Text>
                                </TouchableOpacity>
                            )}
                        </TouchableOpacity>
                    );
                })}

                <Text style={styles.sectionTitle}>Optional Documents</Text>
                {DOCUMENT_CONFIG.filter(d => !d.required).map((item) => {
                    const doc = getDocumentForType(item.type);
                    const isUploading = uploading === item.type;

                    return (
                        <TouchableOpacity
                            key={item.type}
                            style={[styles.documentCard, doc && styles.documentCardComplete]}
                            onPress={() => !isUploading && handlePickImage(item.type)}
                            disabled={isUploading}
                        >
                            <View style={styles.documentInfo}>
                                <Text style={styles.documentIcon}>{item.icon}</Text>
                                <View style={styles.documentDetails}>
                                    <Text style={styles.documentLabel}>{item.label}</Text>
                                    <Text style={styles.documentStatus}>
                                        {isUploading
                                            ? 'Uploading...'
                                            : doc
                                                ? doc.verified
                                                    ? '✓ Verified'
                                                    : '⏳ Pending Review'
                                                : '📷 Tap to upload (optional)'}
                                    </Text>
                                </View>
                                {isUploading ? (
                                    <ActivityIndicator size="small" color={Colors.primary[600]} />
                                ) : doc ? (
                                    <Image source={{ uri: doc.documentUrl }} style={styles.documentThumbnail} />
                                ) : (
                                    <View style={[styles.uploadIcon, styles.uploadIconOptional]}>
                                        <Text style={styles.uploadIconText}>+</Text>
                                    </View>
                                )}
                            </View>
                        </TouchableOpacity>
                    );
                })}

                <View style={styles.footer}>
                    {allRequiredComplete && (
                        <TouchableOpacity
                            style={styles.continueButton}
                            onPress={() => router.push('/driver/vehicle')}
                        >
                            <LinearGradient
                                colors={[Colors.primary[600], Colors.primary[400]]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.continueGradient}
                            >
                                <Text style={styles.continueButtonText}>Continue to Vehicle Details</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    )}
                </View>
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
    progressContainer: {
        padding: Spacing.lg,
        backgroundColor: Colors.white,
    },
    progressBar: {
        height: 8,
        backgroundColor: Colors.gray[200],
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.success[500],
        borderRadius: 4,
    },
    completeText: {
        marginTop: Spacing.sm,
        fontSize: Typography.fontSizes.sm,
        color: Colors.success[600],
        fontWeight: Typography.fontWeights.medium as any,
    },
    scrollView: {
        flex: 1,
        padding: Spacing.lg,
    },
    sectionTitle: {
        fontSize: Typography.fontSizes.lg,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[900],
        marginTop: Spacing.md,
        marginBottom: Spacing.md,
    },
    documentCard: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        shadowColor: Colors.gray[900],
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    documentCardComplete: {
        borderColor: Colors.success[200],
        backgroundColor: Colors.success[50],
    },
    documentInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    documentIcon: {
        fontSize: 32,
        marginRight: Spacing.md,
    },
    documentDetails: {
        flex: 1,
    },
    documentLabel: {
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[900],
    },
    documentStatus: {
        fontSize: Typography.fontSizes.sm,
        color: Colors.gray[600],
        marginTop: 2,
    },
    documentThumbnail: {
        width: 50,
        height: 50,
        borderRadius: 8,
    },
    uploadIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.primary[100],
        justifyContent: 'center',
        alignItems: 'center',
    },
    uploadIconOptional: {
        backgroundColor: Colors.gray[100],
    },
    uploadIconText: {
        fontSize: 24,
        color: Colors.primary[600],
        fontWeight: Typography.fontWeights.bold as any,
    },
    deleteButton: {
        position: 'absolute',
        top: Spacing.sm,
        right: Spacing.sm,
        padding: Spacing.xs,
    },
    deleteButtonText: {
        fontSize: 18,
    },
    footer: {
        paddingVertical: Spacing.xl,
    },
    continueButton: {
        borderRadius: 25,
        overflow: 'hidden',
    },
    continueGradient: {
        paddingVertical: Spacing.md,
        alignItems: 'center',
    },
    continueButtonText: {
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.white,
    },
});
