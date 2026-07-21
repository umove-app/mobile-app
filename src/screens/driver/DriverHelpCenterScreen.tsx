/**
 * UMove Mobile App - Driver Help Center Screen
 * Self-service help resources and FAQs for drivers
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

type TopicItem = {
  title: string;
  description: string;
};

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'orders',
    question: 'How do I receive orders?',
    answer:
      'Go online from the home screen to start receiving order requests. Accept orders that match your preferences and location.',
  },
  {
    id: 'earnings',
    question: 'How do I track my earnings?',
    answer:
      'View your earnings dashboard from the menu. You can see daily, weekly, and monthly summaries of your completed trips.',
  },
  {
    id: 'navigation',
    question: 'How do I navigate to pickup/dropoff?',
    answer:
      'Tap the Navigate button on any active order to open directions in Google Maps or your default navigation app.',
  },
  {
    id: 'cancellation',
    question: 'What happens if I cancel an order?',
    answer:
      'Frequent cancellations may affect your rating. Only cancel if absolutely necessary, and provide a reason to help us improve.',
  },
];

const TOPIC_ITEMS: TopicItem[] = [
  { title: 'Account', description: 'Profile, documents, and verification.' },
  { title: 'Earnings', description: 'Payments, withdrawals, and history.' },
  { title: 'Orders', description: 'Accepting, completing, and issues.' },
  { title: 'Vehicle', description: 'Registration and requirements.' },
];

export default function DriverHelpCenterScreen() {
  const [openFaqId, setOpenFaqId] = React.useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const toggleFaq = (id: string) => {
    setOpenFaqId((current) => (current === id ? null : id));
  };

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
        <Text style={styles.headerTitle}>Driver Help Center</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroSubtitle}>
            Find answers to common driver questions or reach our support team for assistance.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity
            style={[styles.actionCard, styles.actionCardSpacing]}
            onPress={() => router.push('/driver/contact')}
            activeOpacity={0.85}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>@</Text>
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionTitle}>Contact Support</Text>
              <Text style={styles.actionSubtitle}>
                Message our driver support team for help.
              </Text>
            </View>
            <Text style={styles.actionArrow}>{'>'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/driver/earnings')}
            activeOpacity={0.85}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>$</Text>
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionTitle}>Earnings</Text>
              <Text style={styles.actionSubtitle}>View your earnings and payment history.</Text>
            </View>
            <Text style={styles.actionArrow}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driver Topics</Text>
          <View style={styles.topicGrid}>
            {TOPIC_ITEMS.map((topic) => (
              <View key={topic.title} style={styles.topicCard}>
                <Text style={styles.topicTitle}>{topic.title}</Text>
                <Text style={styles.topicDescription}>{topic.description}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driver FAQs</Text>
          {FAQ_ITEMS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <TouchableOpacity
                key={faq.id}
                style={[styles.faqCard, isOpen && styles.faqCardOpen]}
                onPress={() => toggleFaq(faq.id)}
                activeOpacity={0.85}
              >
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQuestion}>{faq.question}</Text>
                  <Text style={styles.faqToggle}>{isOpen ? '-' : '+'}</Text>
                </View>
                {isOpen && <Text style={styles.faqAnswer}>{faq.answer}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.section}>
          <View style={styles.infoBanner}>
            <Text style={styles.infoTitle}>Need more help?</Text>
            <Text style={styles.infoText}>
              Our driver support team is available to assist you with any issues.
            </Text>
            <TouchableOpacity
              style={styles.infoButton}
              onPress={() => router.push('/driver/contact')}
              activeOpacity={0.85}
            >
              <Text style={styles.infoButtonText}>Contact Support</Text>
            </TouchableOpacity>
          </View>
        </View>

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
  heroCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: 16,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heroTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  heroSubtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
    lineHeight: 20,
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
  actionCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  actionCardSpacing: {
    marginBottom: Spacing.md,
  },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionIconText: {
    fontSize: 18,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[700],
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    lineHeight: 18,
  },
  actionArrow: {
    fontSize: 28,
    color: Colors.gray[300],
    fontWeight: '300',
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginHorizontal: Spacing.lg,
  },
  topicCard: {
    width: '47%',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  topicTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  topicDescription: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    lineHeight: 18,
  },
  faqCard: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  faqCardOpen: {
    borderWidth: 1,
    borderColor: Colors.primary[100],
    backgroundColor: Colors.primary[50],
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  faqQuestion: {
    flex: 1,
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginRight: Spacing.sm,
  },
  faqToggle: {
    fontSize: Typography.fontSizes.lg,
    color: Colors.primary[600],
  },
  faqAnswer: {
    marginTop: Spacing.sm,
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    lineHeight: 20,
  },
  infoBanner: {
    backgroundColor: Colors.primary[50],
    marginHorizontal: Spacing.lg,
    borderRadius: 16,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },
  infoTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[700],
    marginBottom: Spacing.xs,
  },
  infoText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary[700],
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  infoButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    backgroundColor: Colors.primary[600],
  },
  infoButtonText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
  footerSpacing: {
    height: Spacing.xxl,
  },
});
