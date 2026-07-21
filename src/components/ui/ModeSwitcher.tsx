/**
 * UMove Mobile App - Mode Switcher Component
 * Prominent toggle between Customer and Driver modes.
 *
 * Switching mode performs a REAL server-side role change (PATCH /customer/profile)
 * which re-issues auth tokens. While the request is in flight the control is
 * disabled and shows a spinner. On success the new role is reflected in both
 * the auth user and the local mode. On failure the previous mode is preserved
 * and an alert is shown.
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from './Dialog';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAppStore, AppMode } from '../../store/app.store';
import { Colors, Typography, Spacing } from '../../constants/theme';

interface ModeSwitcherProps {
  /** Called after a successful mode switch (e.g. to close the drawer). */
  onSwitched?: (mode: AppMode) => void;
}

export default function ModeSwitcher({ onSwitched }: ModeSwitcherProps) {
  const { mode, switchMode, isSwitchingMode } = useAppStore();
  const slideAnim = React.useRef(new Animated.Value(mode === 'CUSTOMER' ? 0 : 1)).current;
  const [buttonWidth, setButtonWidth] = React.useState(140);

  React.useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: mode === 'CUSTOMER' ? 0 : 1,
      useNativeDriver: false,
      friction: 6,
    }).start();
  }, [mode]);

  const handleSelect = async (target: AppMode) => {
    if (isSwitchingMode || target === mode) {
      return;
    }

    const success = await switchMode(target);

    if (success) {
      // Reset navigation to the home tab so the correct (customer/driver)
      // home screen is shown for the new role and any role-specific stack
      // screens are cleared.
      router.replace('/(tabs)/home');
      onSwitched?.(target);
    } else {
      const error = useAppStore.getState().error;
      showAlert('Unable to switch mode', error || 'Please try again.');
      useAppStore.getState().clearError();
    }
  };

  const handleLayout = (event: any) => {
    const { width } = event.nativeEvent.layout;
    // Calculate half the width minus padding (4px on each side = 8px total).
    const calculatedWidth = (width - 8) / 2;
    setButtonWidth(calculatedWidth);
  };

  const slidePosition = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, buttonWidth],
  });

  return (
    <View
      style={[styles.switchContainer, isSwitchingMode && styles.switchContainerDisabled]}
      onLayout={handleLayout}
      pointerEvents={isSwitchingMode ? 'none' : 'auto'}
    >
      {/* Animated Background Slider */}
      <Animated.View
        style={[
          styles.slider,
          {
            width: buttonWidth,
            transform: [{ translateX: slidePosition }],
          },
        ]}
      >
        <LinearGradient
          colors={[Colors.primary[600], Colors.primary[400]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.sliderGradient}
        />
      </Animated.View>

      {/* Customer Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => handleSelect('CUSTOMER')}
        activeOpacity={0.7}
        disabled={isSwitchingMode}
      >
        {isSwitchingMode && mode !== 'CUSTOMER' ? (
          <ActivityIndicator size="small" color={Colors.primary[600]} />
        ) : (
          <Text
            style={[
              styles.buttonText,
              mode === 'CUSTOMER' && styles.buttonTextActive,
            ]}
          >
            Customer
          </Text>
        )}
      </TouchableOpacity>

      {/* Driver Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => handleSelect('DRIVER')}
        activeOpacity={0.7}
        disabled={isSwitchingMode}
      >
        {isSwitchingMode && mode !== 'DRIVER' ? (
          <ActivityIndicator size="small" color={Colors.primary[600]} />
        ) : (
          <Text
            style={[
              styles.buttonText,
              mode === 'DRIVER' && styles.buttonTextActive,
            ]}
          >
            Driver
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const BUTTON_HEIGHT = 40;
const CONTAINER_PADDING = 4;

const styles = StyleSheet.create({
  switchContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.gray[100],
    borderRadius: (BUTTON_HEIGHT + CONTAINER_PADDING * 2) / 2,
    padding: CONTAINER_PADDING,
    position: 'relative',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  switchContainerDisabled: {
    opacity: 0.85,
  },
  slider: {
    position: 'absolute',
    top: CONTAINER_PADDING,
    left: CONTAINER_PADDING,
    height: BUTTON_HEIGHT,
    borderRadius: BUTTON_HEIGHT / 2,
    overflow: 'hidden',
  },
  sliderGradient: {
    flex: 1,
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  button: {
    flex: 1,
    height: BUTTON_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  buttonText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.gray[600],
  },
  buttonTextActive: {
    color: Colors.white,
    fontWeight: Typography.fontWeights.bold as any,
  },
});
