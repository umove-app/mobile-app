/**
 * UMove Mobile App - Schedule Picker Modal
 *
 * A pure-JS date & time picker (no native module) so scheduling works in any
 * runtime, including Expo Go. Lets the user pick a future date and time.
 */

import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

interface SchedulePickerModalProps {
  visible: boolean;
  value: Date;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  /** Earliest selectable date/time (defaults to now). */
  minimumDate?: Date;
  /** How many days ahead can be scheduled (default 14). */
  daysAhead?: number;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 15, 30, 45];

export default function SchedulePickerModal({
  visible,
  value,
  onClose,
  onConfirm,
  minimumDate,
  daysAhead = 14,
}: SchedulePickerModalProps) {
  const min = minimumDate ?? new Date();

  const [selectedDay, setSelectedDay] = useState<Date>(value);
  const [hour, setHour] = useState<number>(value.getHours());
  const [minute, setMinute] = useState<number>(
    MINUTES.reduce((prev, m) => (Math.abs(m - value.getMinutes()) < Math.abs(prev - value.getMinutes()) ? m : prev), 0),
  );

  // Build the list of selectable days (today .. today + daysAhead).
  const days = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    return Array.from({ length: daysAhead + 1 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return d;
    });
  }, [daysAhead]);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const buildDate = (day: Date, h: number, m: number) => {
    const d = new Date(day);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const candidate = buildDate(selectedDay, hour, minute);
  const isPast = candidate.getTime() < min.getTime();

  const formatDay = (d: Date) => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (isSameDay(d, today)) return 'Today';
    if (isSameDay(d, tomorrow)) return 'Tomorrow';
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleConfirm = () => {
    if (isPast) return;
    onConfirm(candidate);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Schedule your trip</Text>

          {/* Day selector */}
          <Text style={styles.sectionLabel}>Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayRow}>
            {days.map((d) => {
              const active = isSameDay(d, selectedDay);
              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  style={[styles.dayChip, active && styles.dayChipActive]}
                  onPress={() => setSelectedDay(d)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                    {formatDay(d)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Time selector */}
          <Text style={styles.sectionLabel}>Time</Text>
          <View style={styles.timeRow}>
            <ScrollView style={styles.timeCol} showsVerticalScrollIndicator={false}>
              {HOURS.map((h) => (
                <TouchableOpacity
                  key={h}
                  style={[styles.timeCell, hour === h && styles.timeCellActive]}
                  onPress={() => setHour(h)}
                >
                  <Text style={[styles.timeCellText, hour === h && styles.timeCellTextActive]}>
                    {h.toString().padStart(2, '0')}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.timeColon}>:</Text>
            <ScrollView style={styles.timeCol} showsVerticalScrollIndicator={false}>
              {MINUTES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.timeCell, minute === m && styles.timeCellActive]}
                  onPress={() => setMinute(m)}
                >
                  <Text style={[styles.timeCellText, minute === m && styles.timeCellTextActive]}>
                    {m.toString().padStart(2, '0')}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <Text style={styles.preview}>
            {candidate.toLocaleString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
          {isPast && <Text style={styles.error}>Please pick a future time.</Text>}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmButton, isPast && styles.confirmDisabled]}
              onPress={handleConfirm}
              disabled={isPast}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmText}>Set Time</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray[300],
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[600],
    marginBottom: Spacing.sm,
  },
  dayRow: {
    flexGrow: 0,
    marginBottom: Spacing.lg,
  },
  dayChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray[100],
    marginRight: Spacing.sm,
  },
  dayChipActive: {
    backgroundColor: Colors.primary[600],
  },
  dayChipText: {
    fontSize: Typography.fontSize.sm,
    color: Colors.gray[700],
    fontWeight: Typography.fontWeights.medium as any,
  },
  dayChipTextActive: {
    color: Colors.white,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 140,
    marginBottom: Spacing.md,
  },
  timeCol: {
    width: 72,
  },
  timeColon: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[400],
    marginHorizontal: Spacing.sm,
  },
  timeCell: {
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  timeCellActive: {
    backgroundColor: Colors.primary[50],
  },
  timeCellText: {
    fontSize: Typography.fontSize.lg,
    color: Colors.gray[500],
  },
  timeCellTextActive: {
    color: Colors.primary[700],
    fontWeight: Typography.fontWeights.bold as any,
  },
  preview: {
    textAlign: 'center',
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[900],
    marginTop: Spacing.sm,
  },
  error: {
    textAlign: 'center',
    color: Colors.danger[600],
    fontSize: Typography.fontSize.sm,
    marginTop: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
  },
  cancelText: {
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[700],
  },
  confirmButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary[600],
    alignItems: 'center',
  },
  confirmDisabled: {
    opacity: 0.5,
  },
  confirmText: {
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.white,
  },
});
