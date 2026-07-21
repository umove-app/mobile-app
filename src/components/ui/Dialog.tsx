/**
 * UMove Mobile App - Themed Dialog
 *
 * A branded replacement for React Native's default Alert. Mount <DialogProvider>
 * once near the app root; then call the imperative `showAlert(...)` from anywhere
 * (no hook required) with the SAME signature as Alert.alert:
 *
 *   showAlert('Title', 'Message', [
 *     { text: 'Cancel', style: 'cancel' },
 *     { text: 'Delete', style: 'destructive', onPress: () => ... },
 *   ]);
 *
 * If no buttons are provided, a single "OK" button is shown.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

export type DialogButtonStyle = 'default' | 'cancel' | 'destructive';

export interface DialogButton {
  text: string;
  onPress?: () => void;
  style?: DialogButtonStyle;
}

export interface DialogOptions {
  title?: string;
  message?: string;
  buttons?: DialogButton[];
  /** Dismiss when tapping the backdrop (defaults to true only for single-button dialogs). */
  dismissable?: boolean;
}

type ShowFn = (options: DialogOptions) => void;

const DialogContext = createContext<ShowFn | null>(null);

// Module-level bridge so non-React code (services, utils) can trigger dialogs
// without a hook. Set by the provider on mount.
let imperativeShow: ShowFn | null = null;
const pending: DialogOptions[] = [];

/**
 * Imperative API mirroring showAlert(title, message, buttons).
 */
export const showAlert = (
  title?: string,
  message?: string,
  buttons?: DialogButton[],
  options?: { dismissable?: boolean },
): void => {
  const opts: DialogOptions = {
    title,
    message,
    buttons,
    dismissable: options?.dismissable,
  };
  if (imperativeShow) {
    imperativeShow(opts);
  } else {
    // Provider not mounted yet — queue and flush on mount.
    pending.push(opts);
  }
};

/** Convenience confirm helper. */
export const showConfirm = (
  title: string,
  message: string,
  onConfirm: () => void,
  opts?: { confirmText?: string; cancelText?: string; destructive?: boolean },
): void => {
  showAlert(title, message, [
    { text: opts?.cancelText ?? 'Cancel', style: 'cancel' },
    {
      text: opts?.confirmText ?? 'Confirm',
      style: opts?.destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
};

export const useDialog = (): ShowFn => {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return ctx;
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [options, setOptions] = useState<DialogOptions | null>(null);
  const [visible, setVisible] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  const animateIn = useCallback(() => {
    opacity.setValue(0);
    scale.setValue(0.9);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  const show = useCallback<ShowFn>(
    (opts) => {
      setOptions(opts);
      setVisible(true);
    },
    [],
  );

  useEffect(() => {
    imperativeShow = show;
    // Flush any dialogs requested before the provider mounted.
    if (pending.length > 0) {
      const next = pending.shift();
      if (next) show(next);
    }
    return () => {
      if (imperativeShow === show) {
        imperativeShow = null;
      }
    };
  }, [show]);

  useEffect(() => {
    if (visible) {
      animateIn();
    }
  }, [visible, animateIn]);

  const dismiss = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 120,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      setOptions(null);
    });
  }, [opacity]);

  const handlePress = (button: DialogButton) => {
    dismiss();
    // Defer the callback until after the dialog starts closing for a smooth feel.
    setTimeout(() => button.onPress?.(), 60);
  };

  const buttons: DialogButton[] =
    options?.buttons && options.buttons.length > 0
      ? options.buttons
      : [{ text: 'OK', style: 'default' }];

  // Backdrop dismiss: only when explicitly allowed, or for a single-button dialog.
  const backdropDismissable =
    options?.dismissable ?? buttons.length <= 1;

  // Lay buttons out in a row for 2 buttons; stacked for 3+.
  const stacked = buttons.length > 2;

  return (
    <DialogContext.Provider value={show}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={() => (backdropDismissable ? dismiss() : undefined)}
        statusBarTranslucent
      >
        <Animated.View style={[styles.backdrop, { opacity }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => (backdropDismissable ? dismiss() : undefined)}
          />
          <Animated.View
            style={[styles.card, { transform: [{ scale }] }]}
          >
            {!!options?.title && <Text style={styles.title}>{options.title}</Text>}
            {!!options?.message && <Text style={styles.message}>{options.message}</Text>}

            <View style={[styles.buttonRow, stacked && styles.buttonColumn]}>
              {buttons.map((button, index) => {
                const isDestructive = button.style === 'destructive';
                const isCancel = button.style === 'cancel';
                return (
                  <TouchableOpacity
                    key={`${button.text}-${index}`}
                    style={[
                      styles.button,
                      stacked && styles.buttonStacked,
                      isCancel && styles.buttonCancel,
                      isDestructive && styles.buttonDestructive,
                      !isCancel && !isDestructive && styles.buttonDefault,
                    ]}
                    onPress={() => handlePress(button)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        isCancel && styles.buttonTextCancel,
                        isDestructive && styles.buttonTextDestructive,
                        !isCancel && !isDestructive && styles.buttonTextDefault,
                      ]}
                    >
                      {button.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </DialogContext.Provider>
  );
};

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
    maxWidth: 360,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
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
    marginBottom: Spacing.sm,
  },
  message: {
    fontSize: Typography.fontSize.base,
    color: Colors.gray[600],
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  buttonColumn: {
    flexDirection: 'column-reverse',
  },
  button: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonStacked: {
    flex: undefined as any,
    width: '100%',
  },
  buttonDefault: {
    backgroundColor: Colors.primary[600],
  },
  buttonCancel: {
    backgroundColor: Colors.gray[100],
  },
  buttonDestructive: {
    backgroundColor: Colors.danger[600],
  },
  buttonText: {
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeights.semibold as any,
  },
  buttonTextDefault: {
    color: Colors.white,
  },
  buttonTextCancel: {
    color: Colors.gray[700],
  },
  buttonTextDestructive: {
    color: Colors.white,
  },
});

export default DialogProvider;
