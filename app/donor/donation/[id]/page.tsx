'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Package, 
  MapPin, 
  Calendar, 
  Clock, 
  QrCode, 
  Trash2, 
  Share2,
  Download,
  Eye,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-react';
import { Donation } from '@/app/types';
import { donationStorage } from '@/app/lib/donation-storage';
import { formatDate } from '@/app/lib/utils';
import { useAuth } from '@/app/contexts/AuthContext';
import { useNotifications } from '@/app/contexts/NotificationContext';

export default function DonationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDonation = () => {
      try {
        const donationId = params.id as string;
        const allDonations = donationStorage.getAllDonations(user?.id);
        const foundDonation = allDonations.find(d => d.id === donationId);
        
        if (foundDonation) {
          setDonation(foundDonation);
        } else {
          setError('Donation not found');
        }
      } catch (err) {
        setError('Failed to load donation details');
      } finally {
        setIsLoading(false);
      }
    };

    loadDonation();
  }, [params.id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'picked': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending Pickup';
      case 'picked': return 'Picked Up';
      case 'delivered': return 'Delivered';
      case 'expired': return 'Expired';
      default: return 'Unknown';
    }
  };

  const getExpiryStatusColor = (expiry: Date) => {
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'text-red-600 bg-red-50 border-red-200';
    if (diffDays <= 2) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-green-600 bg-green-50 border-green-200';
  };

  const getExpiryStatusText = (expiry: Date) => {
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Expired';
    if (diffDays === 0) return 'Expires Today';
    if (diffDays === 1) return 'Expires Tomorrow';
    return `Expires in ${diffDays} days`;
  };

  const handleDeleteDonation = () => {
    if (!donation) return;
    
    donationStorage.deleteDonation(donation.id, user?.id);
    addNotification({
      type: 'donation',
      title: 'Donation Deleted',
      message: 'Your donation has been successfully deleted.',
      priority: 'medium'
    });
    router.push('/donor/dashboard?tab=donations');
  };

  const handleShareDonation = () => {
    if (!donation) return;
    
    const shareText = `I donated ${donation.quantity} ${donation.unit} of ${donation.foodType} to help reduce food waste! 🍽️ #ZeroFoodHero`;
    
    if (navigator.share) {
      navigator.share({
        title: 'My Food Donation',
        text: shareText,
        url: window.location.href
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(shareText);
      addNotification({
        type: 'achievement',
        title: 'Shared!',
        message: 'Donation details copied to clipboard.',
        priority: 'medium'
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading donation details...</p>
        </div>
      </div>
    );
  }

  if (error || !donation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Donation Not Found</h2>
          <p className="text-gray-600 mb-6">{error || 'The donation you are looking for does not exist.'}</p>
          <button
            onClick={() => router.push('/donor/dashboard')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/donor/dashboard?tab=donations')}
            className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 mb-4 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Donations</span>
          </button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Donation Details</h1>
              <p className="text-gray-600">View and manage your food donation</p>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-500">ID: {donation.id}</span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Donation Image */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-lg overflow-hidden"
            >
              {donation.imageUrl ? (
                <img
                  src={donation.imageUrl}
                  alt={donation.foodType}
                  className="w-full h-96 object-cover"
                />
              ) : (
                <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
                  <Package className="w-16 h-16 text-gray-400" />
                </div>
              )}
            </motion.div>

            {/* Donation Information */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl p-8 shadow-lg"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">{donation.foodType}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Package className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-gray-600">Quantity</p>
                      <p className="font-semibold text-gray-900">{donation.quantity} {donation.unit}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="text-sm text-gray-600">Expiry Date</p>
                      <p className="font-semibold text-gray-900">{formatDate(donation.expiry)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-purple-600" />
                    <div>
                      <p className="text-sm text-gray-600">Created</p>
                      <p className="font-semibold text-gray-900">{formatDate(donation.createdAt)}</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-gray-600">Status</p>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(donation.status)}`}>
                        {getStatusText(donation.status)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <AlertCircle className="w-5 h-5 text-orange-600" />
                    <div>
                      <p className="text-sm text-gray-600">Expiry Status</p>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getExpiryStatusColor(donation.expiry)}`}>
                        {getExpiryStatusText(donation.expiry)}
                      </span>
                    </div>
                  </div>
                  
                  {donation.aiConfidence && (
                    <div className="flex items-center space-x-3">
                      <Info className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="text-sm text-gray-600">AI Confidence</p>
                        <p className="font-semibold text-gray-900">{(donation.aiConfidence * 100).toFixed(1)}%</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Location Information */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl p-8 shadow-lg"
            >
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center space-x-3">
                <MapPin className="w-6 h-6 text-red-600" />
                <span>Pickup Location</span>
              </h3>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-900 font-medium">{donation.location.address || 'Location not specified'}</p>
                {donation.location.lat && donation.location.lng && (
                  <p className="text-sm text-gray-600 mt-1">
                    Coordinates: {donation.location.lat.toFixed(6)}, {donation.location.lng.toFixed(6)}
                  </p>
                )}
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* QR Code */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-2xl p-6 shadow-lg"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
                <QrCode className="w-5 h-5 text-blue-600" />
                <span>QR Code</span>
              </h3>
              
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <QrCode className="w-24 h-24 text-gray-400 mx-auto mb-3" />
                <p className="text-sm text-gray-600 mb-2">Scan to track donation</p>
                <p className="text-xs text-gray-500 font-mono">{donation.id}</p>
              </div>
              
              <button
                onClick={() => window.open(`/scan/${donation.id}`, '_blank')}
                className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                View QR Details
              </button>
            </motion.div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-2xl p-6 shadow-lg"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>
              
              <div className="space-y-3">
                <button
                  onClick={handleShareDonation}
                  className="w-full flex items-center justify-center space-x-2 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Donation</span>
                </button>
                
                <button
                  onClick={() => {
                    // Generate and download donation report
                    const report = `Donation Report\n\nFood: ${donation.foodType}\nQuantity: ${donation.quantity} ${donation.unit}\nStatus: ${getStatusText(donation.status)}\nExpiry: ${formatDate(donation.expiry)}\nCreated: ${formatDate(donation.createdAt)}\nLocation: ${donation.location.address}`;
                    const blob = new Blob([report], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `donation-${donation.id}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="w-full flex items-center justify-center space-x-2 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Report</span>
                </button>
                
                <button
                  onClick={handleDeleteDonation}
                  className="w-full flex items-center justify-center space-x-2 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Donation</span>
                </button>
              </div>
            </motion.div>

            {/* Status Timeline */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white rounded-2xl p-6 shadow-lg"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4">Status Timeline</h3>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Donation Created</p>
                    <p className="text-xs text-gray-600">{formatDate(donation.createdAt)}</p>
                  </div>
                </div>
                
                {donation.status === 'picked' && (
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Picked Up</p>
                      <p className="text-xs text-gray-600">{donation.updatedAt ? formatDate(donation.updatedAt) : 'Recently'}</p>
                    </div>
                  </div>
                )}
                
                {donation.status === 'delivered' && (
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Delivered</p>
                      <p className="text-xs text-gray-600">{donation.updatedAt ? formatDate(donation.updatedAt) : 'Recently'}</p>
                    </div>
                  </div>
                )}
                
                {donation.status === 'expired' && (
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Expired</p>
                      <p className="text-xs text-gray-600">Past expiry date</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
