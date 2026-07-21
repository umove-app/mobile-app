/**
 * Emergency Service - API client for emergency reporting
 */

import apiService from './api.service';

export interface EmergencyType {
    ACCIDENT: 'ACCIDENT';
    VEHICLE_BREAKDOWN: 'VEHICLE_BREAKDOWN';
    MEDICAL: 'MEDICAL';
    SECURITY_THREAT: 'SECURITY_THREAT';
    HARASSMENT: 'HARASSMENT';
    ROBBERY: 'ROBBERY';
    OTHER: 'OTHER';
}

export interface CreateEmergencyRequest {
    type: string;
    description?: string;
    latitude?: number;
    longitude?: number;
    address?: string;
    orderId?: string;
    platform?: string;
}

export interface Emergency {
    id: string;
    type: string;
    status: string;
    description?: string;
    latitude?: number;
    longitude?: number;
    address?: string;
    createdAt: string;
}

class EmergencyService {
    /**
     * Report an emergency
     */
    async reportEmergency(data: CreateEmergencyRequest): Promise<Emergency> {
        const response = await apiService.post<Emergency>('/emergencies', {
            ...data,
            platform: 'android',
        });
        return response;
    }

    /**
     * Get user's emergency history
     */
    async getMyEmergencies(): Promise<Emergency[]> {
        const response = await apiService.get<Emergency[]>('/emergencies/my');
        return response;
    }

    /**
     * Get emergency details
     */
    async getEmergency(id: string): Promise<Emergency> {
        const response = await apiService.get<Emergency>(`/emergencies/${id}`);
        return response;
    }
}

export const emergencyService = new EmergencyService();
export default emergencyService;
