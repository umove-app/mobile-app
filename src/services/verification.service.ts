/**
 * Driver Verification Service - API client for document and vehicle management
 */

import apiService from './api.service';

// Types
export interface DriverDocument {
    id: string;
    driverId: string;
    documentType: string;
    documentUrl: string;
    documentNumber?: string;
    expiryDate?: string;
    verified: boolean;
    verifiedAt?: string;
    notes?: string;
    createdAt: string;
}

export interface Vehicle {
    id: string;
    driverId: string;
    type: string;
    make: string;
    model: string;
    year: number;
    color: string;
    plateNumber: string;
    capacity: number;
    capacityUnit: string;
    photos: string[];
    registrationDocument?: string;
    insuranceDocument?: string;
    insuranceExpiryDate?: string;
    roadworthinessDocument?: string;
    roadworthinessExpiryDate?: string;
    verified: boolean;
    active: boolean;
    createdAt: string;
}

export interface VerificationStatus {
    hasProfile: boolean;
    kycStatus: string | null;
    verificationStatus?: string;
    documentsCompleted: boolean;
    vehicleCompleted: boolean;
    requiredDocuments: string[];
    submittedDocuments: DriverDocument[];
    vehicles: Vehicle[];
    canGoOnline: boolean;
    rejectionReason: string | null;
}

export interface UploadDocumentRequest {
    documentType: string;
    fileData: string; // Base64 encoded
    documentNumber?: string;
    expiryDate?: string;
    contentType?: string;
}

export interface CreateVehicleRequest {
    type: string;
    make: string;
    model: string;
    year: number;
    color: string;
    plateNumber: string;
    capacity?: number;
    capacityUnit?: string;
    photos?: string[]; // Base64 encoded images
    registrationDocument?: string;
    insuranceDocument?: string;
    insuranceExpiryDate?: string;
    roadworthinessDocument?: string;
    roadworthinessExpiryDate?: string;
}

export const DOCUMENT_TYPES = {
    DRIVERS_LICENSE: 'DRIVERS_LICENSE',
    NATIONAL_ID: 'NATIONAL_ID',
    VEHICLE_REGISTRATION: 'VEHICLE_REGISTRATION',
    VEHICLE_INSURANCE: 'VEHICLE_INSURANCE',
    PASSPORT: 'PASSPORT',
    PROOF_OF_ADDRESS: 'PROOF_OF_ADDRESS',
} as const;

export const REQUIRED_DOCUMENTS = [
    DOCUMENT_TYPES.DRIVERS_LICENSE,
    DOCUMENT_TYPES.NATIONAL_ID,
];

class VerificationService {
    /**
     * Get driver verification status
     */
    async getVerificationStatus(): Promise<VerificationStatus> {
        const response = await apiService.get<VerificationStatus>('/driver/verification-status');
        return response;
    }

    /**
     * Get all driver documents
     */
    async getDocuments(): Promise<DriverDocument[]> {
        const response = await apiService.get<DriverDocument[]>('/driver/documents');
        return response;
    }

    /**
     * Upload a document
     */
    async uploadDocument(data: UploadDocumentRequest): Promise<DriverDocument> {
        const response = await apiService.post<DriverDocument>('/driver/documents', data);
        return response;
    }

    /**
     * Delete a document
     */
    async deleteDocument(id: string): Promise<void> {
        await apiService.delete(`/driver/documents/${id}`);
    }

    /**
     * Get all driver vehicles
     */
    async getVehicles(): Promise<Vehicle[]> {
        const response = await apiService.get<Vehicle[]>('/driver/vehicles');
        return response;
    }

    /**
     * Create a vehicle
     */
    async createVehicle(data: CreateVehicleRequest): Promise<Vehicle> {
        const response = await apiService.post<Vehicle>('/driver/vehicles', data);
        return response;
    }

    /**
     * Update a vehicle
     */
    async updateVehicle(id: string, data: Partial<CreateVehicleRequest>): Promise<Vehicle> {
        const response = await apiService.put<Vehicle>(`/driver/vehicles/${id}`, data);
        return response;
    }

    /**
     * Delete a vehicle
     */
    async deleteVehicle(id: string): Promise<void> {
        await apiService.delete(`/driver/vehicles/${id}`);
    }

    /**
     * Convert image file to base64
     */
    async imageToBase64(uri: string): Promise<string> {
        const response = await fetch(uri);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64data = reader.result as string;
                resolve(base64data);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }
}

export const verificationService = new VerificationService();
export default verificationService;
