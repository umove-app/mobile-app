/**
 * UMove Mobile App - Payment Configuration
 * Paystack payment setup
 */

import { getEnv } from './env';

// Paystack Public Key from environment variables
// Get your key from: https://dashboard.paystack.com/
export const PAYSTACK_PUBLIC_KEY = getEnv('EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY');

// Paystack Configuration
export const PAYSTACK_CONFIG = {
  publicKey: PAYSTACK_PUBLIC_KEY,
  currency: 'NGN',
  channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer'],
};

// Test Cards for Paystack (Development Only)
export const TEST_CARDS = {
  SUCCESS: {
    number: '4084084084084081',
    cvv: '408',
    expiryMonth: '12',
    expiryYear: '25',
    pin: '0000',
  },
  DECLINE: {
    number: '5060666666666666666',
    cvv: '123',
    expiryMonth: '12',
    expiryYear: '25',
  },
};
