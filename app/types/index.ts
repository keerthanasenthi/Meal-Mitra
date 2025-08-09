export type UserRole = 'donor' | 'volunteer' | 'needer';

export type DonationStatus = 'pending' | 'picked' | 'delivered' | 'expired' | 'ordered';

export type FoodCategory = 
  | 'bread' 
  | 'fruits' 
  | 'vegetables' 
  | 'dairy' 
  | 'meat' 
  | 'canned' 
  | 'baked' 
  | 'other';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  address?: string;
  createdAt: Date;
  profileImage?: string;
}

export interface Donation {
  id: string;
  foodType: string;
  foodCategory: FoodCategory;
  quantity: number;
  unit: string;
  expiry: Date;
  status: DonationStatus;
  donorId: string;
  donorName: string;
  volunteerId?: string;
  needersId?: string;
  needersName?: string;
  imageUrl?: string;
  description?: string;
  condition?: 'fresh' | 'maybe_spoiled' | 'spoiled';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  createdAt: Date;
  updatedAt: Date;
  qrCode?: string;
  aiConfidence?: number;
}

export interface Needers {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  capacity: number;
  currentInventory: number;
  createdAt: Date;
}

export interface Volunteer {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  currentLocation?: {
    lat: number;
    lng: number;
  };
  isAvailable: boolean;
  completedMissions: number;
  totalDistance: number;
  rating: number;
  createdAt: Date;
}

export interface Mission {
  id: string;
  donationId: string;
  volunteerId?: string;
  status: 'available' | 'claimed' | 'in_progress' | 'completed';
  pickupLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  deliveryLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  estimatedPickupTime?: Date;
  estimatedDeliveryTime?: Date;
  actualPickupTime?: Date;
  actualDeliveryTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ImpactStats {
  totalFoodSaved: number;
  totalDonations: number;
  activeVolunteers: number;
  partnerNeeders: number;
  mealsProvided: number;
  carbonFootprintReduced: number;
}

export interface AIPrediction {
  className: string;
  probability: number;
  condition?: 'fresh' | 'maybe_spoiled' | 'spoiled';
}

export interface MapPin {
  id: string;
  type: 'donation' | 'needer' | 'volunteer';
  position: {
    lat: number;
    lng: number;
  };
  title: string;
  description: string;
  status?: DonationStatus;
} 