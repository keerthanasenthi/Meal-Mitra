import { Donation } from '@/app/types';
import { generateQRCode } from './utils';

class DonationStorageService {
  private readonly STORAGE_KEY = 'zeroFoodHero_donations';

  // Get user-specific storage key
  private getUserStorageKey(userId?: string): string {
    if (!userId) return this.STORAGE_KEY; // Fallback for anonymous users
    return `${this.STORAGE_KEY}_${userId}`;
  }

  // Get all stored donations for a specific user
  private getStoredDonations(userId?: string): Donation[] {
    if (typeof window === 'undefined') return [];
    
    try {
      const storageKey = this.getUserStorageKey(userId);
      const stored = localStorage.getItem(storageKey);
      if (!stored) return [];
      
      const donations = JSON.parse(stored);
      // Convert date strings back to Date objects
      return donations.map((donation: any) => {
        const createdAt = new Date(donation.createdAt);
        const updatedAt = new Date(donation.updatedAt);
        const expiry = new Date(donation.expiry);
        
        // Validate dates and provide fallbacks for invalid dates
        return {
          ...donation,
          createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
          updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt,
          expiry: isNaN(expiry.getTime()) ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : expiry // Default to 7 days from now
        };
      });
    } catch (error) {
      console.error('Error parsing stored donations:', error);
      return [];
    }
  }

  // Save all donations to storage for a specific user
  private saveDonations(donations: Donation[], userId?: string): void {
    if (typeof window === 'undefined') return;
    const storageKey = this.getUserStorageKey(userId);
    localStorage.setItem(storageKey, JSON.stringify(donations));
  }

  // Get all donations for a specific user
  public getAllDonations(userId?: string): Donation[] {
    return this.getStoredDonations(userId);
  }

  // Get donations by status for a specific user
  public getDonationsByStatus(status: string, userId?: string): Donation[] {
    const donations = this.getStoredDonations(userId);
    return donations.filter(donation => donation.status === status);
  }

  // Get donations by donor ID
  public getDonationsByDonor(donorId: string, userId?: string): Donation[] {
    const donations = this.getStoredDonations(userId);
    return donations.filter(donation => donation.donorId === donorId);
  }

  // Add a new donation for a specific user
  public addDonation(donation: Donation, userId?: string): void {
    const donations = this.getStoredDonations(userId);
    donations.unshift(donation); // Add to beginning of array
    this.saveDonations(donations, userId);
  }

  // Update a donation for a specific user
  public updateDonation(donationId: string, updates: Partial<Donation>, userId?: string): void {
    const donations = this.getStoredDonations(userId);
    const index = donations.findIndex(d => d.id === donationId);
    
    if (index !== -1) {
      donations[index] = {
        ...donations[index],
        ...updates,
        updatedAt: new Date()
      };
      this.saveDonations(donations, userId);
    }
  }

  // Delete a donation for a specific user
  public deleteDonation(donationId: string, userId?: string): void {
    const donations = this.getStoredDonations(userId);
    const filteredDonations = donations.filter(d => d.id !== donationId);
    this.saveDonations(filteredDonations, userId);
  }

  // Get donation by ID for a specific user
  public getDonationById(donationId: string, userId?: string): Donation | null {
    const donations = this.getStoredDonations(userId);
    return donations.find(d => d.id === donationId) || null;
  }

  // Get nearby donations (within specified radius in km) for a specific user
  public getNearbyDonations(lat: number, lng: number, radiusKm: number = 10, userId?: string): Donation[] {
    const donations = this.getStoredDonations(userId);
    
    return donations
      .map(donation => ({
        ...donation,
        distance: this.calculateDistance(lat, lng, donation.location.lat, donation.location.lng)
      }))
      .filter(donation => donation.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);
  }

  // Calculate distance between two points using Haversine formula
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLng = this.deg2rad(lng2 - lng1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  // Clear all donations for a specific user (for testing/reset)
  public clearAllDonations(userId?: string): void {
    if (typeof window === 'undefined') return;
    const storageKey = this.getUserStorageKey(userId);
    localStorage.removeItem(storageKey);
  }

  // Update QR codes for existing donations (migration function)
  public updateQRCodes(): void {
    if (typeof window === 'undefined') return;
    
    const donations = this.getStoredDonations();
    let updated = false;
    
    donations.forEach(donation => {
      // Check if QR code is in old JSON format
      if (donation.qrCode && donation.qrCode.includes('"title"')) {
        // Update to new URL format
        donation.qrCode = generateQRCode(donation.id);
        updated = true;
      }
    });
    
    if (updated) {
      this.saveDonations(donations);
      console.log('Updated QR codes for existing donations');
    }
  }
}

// Export singleton instance
export const donationStorage = new DonationStorageService(); 