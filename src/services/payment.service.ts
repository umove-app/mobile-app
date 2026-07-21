/**
 * UMove Mobile App - Payment Service
 * Handles Paystack payment integration
 */

import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';
import type { Payment, PaymentStatus } from '../types/api.types';

export interface InitiatePaymentDTO {
  // The backend derives amount, email and currency from the order itself
  // (payment is fully server-routed), so only the orderId is required.
  orderId: string;
  callbackUrl?: string;
}

export interface PaymentResponse {
  payment: Payment;
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface VerifyPaymentResponse {
  payment: Payment;
  status: PaymentStatus;
  amount: number;
  paidAt?: string;
  channel?: string;
  cardType?: string;
  bank?: string;
}

class PaymentService {
  /**
   * Initialize payment with Paystack
   */
  async initiatePayment(data: InitiatePaymentDTO): Promise<PaymentResponse> {
    const response = await apiService.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.INITIATE,
      data
    );
    return response;
  }

  /**
   * Verify payment after Paystack redirect
   */
  async verifyPayment(reference: string): Promise<VerifyPaymentResponse> {
    // Backend verify is POST /payments/verify with { reference } in the body.
    const response = await apiService.post<VerifyPaymentResponse>(
      API_ENDPOINTS.PAYMENTS.VERIFY,
      { reference }
    );
    return response;
  }

  /**
   * Get payment history for current user
   */
  async getPaymentHistory(params?: {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
  }): Promise<{
    payments: Payment[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await apiService.get<{
      payments: Payment[];
      total: number;
      page: number;
      limit: number;
    }>('/payments', { params });
    return response;
  }

  /**
   * Get payment details by ID
   */
  async getPayment(id: string): Promise<Payment> {
    const response = await apiService.get<Payment>(`/payments/${id}`);
    return response;
  }
}

export const paymentService = new PaymentService();
