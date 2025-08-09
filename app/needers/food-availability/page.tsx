'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  Clock, 
  Package, 
  ShoppingCart, 
  CheckCircle,
  AlertCircle,
  Loader2,
  Heart,
  Calendar,
  Search,
  Filter,
  Car,
  Truck,
  X
} from 'lucide-react';
import { Donation } from '@/app/types';
import { LocationService, Location } from '@/app/lib/location-service';
import { formatDate, getExpiryStatusColor, getExpiryStatusText } from '@/app/lib/utils';
import { donationStorage } from '@/app/lib/donation-storage';
import { useAuth } from '@/app/contexts/AuthContext';
import { useNotifications, createOrderPlacedNotification, createDirectPickupNotification, createVolunteerDeliveryRequestNotification } from '@/app/contexts/NotificationContext';

interface DonationWithDistance extends Donation {
  distance?: number;
}

export default function NeedersFoodAvailability() {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [donations, setDonations] = useState<DonationWithDistance[]>([]);
  const [filteredDonations, setFilteredDonations] = useState<DonationWithDistance[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'expiry' | 'created'>('created');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState<DonationWithDistance | null>(null);
  const [pickupMethod, setPickupMethod] = useState<'direct' | 'volunteer'>('direct');
  const [orderStatus, setOrderStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

  useEffect(() => {
    loadDonations();
    initializeLocation();
  }, []);

  useEffect(() => {
    filterAndSortDonations();
  }, [donations, searchTerm, filterType, sortBy, userLocation]);

  const initializeLocation = async () => {
    setLocationLoading(true);
    try {
      const location = await LocationService.getCurrentLocation();
      setUserLocation(location);
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setLocationLoading(false);
    }
  };

  const loadDonations = () => {
    setLoading(true);
    try {
      const allDonations = donationStorage.getAllDonations();
      const availableDonations = allDonations.filter(d => d.status === 'pending');
      setDonations(availableDonations);
    } catch (error) {
      console.error('Error loading donations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortDonations = () => {
    let filtered = donations.filter(donation => {
      const matchesSearch = donation.foodType.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           donation.donorName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filterType === 'all' || donation.foodCategory === filterType;
      return matchesSearch && matchesFilter;
    });

    // Add distance calculation if user location is available
    if (userLocation) {
      filtered = filtered.map(donation => ({
        ...donation,
        distance: LocationService.calculateDistance(
          userLocation.lat,
          userLocation.lng,
          donation.location.lat,
          donation.location.lng
        )
      }));
    }

    // Sort donations
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'distance':
          return (a.distance || 0) - (b.distance || 0);
        case 'expiry':
          return new Date(a.expiry).getTime() - new Date(b.expiry).getTime();
        case 'created':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    setFilteredDonations(filtered);
  };

  const handleDirectOrder = async (donation: DonationWithDistance, method: 'direct' | 'volunteer') => {
    setOrderStatus('processing');
    try {
      // Update donation status
      const updatedDonation = { ...donation, status: 'ordered' as const };
      donationStorage.updateDonation(donation.id, updatedDonation);

      // Create order record
      const order = {
        id: `ORDER-${Date.now()}`,
        donationId: donation.id,
        needersId: user?.id || 'unknown',
        needersName: user?.name || 'Unknown Needer',
        donorId: donation.donorId,
        donorName: donation.donorName,
        foodType: donation.foodType,
        quantity: donation.quantity,
        unit: donation.unit,
        pickupMethod: method,
        status: 'pending',
        createdAt: new Date(),
        deliveryAddress: userLocation?.address || 'Unknown Location',
        totalItems: 1
      };

      // Save order to localStorage
      const existingOrders = JSON.parse(localStorage.getItem('needersOrders') || '[]');
      localStorage.setItem('needersOrders', JSON.stringify([...existingOrders, order]));

      // Send appropriate notifications based on pickup method
      if (method === 'direct') {
        // Notify donor about direct pickup request
        addNotification(createDirectPickupNotification(donation, user?.name || 'Needer'));
      } else {
        // Notify volunteers about delivery request
        addNotification(createVolunteerDeliveryRequestNotification(donation, user?.name || 'Needer'));
      }

      // Notify needer about successful order
      addNotification(createOrderPlacedNotification(order));

      setOrderStatus('success');
      setShowOrderModal(false);
      setSelectedDonation(null);
      loadDonations(); // Refresh donations list

    } catch (error) {
      console.error('Error placing order:', error);
      setOrderStatus('error');
    }
  };

  const openOrderModal = (donation: DonationWithDistance) => {
    setSelectedDonation(donation);
    setShowOrderModal(true);
    setOrderStatus('idle');
  };

  const closeOrderModal = () => {
    setShowOrderModal(false);
    setSelectedDonation(null);
    setOrderStatus('idle');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading available donations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Available Food Donations</h1>
              <p className="text-gray-600">Find and order food donations from local donors</p>
            </div>
            <div className="flex items-center space-x-4">
              {locationLoading && (
                <div className="flex items-center text-blue-600">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm">Getting location...</span>
                </div>
              )}
              {userLocation && (
                <div className="flex items-center text-green-600">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span className="text-sm">Location detected</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search donations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Categories</option>
              <option value="fruits">Fruits</option>
              <option value="vegetables">Vegetables</option>
              <option value="bread">Bread</option>
              <option value="dairy">Dairy</option>
              <option value="meat">Meat</option>
              <option value="canned">Canned</option>
              <option value="other">Other</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'distance' | 'expiry' | 'created')}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="created">Newest First</option>
              <option value="expiry">Expiry Date</option>
              {userLocation && <option value="distance">Distance</option>}
            </select>

            <button
              onClick={initializeLocation}
              disabled={locationLoading}
              className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              <MapPin className="w-4 h-4 mr-2" />
              {locationLoading ? 'Getting Location...' : 'Update Location'}
            </button>
          </div>
        </div>

        {/* Donations List */}
        <div className="space-y-4">
          {filteredDonations.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No donations found</h3>
              <p className="text-gray-600">Try adjusting your search criteria or check back later.</p>
            </div>
          ) : (
            filteredDonations.map((donation) => (
              <motion.div
                key={donation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <Package className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900">{donation.foodType}</h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getExpiryStatusColor(donation.expiry)}`}>
                        {getExpiryStatusText(donation.expiry)}
                      </span>
                      {donation.condition && (
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          donation.condition === 'fresh' ? 'bg-green-100 text-green-800' :
                          donation.condition === 'maybe_spoiled' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {donation.condition}
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div className="space-y-2">
                        <p><strong>Quantity:</strong> {donation.quantity} {donation.unit}</p>
                        <p><strong>Donor:</strong> {donation.donorName}</p>
                        <p><strong>Category:</strong> {donation.foodCategory}</p>
                      </div>
                      <div className="space-y-2">
                        <p><strong>Expires:</strong> {formatDate(donation.expiry)}</p>
                        <p><strong>Posted:</strong> {formatDate(donation.createdAt)}</p>
                        {donation.distance && (
                          <p><strong>Distance:</strong> {donation.distance.toFixed(1)} km</p>
                        )}
                      </div>
                    </div>

                    {donation.description && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-md">
                        <p className="text-sm text-gray-700">{donation.description}</p>
                      </div>
                    )}

                    <div className="mt-3 flex items-center text-sm text-gray-600">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{donation.location.address}</span>
                    </div>
                  </div>

                  <div className="ml-6">
                    <button
                      onClick={() => openOrderModal(donation)}
                      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center"
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Order Now
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Order Modal */}
        {showOrderModal && selectedDonation && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-xl p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Order Food Donation</h3>
                <button
                  onClick={closeOrderModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-6">
                <h4 className="font-medium text-gray-900 mb-2">{selectedDonation.foodType}</h4>
                <p className="text-sm text-gray-600">
                  {selectedDonation.quantity} {selectedDonation.unit} from {selectedDonation.donorName}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Expires: {formatDate(selectedDonation.expiry)}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Choose pickup method:
                </label>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="direct"
                      checked={pickupMethod === 'direct'}
                      onChange={(e) => setPickupMethod(e.target.value as 'direct' | 'volunteer')}
                      className="mr-3"
                    />
                    <Car className="w-4 h-4 mr-2 text-blue-600" />
                    <div>
                      <span className="font-medium">Direct Pickup</span>
                      <p className="text-sm text-gray-600">I'll pick up the food directly from the donor</p>
                    </div>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="volunteer"
                      checked={pickupMethod === 'volunteer'}
                      onChange={(e) => setPickupMethod(e.target.value as 'direct' | 'volunteer')}
                      className="mr-3"
                    />
                    <Truck className="w-4 h-4 mr-2 text-green-600" />
                    <div>
                      <span className="font-medium">Volunteer Delivery</span>
                      <p className="text-sm text-gray-600">Request a volunteer to deliver the food to me</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={closeOrderModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDirectOrder(selectedDonation, pickupMethod)}
                  disabled={orderStatus === 'processing'}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {orderStatus === 'processing' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Placing Order...
                    </>
                  ) : (
                    'Place Order'
                  )}
                </button>
              </div>

              {orderStatus === 'success' && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                    <span className="text-sm text-green-800">Order placed successfully!</span>
                  </div>
                </div>
              )}

              {orderStatus === 'error' && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center">
                    <AlertCircle className="w-4 h-4 text-red-600 mr-2" />
                    <span className="text-sm text-red-800">Failed to place order. Please try again.</span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
