'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Bell, 
  Package, 
  Users, 
  TrendingUp, 
  FileText, 
  Download,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  Plus,
  Filter,
  Search
} from 'lucide-react';
import { Donation, Needers, ImpactStats } from '@/app/types';
import { formatDate, formatDateTime, getStatusColor } from '@/app/lib/utils';
import jsPDF from 'jspdf';
import { useAuth } from '@/app/contexts/AuthContext';
import { useRouter } from 'next/navigation';

// Mock data for demonstration
const mockDonations: Donation[] = [
  {
    id: '1',
    foodType: 'Fresh Bread',
    foodCategory: 'bread',
    quantity: 5,
    unit: 'loaf',
    expiry: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    status: 'pending',
    donorId: 'donor-1',
    donorName: 'Local Bakery',
    needersId: 'needer1',
    needersName: 'City Food Bank',
    location: {
      lat: 40.7128,
      lng: -74.0060,
      address: '123 Main St, New York, NY'
    },
    createdAt: new Date(),
    updatedAt: new Date(),
    description: 'Fresh bread from this morning'
  },
  {
    id: '2',
    foodType: 'Vegetables',
    foodCategory: 'vegetables',
    quantity: 10,
    unit: 'kg',
    expiry: new Date(Date.now() + 48 * 60 * 60 * 1000),
    status: 'picked',
    donorId: 'donor-2',
    donorName: 'Green Market',
    needersId: 'needer1',
    needersName: 'City Food Bank',
    location: {
      lat: 40.7589,
      lng: -73.9851,
      address: '456 Market Ave, New York, NY'
    },
    createdAt: new Date(),
    updatedAt: new Date(),
    description: 'Fresh organic vegetables'
  }
];

const mockNeeders: Needers = {
  id: 'needer1',
  name: 'City Food Bank',
  email: 'contact@cityfoodbank.org',
  phone: '+1 (555) 123-4567',
  address: '123 Community St, City, State 12345',
  location: {
    lat: 40.7128,
    lng: -74.0060
  },
  capacity: 500,
  currentInventory: 150,
  createdAt: new Date()
};

const mockImpactStats: ImpactStats = {
  totalFoodSaved: 15420,
  totalDonations: 2847,
  activeVolunteers: 156,
  partnerNeeders: 23,
  mealsProvided: 46260,
  carbonFootprintReduced: 1234
};

export default function NeedersPortalPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [donations, setDonations] = useState<Donation[]>(mockDonations);
  const [filteredDonations, setFilteredDonations] = useState<Donation[]>(mockDonations);
  const [impactStats, setImpactStats] = useState<ImpactStats>(mockImpactStats);
  const [newAlerts, setNewAlerts] = useState<Donation[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Redirect if not authenticated or not a needer
  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated || !user) {
        router.push('/auth/signin');
        return;
      }
      if (user.role !== 'needer') {
        router.push('/');
        return;
      }
    }
  }, [user, router, loading, isAuthenticated]);

  useEffect(() => {
    let filtered = donations;

    if (searchTerm) {
      filtered = filtered.filter(donation =>
        donation.foodType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donation.donorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (donation.location?.address || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(donation => donation.status === filterStatus);
    }

    setFilteredDonations(filtered);

    // Simulate new alerts for pending donations
    const pending = filtered.filter(d => d.status === 'pending');
    setNewAlerts(pending.slice(0, 3));
  }, [donations, searchTerm, filterStatus]);

  const handleStatusUpdate = (donationId: string, newStatus: string) => {
    setDonations(prev => prev.map(donation => 
      donation.id === donationId 
        ? { ...donation, status: newStatus as any }
        : donation
    ));
  };

  const generateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const doc = new jsPDF();
      
      // Header
      doc.setFontSize(20);
    doc.text('Needers Portal Report', 20, 30);
    doc.setFontSize(12);
    doc.text(`Generated on: ${formatDate(new Date())}`, 20, 45);
    doc.text(`Organization: ${mockNeeders.name}`, 20, 55);
    
    // Stats
    doc.setFontSize(14);
    doc.text('Impact Statistics:', 20, 75);
    doc.setFontSize(10);
    doc.text(`Total Food Saved: ${impactStats.totalFoodSaved} kg`, 25, 90);
    doc.text(`Total Donations: ${impactStats.totalDonations}`, 25, 100);
    doc.text(`Active Volunteers: ${impactStats.activeVolunteers}`, 25, 110);
    doc.text(`Partner Needers: ${impactStats.partnerNeeders}`, 25, 120);
    doc.text(`Meals Provided: ${impactStats.mealsProvided}`, 25, 130);
    doc.text(`Carbon Footprint Reduced: ${impactStats.carbonFootprintReduced} kg CO2`, 25, 140);
    
    // Recent Donations
    doc.setFontSize(14);
    doc.text('Recent Donations:', 20, 160);
    doc.setFontSize(10);
    
    let yPos = 175;
    donations.slice(0, 10).forEach((donation, index) => {
      doc.text(`${index + 1}. ${donation.foodType} - ${donation.quantity} ${donation.unit}`, 20, yPos);
      doc.text(`   From: ${donation.donorName} | Status: ${donation.status}`, 25, yPos + 8);
      yPos += 20;
    });
    
    // Save the PDF
    doc.save(`needers-report-${new Date().toISOString().split('T')[0]}.pdf`);
  } catch (error) {
    console.error('Error generating report:', error);
  } finally {
    setIsGeneratingReport(false);
  }
};

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading needers portal...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Please sign in to access the needers portal.</p>
        </div>
      </div>
    );
  }

  if (user.role !== 'needer') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <p className="text-gray-600">Access denied. This portal is for needers only.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Needers Portal</h1>
              <p className="text-gray-600">Welcome back, {user?.name || mockNeeders.name}</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={generateReport}
                disabled={isGeneratingReport}
                className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGeneratingReport ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Generate Report</span>
                  </>
                )}
              </button>
              <div className="relative">
                <Bell className="w-6 h-6 text-gray-600" />
                {newAlerts.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {newAlerts.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center">
              <Package className="w-8 h-8 text-blue-600" />
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Donations</h3>
                <p className="text-2xl font-bold text-blue-600">{impactStats.totalDonations}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center">
              <TrendingUp className="w-8 h-8 text-green-600" />
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Food Saved</h3>
                <p className="text-2xl font-bold text-green-600">{impactStats.totalFoodSaved} kg</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center">
              <Users className="w-8 h-8 text-purple-600" />
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Meals Provided</h3>
                <p className="text-2xl font-bold text-purple-600">{impactStats.mealsProvided}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center">
              <CheckCircle className="w-8 h-8 text-orange-600" />
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Active Volunteers</h3>
                <p className="text-2xl font-bold text-orange-600">{impactStats.activeVolunteers}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center mb-4">
              <Search className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-2">Browse Food</h3>
            </div>
            <p className="text-gray-600 mb-4">Find available food donations in your area</p>
            <button 
              onClick={() => router.push('/needers/food-availability')}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Available Food
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center mb-4">
              <Package className="w-6 h-6 text-green-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-2">My Orders</h3>
            </div>
            <p className="text-gray-600 mb-4">Track your food orders and deliveries</p>
            <button 
              onClick={() => router.push('/needers/orders')}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
            >
              View My Orders
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center mb-4">
              <FileText className="w-6 h-6 text-purple-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-2">Reports</h3>
            </div>
            <p className="text-gray-600 mb-4">Generate impact and distribution reports</p>
            <button 
              onClick={generateReport}
              className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Generate Report
            </button>
          </motion.div>
        </div>

        {/* Recent Donations */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Recent Donations</h2>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search donations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="picked">Picked</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            {filteredDonations.map((donation, index) => (
              <motion.div
                key={donation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{donation.foodType}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(donation.status)}`}>
                        {donation.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-2">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Package className="w-4 h-4" />
                        <span>{donation.quantity} {donation.unit}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span>Expires: {formatDate(donation.expiry)}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <MapPin className="w-4 h-4" />
                      <span>{donation.location.address}</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">From: {donation.donorName}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {filteredDonations.length === 0 && (
            <div className="text-center py-8">
              <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No donations found</h3>
              <p className="text-gray-600">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-8 bg-white rounded-xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => router.push('/needers/food-availability')}
              className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Package className="w-6 h-6 text-blue-600" />
              <div className="text-left">
                <p className="font-medium text-gray-900">Browse Food</p>
                <p className="text-sm text-gray-600">Find available donations</p>
              </div>
            </button>
            <button
              onClick={() => router.push('/needers/orders')}
              className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <FileText className="w-6 h-6 text-green-600" />
              <div className="text-left">
                <p className="font-medium text-gray-900">My Orders</p>
                <p className="text-sm text-gray-600">Track your orders</p>
              </div>
            </button>
            <button
              onClick={() => router.push('/profile')}
              className="flex items-center space-x-3 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <Users className="w-6 h-6 text-purple-600" />
              <div className="text-left">
                <p className="font-medium text-gray-900">Profile</p>
                <p className="text-sm text-gray-600">Manage your account</p>
              </div>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
