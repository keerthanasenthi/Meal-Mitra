'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  Package, 
  User, 
  Phone, 
  CheckCircle,
  XCircle,
  AlertCircle,
  Car,
  Calendar
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/app/contexts/AuthContext';
import { useNotifications } from '@/app/contexts/NotificationContext';
import { donationStorage } from '@/app/lib/donation-storage';

interface PickupRequest {
  id: string;
  donationId: string;
  donationTitle: string;
  foodType: string;
  quantity: string;
  unit: string;
  neederName: string;
  neederPhone?: string;
  requestTime: string;
  pickupAddress: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  notes?: string;
  urgency: 'low' | 'medium' | 'high';
}

export default function DirectPickupRequestPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [request, setRequest] = useState<PickupRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load pickup request details
    const loadRequestDetails = () => {
      try {
        const requestId = params.id as string;
        
        // In a real app, this would fetch from an API
        // For now, we'll create mock data based on the donation
        const donations = donationStorage.getAllDonations(user?.id);
        const donation = donations.find(d => d.id.includes(requestId.slice(-6))); // Match last 6 chars
        
        if (donation) {
          const mockRequest: PickupRequest = {
            id: requestId,
            donationId: donation.id,
            donationTitle: `${donation.quantity} ${donation.unit} ${donation.foodType}`,
            foodType: donation.foodType,
            quantity: donation.quantity.toString(),
            unit: donation.unit,
            neederName: 'Sanmi GS', // From the notification
            neederPhone: '+91 98765 43210',
            requestTime: new Date().toISOString(),
            pickupAddress: donation.location.address,
            status: 'pending',
            urgency: 'high',
            notes: 'I would like to pick up this donation directly. I can come at your convenient time.'
          };
          
          setRequest(mockRequest);
        } else {
          // Create a fallback request if no donation found
          const mockRequest: PickupRequest = {
            id: requestId,
            donationId: 'unknown',
            donationTitle: 'Fresh Vegetables',
            foodType: 'fresh-vegetables',
            quantity: '4',
            unit: 'kg',
            neederName: 'Sanmi GS',
            neederPhone: '+91 98765 43210',
            requestTime: new Date().toISOString(),
            pickupAddress: '123 Main Street, Mumbai, Maharashtra 400001',
            status: 'pending',
            urgency: 'high',
            notes: 'I would like to pick up this donation directly. I can come at your convenient time.'
          };
          
          setRequest(mockRequest);
        }
      } catch (error) {
        console.error('Error loading request details:', error);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      loadRequestDetails();
    }
  }, [params.id, user?.id]);

  const handleAcceptRequest = () => {
    if (request) {
      setRequest(prev => prev ? { ...prev, status: 'accepted' } : null);
      
      addNotification({
        type: 'pickup_request',
        title: 'Pickup Request Accepted! ✅',
        message: `You have accepted ${request.neederName}'s direct pickup request for ${request.foodType}.`,
        priority: 'medium'
      });
      
      // In a real app, this would make an API call to notify the needer
      setTimeout(() => {
        router.push('/donor/dashboard?tab=donations');
      }, 2000);
    }
  };

  const handleDeclineRequest = () => {
    if (request) {
      setRequest(prev => prev ? { ...prev, status: 'declined' } : null);
      
      addNotification({
        type: 'pickup_request',
        title: 'Pickup Request Declined',
        message: `You have declined ${request.neederName}'s direct pickup request.`,
        priority: 'low'
      });
      
      setTimeout(() => {
        router.push('/donor/dashboard?tab=donations');
      }, 2000);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'declined':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading pickup request...</p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Request Not Found</h2>
          <p className="text-gray-600 mb-6">The pickup request you're looking for doesn't exist.</p>
          <Link 
            href="/donor/dashboard"
            className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link 
                href="/donor/dashboard"
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Direct Pickup Request</h1>
                <p className="text-gray-600">Request ID: {request.id.slice(-8)}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getUrgencyColor(request.urgency)}`}>
                {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)} Priority
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(request.status)}`}>
                {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Request Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <Package className="w-5 h-5 mr-2 text-green-600" />
              Donation Details
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Food Item</label>
                <p className="text-lg text-gray-900">{request.foodType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Quantity</label>
                  <p className="text-lg text-gray-900">{request.quantity} {request.unit}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Request Time</label>
                  <p className="text-lg text-gray-900">{new Date(request.requestTime).toLocaleString()}</p>
                </div>
              </div>

              {request.notes && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Needer's Message</label>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{request.notes}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Needer Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <User className="w-5 h-5 mr-2 text-blue-600" />
              Needer Information
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Name</label>
                <p className="text-lg text-gray-900">{request.neederName}</p>
              </div>

              {request.neederPhone && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Contact</label>
                  <div className="flex items-center mt-1">
                    <Phone className="w-4 h-4 mr-2 text-gray-400" />
                    <a href={`tel:${request.neederPhone}`} className="text-blue-600 hover:text-blue-800">
                      {request.neederPhone}
                    </a>
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500">Pickup Address</label>
                <div className="flex items-start mt-1">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400 mt-0.5" />
                  <p className="text-gray-900">{request.pickupAddress}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Action Buttons */}
        {request.status === 'pending' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 flex justify-center space-x-4"
          >
            <button
              onClick={handleAcceptRequest}
              className="inline-flex items-center px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors shadow-lg"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Accept Direct Pickup
            </button>
            
            <button
              onClick={handleDeclineRequest}
              className="inline-flex items-center px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
            >
              <XCircle className="w-5 h-5 mr-2" />
              Decline Request
            </button>
          </motion.div>
        )}

        {/* Status Messages */}
        {request.status === 'accepted' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 text-center"
          >
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-green-900 mb-2">Request Accepted!</h3>
              <p className="text-green-700">You have accepted the direct pickup request. The needer will be notified and can coordinate pickup time with you.</p>
            </div>
          </motion.div>
        )}

        {request.status === 'declined' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 text-center"
          >
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <XCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-red-900 mb-2">Request Declined</h3>
              <p className="text-red-700">You have declined the direct pickup request. The needer will be notified and may request volunteer delivery instead.</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
