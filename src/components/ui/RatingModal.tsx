/**
 * UMove Mobile App - Rating Modal
 *
 * Shown after a ride/delivery is completed so the customer can rate their
 * experience (1-5 stars + optional comment). Submits to the app-rating API.
 */

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { appRatingService } from '../../services/app-rating.service';
import { showAlert } from './Dialog';

interface RatingModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
  title?: string;
  subtitle?: string;
}

export default function RatingModal({
  visible,
  onClose,
  onSubmitted,
  title = 'Rate your experience',
  subtitle = 'How was your trip with UMove?',
}: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setRating(0);
    setComment('');
    setSubmitting(false);
  };

  const handleSubmit = async () => {
    if (rating < 1) {
      showAlert('Select a rating', 'Please tap a star to rate your experience.');
      return;
    }
    setSubmitting(true);
    try {
      await appRatingService.submitRating({
        rating,
        comment: comment.trim() || undefined,
      });
      reset();
      onSubmitted?.();
      onClose();
    } catch (error: any) {
      console.error('Submit rating error:', error);
      showAlert('Error', error?.message || 'Failed to submit your rating. Please try again.');
      setSubmitting(false);
    }
  };

  const handleSkip = () => {
    reset();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleSkip} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <TouchableOpacity
                key={value}
                onPress={() => setRating(value)}
                activeOpacity={0.7}
                style={styles.starButton}
              >
                <Text style={[styles.star, value <= rating && styles.starFilled]}>
                  {value <= rating ? '★' : '☆'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Add a comment (optional)"
            placeholderTextColor={Colors.gray[400]}
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={3}
            maxLength={500}
            editable={!submitting}
          />

          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <Text style={styles.submitText}>Submit Rating</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleSkip} disabled={submitting} style={styles.skipButton}>
            <Text style={styles.skipText}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  title: {
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Typography.fontSize.base,
    color: Colors.gray[600],
    textAlign: 'center',
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  starsRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  starButton: {
    paddingHorizontal: Spacing.xs,
  },
  star: {
    fontSize: 40,
    color: Colors.gray[300],
  },
  starFilled: {
    color: '#FBBF24',
  },
  input: {
    width: '100%',
    minHeight: 72,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: Typography.fontSize.base,
    color: Colors.gray[900],
    textAlignVertical: 'top',
    marginBottom: Spacing.lg,
  },
  submitButton: {
    width: '100%',
    backgroundColor: Colors.primary[600],
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitText: {
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
  skipButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  skipText: {
    fontSize: Typography.fontSize.sm,
    color: Colors.gray[500],
  },
});
