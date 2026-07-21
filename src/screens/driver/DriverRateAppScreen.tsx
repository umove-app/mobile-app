/**
 * UMove Mobile App - Driver Rate App Screen
 * Driver-specific rating interface for app feedback
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { appRatingService } from '../../services/app-rating.service';

export default function DriverRateAppScreen() {
    const [overallRating, setOverallRating] = useState(0);
    const [orderManagement, setOrderManagement] = useState(0);
    const [navigation, setNavigation] = useState(0);
    const [earnings, setEarnings] = useState(0);
    const [appStability, setAppStability] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleStarPress = (category: string, rating: number) => {
        switch (category) {
            case 'overall':
                setOverallRating(rating);
                break;
            case 'orderManagement':
                setOrderManagement(rating);
                break;
            case 'navigation':
                setNavigation(rating);
                break;
            case 'earnings':
                setEarnings(rating);
                break;
            case 'appStability':
                setAppStability(rating);
                break;
        }
    };

    const handleSubmit = async () => {
        if (overallRating === 0) {
            showAlert('Rating Required', 'Please provide an overall rating before submitting.');
            return;
        }

        setIsSubmitting(true);

        try {
            await appRatingService.submitRating({
                rating: overallRating,
                comment: comment.trim() || undefined,
                // Include driver-specific categories in metadata
                easeOfUse: orderManagement || undefined,
                features: navigation || undefined,
                performance: appStability || undefined,
                design: earnings || undefined,
                platform: Platform.OS,
                appVersion: Constants.expoConfig?.version || '1.0.0',
                deviceModel: Device.modelName || undefined,
            });

            showAlert(
                'Thank You! 🎉',
                'Your feedback as a driver is invaluable and helps us improve UMove for all drivers.',
                [
                    {
                        text: 'Done',
                        onPress: () => router.back(),
                    },
                ]
            );
        } catch (error) {
            console.error('Failed to submit rating:', error);
            showAlert(
                'Submission Failed',
                'Unable to submit your rating. Please try again later.'
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const StarRating = ({
        value,
        onPress,
        size = 40,
    }: {
        value: number;
        onPress: (rating: number) => void;
        size?: number;
    }) => (
        <View style={styles.starContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                    key={star}
                    onPress={() => onPress(star)}
                    activeOpacity={0.7}
                    style={styles.starButton}
                >
                    <Text style={[styles.star, { fontSize: size }]}>
                        {star <= value ? '⭐' : '☆'}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );

    const CategoryRating = ({
        icon,
        title,
        value,
        onPress,
    }: {
        icon: keyof typeof MaterialIcons.glyphMap;
        title: string;
        value: number;
        onPress: (rating: number) => void;
    }) => (
        <View style={styles.categoryCard}>
            <View style={styles.categoryHeader}>
                <View style={styles.categoryIconContainer}>
                    <MaterialIcons name={icon} size={20} color={Colors.primary[600]} />
                </View>
                <Text style={styles.categoryTitle}>{title}</Text>
            </View>
            <StarRating value={value} onPress={onPress} size={28} />
        </View>
    );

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
                    <MaterialIcons name="arrow-back" size={24} color={Colors.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Rate UMove</Text>
            </LinearGradient>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Main Rating Card */}
                <View style={styles.mainCard}>
                    <View style={styles.mainCardIconContainer}>
                        <MaterialIcons name="star" size={48} color={Colors.warning[500]} />
                    </View>
                    <Text style={styles.mainCardTitle}>How&apos;s your driver experience?</Text>
                    <Text style={styles.mainCardSubtitle}>
                        Your feedback helps us build a better platform for drivers
                    </Text>
                    <StarRating value={overallRating} onPress={(rating) => handleStarPress('overall', rating)} />
                    {overallRating > 0 && (
                        <Text style={styles.ratingLabel}>
                            {overallRating === 5 && 'Excellent! 🎉'}
                            {overallRating === 4 && 'Great! 👍'}
                            {overallRating === 3 && 'Good 😊'}
                            {overallRating === 2 && 'Fair 😐'}
                            {overallRating === 1 && 'Needs Work 😕'}
                        </Text>
                    )}
                </View>

                {/* Driver-Specific Ratings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Rate Driver Features (Optional)
                    </Text>
                    <View style={styles.sectionCard}>
                        <CategoryRating
                            icon="assignment"
                            title="Order Management"
                            value={orderManagement}
                            onPress={(rating) => handleStarPress('orderManagement', rating)}
                        />
                        <View style={styles.divider} />
                        <CategoryRating
                            icon="navigation"
                            title="Navigation & Maps"
                            value={navigation}
                            onPress={(rating) => handleStarPress('navigation', rating)}
                        />
                        <View style={styles.divider} />
                        <CategoryRating
                            icon="account-balance-wallet"
                            title="Earnings & Payments"
                            value={earnings}
                            onPress={(rating) => handleStarPress('earnings', rating)}
                        />
                        <View style={styles.divider} />
                        <CategoryRating
                            icon="speed"
                            title="App Stability"
                            value={appStability}
                            onPress={(rating) => handleStarPress('appStability', rating)}
                        />
                    </View>
                </View>

                {/* Comment Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Driver Feedback (Optional)
                    </Text>
                    <View style={styles.commentCard}>
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Share your driver experience, suggestions for improvement, or report issues..."
                            placeholderTextColor={Colors.gray[400]}
                            multiline
                            numberOfLines={6}
                            value={comment}
                            onChangeText={setComment}
                            textAlignVertical="top"
                        />
                    </View>
                    <View style={styles.commentHint}>
                        <MaterialIcons name="lightbulb-outline" size={16} color={Colors.gray[500]} />
                        <Text style={styles.commentHintText}>
                            Tell us about pickup experience, navigation accuracy, or earnings clarity
                        </Text>
                    </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    style={[
                        styles.submitButton,
                        overallRating === 0 && styles.submitButtonDisabled,
                    ]}
                    onPress={handleSubmit}
                    disabled={isSubmitting || overallRating === 0}
                    activeOpacity={0.8}
                >
                    <LinearGradient
                        colors={
                            overallRating === 0
                                ? [Colors.gray[400], Colors.gray[400]]
                                : [Colors.primary[600], Colors.primary[400]]
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.submitButtonGradient}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color={Colors.white} />
                        ) : (
                            <>
                                <MaterialIcons name="send" size={20} color={Colors.white} style={styles.submitIcon} />
                                <Text style={styles.submitButtonText}>Submit Rating</Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                {/* Footer Spacing */}
                <View style={styles.footerSpacing} />
            </ScrollView>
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
    headerTitle: {
        fontSize: 24,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.white,
    },
    content: {
        flex: 1,
    },
    mainCard: {
        backgroundColor: Colors.white,
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.lg,
        borderRadius: 20,
        padding: Spacing.xl,
        alignItems: 'center',
        shadowColor: Colors.gray[900],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    mainCardIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.warning[50],
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    mainCardTitle: {
        fontSize: Typography.fontSizes.xl,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.gray[900],
        marginBottom: Spacing.xs,
        textAlign: 'center',
    },
    mainCardSubtitle: {
        fontSize: Typography.fontSizes.md,
        color: Colors.gray[600],
        marginBottom: Spacing.lg,
        textAlign: 'center',
    },
    starContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    starButton: {
        padding: 4,
    },
    star: {
        fontSize: 40,
    },
    ratingLabel: {
        fontSize: Typography.fontSizes.lg,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.primary[600],
        marginTop: Spacing.md,
    },
    section: {
        marginTop: Spacing.lg,
    },
    sectionTitle: {
        fontSize: Typography.fontSizes.sm,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[600],
        marginLeft: Spacing.lg,
        marginBottom: Spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    sectionCard: {
        backgroundColor: Colors.white,
        marginHorizontal: Spacing.lg,
        borderRadius: 16,
        shadowColor: Colors.gray[900],
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    categoryCard: {
        padding: Spacing.lg,
    },
    categoryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    categoryIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.primary[50],
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.md,
    },
    categoryTitle: {
        fontSize: Typography.fontSizes.md,
        fontWeight: Typography.fontWeights.semibold as any,
        color: Colors.gray[900],
    },
    divider: {
        height: 1,
        backgroundColor: Colors.gray[200],
    },
    commentCard: {
        backgroundColor: Colors.white,
        marginHorizontal: Spacing.lg,
        borderRadius: 16,
        padding: Spacing.md,
        shadowColor: Colors.gray[900],
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    commentInput: {
        fontSize: Typography.fontSizes.md,
        color: Colors.gray[900],
        minHeight: 120,
        textAlignVertical: 'top',
    },
    commentHint: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.sm,
    },
    commentHintText: {
        fontSize: Typography.fontSizes.xs,
        color: Colors.gray[500],
        marginLeft: Spacing.xs,
        flex: 1,
    },
    submitButton: {
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.xl,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: Colors.primary[900],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    submitButtonDisabled: {
        shadowOpacity: 0.1,
    },
    submitButtonGradient: {
        paddingVertical: Spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    submitIcon: {
        marginRight: Spacing.sm,
    },
    submitButtonText: {
        fontSize: Typography.fontSizes.lg,
        fontWeight: Typography.fontWeights.bold as any,
        color: Colors.white,
    },
    footerSpacing: {
        height: Spacing.xxl,
    },
});
