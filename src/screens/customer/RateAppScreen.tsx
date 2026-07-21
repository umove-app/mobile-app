/**
 * UMove Mobile App - Rate App Screen
 * Beautiful rating interface for app feedback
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
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { appRatingService } from '../../services/app-rating.service';

export default function RateAppScreen() {
  const [overallRating, setOverallRating] = useState(0);
  const [easeOfUse, setEaseOfUse] = useState(0);
  const [features, setFeatures] = useState(0);
  const [performance, setPerformance] = useState(0);
  const [design, setDesign] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStarPress = (category: string, rating: number) => {
    switch (category) {
      case 'overall':
        setOverallRating(rating);
        break;
      case 'easeOfUse':
        setEaseOfUse(rating);
        break;
      case 'features':
        setFeatures(rating);
        break;
      case 'performance':
        setPerformance(rating);
        break;
      case 'design':
        setDesign(rating);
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
        easeOfUse: easeOfUse || undefined,
        features: features || undefined,
        performance: performance || undefined,
        design: design || undefined,
        platform: Platform.OS,
        appVersion: Constants.expoConfig?.version || '1.0.0',
        deviceModel: Device.modelName || undefined,
      });

      showAlert(
        'Thank You! 🎉',
        'Your feedback helps us improve UMove for everyone.',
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
    icon: string;
    title: string;
    value: number;
    onPress: (rating: number) => void;
  }) => (
    <View style={styles.categoryCard}>
      <View style={styles.categoryHeader}>
        <View style={styles.categoryIconContainer}>
          <Text style={styles.categoryIcon}>{icon}</Text>
        </View>
        <Text style={styles.categoryTitle}>{title}</Text>
      </View>
      <StarRating value={value} onPress={onPress} size={32} />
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
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rate UMove</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Main Rating Card */}
        <View style={styles.mainCard}>
          <Text style={styles.mainCardEmoji}>⭐</Text>
          <Text style={styles.mainCardTitle}>How would you rate UMove?</Text>
          <Text style={styles.mainCardSubtitle}>
            Your feedback helps us improve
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

        {/* Optional Detailed Ratings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Rate Specific Aspects (Optional)
          </Text>
          <View style={styles.sectionCard}>
            <CategoryRating
              icon="🎯"
              title="Ease of Use"
              value={easeOfUse}
              onPress={(rating) => handleStarPress('easeOfUse', rating)}
            />
            <View style={styles.divider} />
            <CategoryRating
              icon="✨"
              title="Features"
              value={features}
              onPress={(rating) => handleStarPress('features', rating)}
            />
            <View style={styles.divider} />
            <CategoryRating
              icon="⚡"
              title="Performance"
              value={performance}
              onPress={(rating) => handleStarPress('performance', rating)}
            />
            <View style={styles.divider} />
            <CategoryRating
              icon="🎨"
              title="Design"
              value={design}
              onPress={(rating) => handleStarPress('design', rating)}
            />
          </View>
        </View>

        {/* Comment Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Additional Feedback (Optional)
          </Text>
          <View style={styles.commentCard}>
            <TextInput
              style={styles.commentInput}
              placeholder="Share your thoughts, suggestions, or report issues..."
              placeholderTextColor={Colors.gray[400]}
              multiline
              numberOfLines={6}
              value={comment}
              onChangeText={setComment}
              textAlignVertical="top"
            />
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
              <Text style={styles.submitButtonText}>Submit Rating</Text>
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
  backIcon: {
    fontSize: 24,
    color: Colors.white,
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
  mainCardEmoji: {
    fontSize: 64,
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
  categoryIcon: {
    fontSize: 18,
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
