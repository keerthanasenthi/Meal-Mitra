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
  AlertCircle,
  Truck
} from 'lucide-react';
import Link from 'next/link';

interface VolunteerRequest {
  id: string;
  donationId: string;
  foodType: string;
  quantity: string;
  unit: string;
  donorName: string;
  donorPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  neederName: string;
  requestTime: string;
  urgency: 'low' | 'medium' | 'high';
  status: 'pending' | 'accepted' | 'completed';
  notes?: string;
}

export default function VolunteerRequestDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [request, setRequest] = useState<VolunteerRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load volunteer request details
    const loadRequestDetails = () => {
      try {
        // In a real app, this would fetch from an API
        // For now, we'll create mock data based on the ID
        const mockRequest: VolunteerRequest = {
          id: params.id as string,
          donationId: `DON_${Math.random().toString(36).substr(2, 9)}`,
          foodType: 'Fresh Vegetables',
          quantity: '5',
          unit: 'kg',
          donorName: 'Arjoon M',
          donorPhone: '+91 98765 43210',
          pickupAddress: '123 Green Street, Mumbai, Maharashtra 400001',
          deliveryAddress: '456 Hope Avenue, Mumbai, Maharashtra 400002',
          neederName: 'Community Kitchen',
          requestTime: new Date().toISOString(),
          urgency: 'high',
          status: 'pending',
          notes: 'Please handle with care. Vegetables are freshly harvested.'
        };

        setRequest(mockRequest);
      } catch (error) {
        console.error('Error loading request details:', error);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      loadRequestDetails();
    }
  }, [params.id]);

  const handleAcceptRequest = () => {
    if (request) {
      // Update request status
      setRequest(prev => prev ? { ...prev, status: 'accepted' } : null);
      
      // In a real app, this would make an API call
      alert('Request accepted! You will receive pickup instructions shortly.');
      
      // Redirect to deliveries page
      router.push('/volunteer/deliveries');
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'accepted':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading request details...</p>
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
          <p className="text-gray-600 mb-6">The volunteer request you're looking for doesn't exist.</p>
          <Link 
            href="/volunteer/hub"
            className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Volunteer Hub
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
                href="/volunteer/hub"
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Volunteer Request Details</h1>
                <p className="text-gray-600">Request ID: {request.id}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getUrgencyColor(request.urgency)}`}>
                {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)} Priority
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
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
              Food Details
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Food Type</label>
                <p className="text-lg text-gray-900">{request.foodType}</p>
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
                  <label className="text-sm font-medium text-gray-500">Special Notes</label>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{request.notes}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Contact Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <User className="w-5 h-5 mr-2 text-blue-600" />
              Contact Information
            </h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Donor</h3>
                <p className="text-gray-700">{request.donorName}</p>
                <div className="flex items-center mt-1 text-gray-600">
                  <Phone className="w-4 h-4 mr-2" />
                  <a href={`tel:${request.donorPhone}`} className="hover:text-green-600">
                    {request.donorPhone}
                  </a>
                </div>
              </div>

              <div>
                <h3 className="font-medium text-gray-900 mb-2">Recipient</h3>
                <p className="text-gray-700">{request.neederName}</p>
              </div>
            </div>
          </motion.div>

          {/* Location Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-purple-600" />
              Pickup & Delivery Locations
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-gray-900 mb-2 flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  Pickup Address
                </h3>
                <p className="text-gray-700 bg-green-50 p-3 rounded-lg">{request.pickupAddress}</p>
              </div>

              <div>
                <h3 className="font-medium text-gray-900 mb-2 flex items-center">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                  Delivery Address
                </h3>
                <p className="text-gray-700 bg-blue-50 p-3 rounded-lg">{request.deliveryAddress}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Action Buttons */}
        {request.status === 'pending' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 flex justify-center space-x-4"
          >
            <button
              onClick={handleAcceptRequest}
              className="inline-flex items-center px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors shadow-lg"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Accept Request
            </button>
            
            <Link
              href="/volunteer/hub"
              className="inline-flex items-center px-6 py-3 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Hub
            </Link>
          </motion.div>
        )}

        {request.status === 'accepted' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 text-center"
          >
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <Truck className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-blue-900 mb-2">Request Accepted!</h3>
              <p className="text-blue-700">You have accepted this volunteer request. Check your deliveries page for pickup instructions.</p>
              <Link
                href="/volunteer/deliveries"
                className="inline-flex items-center mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                View My Deliveries
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
