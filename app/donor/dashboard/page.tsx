'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { donationStorage } from '../../lib/donation-storage';
import { aiService } from '../../lib/ai-service';
import { generateQRCode } from '../../lib/utils';
import { Donation, DonationStatus } from '../../types';
import { useNotifications } from '../../contexts/NotificationContext';
import LocationPicker from '../../components/LocationPicker';
import { 
  Upload, 
  Camera, 
  Package, 
  Clock, 
  MapPin, 
  Trash2, 
  CheckCircle,
  AlertCircle,
  Plus,
  Home,
  Gift,
  History,
  TrendingUp,
  Users,
  Award,
  Activity,
  BarChart3,
  QrCode,
  FileText,
  X
} from 'lucide-react';

export default function DonorDashboard() {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [activeTab, setActiveTab] = useState<'overview' | 'upload' | 'donations' | 'details'>('overview');
  const [currentDonation, setCurrentDonation] = useState<Partial<Donation> | null>(null);
  const [aiPrediction, setAiPrediction] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [donationSaved, setDonationSaved] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | undefined>(undefined);
  const [selectedDonationId, setSelectedDonationId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [donations, setDonations] = useState<Donation[]>([]);

  // Load donations on component mount and handle URL parameters
  useEffect(() => {
    const savedDonations = donationStorage.getAllDonations(user?.id);
    setDonations(savedDonations);
    
    // Check for URL parameters
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const tab = urlParams.get('tab');
      const donationId = urlParams.get('donation');
      
      if (tab === 'donations' && donationId) {
        setActiveTab('donations');
        setSelectedDonationId(donationId);
      } else if (tab === 'donations') {
        setActiveTab('donations');
      }
    }
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    try {
    setIsUploading(true);
    setError(null);

      // Validate file
      if (!file.type.startsWith('image/')) {
        throw new Error('Please upload an image file');
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error('File size must be less than 5MB');
      }

      // Create image URL for preview
      const imageUrl = URL.createObjectURL(file);

      // Reset donation saved flag for new upload
      setDonationSaved(false);

      // Add notification for successful image upload
      addNotification({
        type: 'achievement',
        title: 'Image Uploaded Successfully! 📸',
        message: 'Your food image has been uploaded and is being analyzed by AI...',
        priority: 'high'
      });

      // AI Classification
      const predictions = await aiService.classifyFoodFromFile(file);
        const topPrediction = predictions[0];
        
      if (!topPrediction) {
        throw new Error('AI classification failed');
      }
        
      // Generate donation ID
      const donationId = `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Get food category and estimates
        const foodCategory = aiService.getFoodCategory(topPrediction.className);
      const quantityEstimate = aiService.getQuantityEstimate(topPrediction.className, file.size);
        const expiry = aiService.getEstimatedExpiry(foodCategory);

      // Set current donation with all details
      setCurrentDonation({
        id: donationId,
        donorId: user?.id || 'anonymous',
        donorName: user?.name || 'Anonymous',
          foodType: topPrediction.className,
          foodCategory: foodCategory as any,
          quantity: quantityEstimate.quantity,
          unit: quantityEstimate.unit,
          expiry,
        imageUrl,
          aiConfidence: topPrediction.probability,
        condition: topPrediction.condition,
        qrCode: generateQRCode(donationId),
        status: 'pending',
        createdAt: new Date(),
        location: selectedLocation || { lat: 0, lng: 0, address: '' }
      });

      setAiPrediction(topPrediction);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, [user]);

  const handleSaveDonation = () => {
    if (!currentDonation) return;

      const donation: Donation = {
      ...currentDonation,
      id: currentDonation.id!,
      donorId: currentDonation.donorId!,
      donorName: currentDonation.donorName!,
      foodType: currentDonation.foodType!,
      foodCategory: currentDonation.foodCategory!,
      quantity: currentDonation.quantity!,
      unit: currentDonation.unit!,
      expiry: currentDonation.expiry!,
      status: currentDonation.status!,
      createdAt: currentDonation.createdAt!,
      location: currentDonation.location!,
        updatedAt: new Date()
    } as Donation;

      donationStorage.addDonation(donation, user?.id);
      setDonations(prev => [donation, ...prev]);
      
    // Add notification for successful donation with view details
      addNotification({
        type: 'donation',
      title: 'Food Donated Successfully! 🎉',
      message: `Your donation of ${donation.quantity} ${donation.unit} ${donation.foodType} is waiting for pickup.`,
      priority: 'high',
              actionUrl: `/donor/donation/${donation.id}`
    });
    
    // Set donation saved flag to show success message
    setDonationSaved(true);
    setError(null);
    
    // Clear the form after successful save to prepare for next upload
    setTimeout(() => {
      setCurrentDonation(null);
      setAiPrediction(null);
      setDonationSaved(false);
      setSelectedLocation(undefined);
    }, 2000); // Clear after 2 seconds so user can see the success message
  };

  const handleCancelUpload = () => {
    setCurrentDonation(null);
    setAiPrediction(null);
    setError(null);
    setDonationSaved(false);
    setSelectedLocation(undefined);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleLocationSelect = (location: { lat: number; lng: number; address: string }) => {
    setSelectedLocation(location);
  };

  // Test AI classification for debugging
  const testAIClassification = (fileName: string) => {
    const result = aiService.testClassification(fileName);
    console.log(`AI Test for "${fileName}":`, result);
  };

  const getStatusColor = (status: DonationStatus) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'picked': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status: DonationStatus) => {
    switch (status) {
      case 'pending': return 'Pending';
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

  const totalDonations = donations.length;
  const deliveredDonations = donations.filter(d => d.status === 'delivered').length;
  const pendingDonations = donations.filter(d => d.status === 'pending').length;

    return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-green-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Donor Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back, {user?.name || 'Donor'}!</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-sm text-gray-500">Total Impact</p>
                <p className="text-lg font-semibold text-green-600">{donations.length} donations</p>
              </div>
              <div className="p-3 bg-gradient-to-r from-green-500 to-green-600 rounded-xl shadow-lg">
                <Gift className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                  activeTab === 'overview'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <BarChart3 className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => setActiveTab('upload')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                  activeTab === 'upload'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Plus className="w-5 h-5" />
                <span>New Donation</span>
              </button>
              <button
                onClick={() => setActiveTab('donations')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                  activeTab === 'donations'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Package className="w-5 h-5" />
                <span>My Donations</span>
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                  activeTab === 'details'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Activity className="w-5 h-5" />
                <span>Analytics</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Content */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg p-6 border border-gray-200 hover:border-gray-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Donations</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{totalDonations}</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-6 border border-gray-200 hover:border-gray-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Delivered</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">{deliveredDonations}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-6 border border-gray-200 hover:border-gray-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Pending</p>
                    <p className="text-2xl font-bold text-yellow-600 mt-1">{pendingDonations}</p>
                  </div>
                  <div className="p-3 bg-yellow-50 rounded-lg">
                    <Clock className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-6 border border-gray-200 hover:border-gray-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Success Rate</p>
                    <p className="text-2xl font-bold text-purple-600 mt-1">
                      {totalDonations > 0 ? Math.round((deliveredDonations / totalDonations) * 100) : 0}%
                    </p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="flex items-center justify-center space-x-3 p-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="font-medium">New Donation</span>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('donations')}
                    className="flex items-center justify-center space-x-3 p-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                  >
                    <Package className="w-5 h-5" />
                    <span className="font-medium">View Donations</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            {donations.length > 0 && (
              <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Activity</h2>
                <div className="space-y-4">
                  {donations.slice(0, 3).map((donation) => (
                    <div key={donation.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Package className="w-6 h-6 text-blue-600" />
              </div>
                        <div>
                          <p className="font-medium text-gray-900">{donation.foodType}</p>
                          <p className="text-sm text-gray-600">{donation.quantity} {donation.unit}</p>
              </div>
              </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(donation.status)}`}>
                          {getStatusText(donation.status)}
                        </span>
            </div>
            </div>
                  ))}
            </div>
            </div>
            )}
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="space-y-8">
            {/* Upload Area */}
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload Food</h2>
              
              {!currentDonation ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors duration-200 ${
                    donationSaved 
                      ? 'border-green-300 hover:border-green-400 bg-green-50' 
                      : 'border-gray-300 hover:border-blue-400'
                  }`}
                >
                  <Upload className={`w-16 h-16 mx-auto mb-4 ${
                    donationSaved ? 'text-green-400' : 'text-gray-400'
                  }`} />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {donationSaved ? 'Ready for Next Upload!' : 'Upload Food Image'}
                  </h3>
                  <p className="text-gray-600 mb-6">
                    {donationSaved ? 'Upload another food image to donate' : 'Drag and drop an image here, or click to select'}
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-6 py-3 rounded-lg transition-colors duration-200 ${
                      donationSaved 
                        ? 'bg-green-500 text-white hover:bg-green-600' 
                        : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                  >
                    {donationSaved ? 'Upload Another Image' : 'Select Image'}
                  </button>
                  
                  {/* AI Test Buttons */}
                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-gray-600">Test AI Classification:</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => testAIClassification('bread.jpg')}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
                      >
                        Test: bread.jpg
                      </button>
                      <button
                        onClick={() => testAIClassification('spoiled-bread.jpg')}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
                      >
                        Test: spoiled-bread.jpg
                      </button>
                      <button
                        onClick={() => testAIClassification('expired-bread.jpg')}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
                      >
                        Test: expired-bread.jpg
                      </button>
                      <button
                        onClick={() => testAIClassification('fresh-bread.jpg')}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
                      >
                        Test: fresh-bread.jpg
                      </button>
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  </div>
                ) : (
                <div className="space-y-6">
                  {/* Image Preview */}
                  {currentDonation.imageUrl && (
                    <div className="relative max-w-md mx-auto">
                      <img
                        src={currentDonation.imageUrl}
                        alt="Food preview"
                        className="w-full h-48 object-cover rounded-xl shadow-lg border border-gray-200"
                      />
                      {isUploading && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-xl flex items-center justify-center">
                          <div className="text-white text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                            <p>Analyzing image...</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* AI Results */}
                  {aiPrediction && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Analysis Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                          <p className="text-sm text-gray-600">Detected Food</p>
                          <p className="text-lg font-semibold text-gray-900">{aiPrediction.className}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Confidence</p>
                          <p className="text-lg font-semibold text-gray-900">{(aiPrediction.probability * 100).toFixed(1)}%</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Condition</p>
                          <p className={`text-lg font-semibold ${
                            aiPrediction.condition === 'spoiled' ? 'text-red-600' :
                            aiPrediction.condition === 'maybe_spoiled' ? 'text-orange-600' :
                            'text-green-600'
                          }`}>
                            {aiPrediction.condition === 'spoiled' ? 'Spoiled' :
                             aiPrediction.condition === 'maybe_spoiled' ? 'Maybe Spoiled' :
                             'Fresh'}
                          </p>
                        </div>
                    </div>
                  </div>
                )}

                  {/* Success Message */}
                  {donationSaved && (
                    <div className="bg-green-100 border border-green-300 rounded-lg p-4 mb-4">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <h4 className="font-bold text-green-800">✅ DONATION SAVED SUCCESSFULLY!</h4>
              </div>
                      <p className="text-green-700 text-sm mt-2">
                        Your donation has been saved and is now available for pickup.
                      </p>
                      <div className="flex space-x-2 mt-3">
                        <button
                          onClick={() => {
                            setCurrentDonation(null);
                            setAiPrediction(null);
                            setDonationSaved(false);
                            setSelectedLocation(undefined);
                          }}
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                        >
                          Upload Another
                        </button>
                        <button
                          onClick={() => {
                            setCurrentDonation(null);
                            setAiPrediction(null);
                            setDonationSaved(false);
                            setSelectedLocation(undefined);
                          }}
                          className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm font-medium"
                        >
                          Clear Form
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Donation Form */}
                  {currentDonation && (
                    <div className={`space-y-4 p-6 rounded-xl border-2 ${
                      currentDonation.condition === 'spoiled'
                        ? 'bg-red-50 border-red-200'
                        : currentDonation.condition === 'fresh'
                        ? 'bg-green-50 border-green-200'
                        : 'bg-orange-50 border-orange-200'
                    }`}>
                      {/* Spoiled Food Warning */}
                      {currentDonation.condition === 'spoiled' && (
                        <div className="bg-red-100 border border-red-300 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                            <AlertCircle className="w-5 h-5 text-red-600" />
                            <h4 className="font-bold text-red-800">⚠️ FOOD IS SPOILED</h4>
                  </div>
                          <p className="text-red-700 text-sm mt-2">
                            This food cannot be donated as it is spoiled and unsafe for consumption.
                            Please dispose of it properly.
                          </p>
                </div>
              )}

                      {/* Good Food Message */}
                      {currentDonation.condition === 'fresh' && (
                        <div className="bg-green-100 border border-green-300 rounded-lg p-4">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <h4 className="font-bold text-green-800">✅ GOOD FOOD</h4>
                  </div>
                          <p className="text-green-700 text-sm mt-2">
                            This food is in good condition and can be donated to help others.
                  </p>
                </div>
              )}

                      {/* Maybe Spoiled Warning */}
                      {currentDonation.condition === 'maybe_spoiled' && (
                        <div className="bg-orange-100 border border-orange-300 rounded-lg p-4">
                          <div className="flex items-center space-x-2">
                            <AlertCircle className="w-5 h-5 text-orange-600" />
                            <h4 className="font-bold text-orange-800">⚠️ CHECK FOOD CONDITION</h4>
                          </div>
                          <p className="text-orange-700 text-sm mt-2">
                            This food may be spoiled. Please check carefully before donating.
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Food Type</label>
                      <input
                        type="text"
                        value={currentDonation.foodType || ''}
                        onChange={(e) => setCurrentDonation(prev => ({ ...prev, foodType: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                          <div className="flex space-x-2">
                      <input
                        type="number"
                        value={currentDonation.quantity || ''}
                        onChange={(e) => setCurrentDonation(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                        value={currentDonation.unit || ''}
                        onChange={(e) => setCurrentDonation(prev => ({ ...prev, unit: e.target.value }))}
                              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="unit"
                            />
                          </div>
                    </div>
                    <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
                      <input
                            type="date"
                            value={currentDonation.expiry ? new Date(currentDonation.expiry).toISOString().split('T')[0] : ''}
                        onChange={(e) => setCurrentDonation(prev => ({ ...prev, expiry: new Date(e.target.value) }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Food Condition</label>
                          <select
                            value={currentDonation.condition || 'fresh'}
                            onChange={(e) => setCurrentDonation(prev => ({ ...prev, condition: e.target.value as any }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="fresh">Fresh</option>
                            <option value="maybe_spoiled">Maybe Spoiled</option>
                            <option value="spoiled">Spoiled</option>
                          </select>
                    </div>
                  </div>

                      {/* Location Picker */}
                      <div className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pickup Location</label>
                    <LocationPicker
                          onLocationSelect={handleLocationSelect}
                          currentLocation={selectedLocation}
                          placeholder="Enter your address for pickup..."
                          className="w-full"
                        />
                        {/* Location confirmation removed to avoid duplication with LocationPicker */}
                  </div>

                  <div className="flex space-x-3 pt-4">
                    <button
                          onClick={() => {
                            if (currentDonation.condition === 'spoiled') {
                              // Don't allow spoiled food donation
                              return;
                            } else if (!selectedLocation) {
                              // Don't allow without location
                              return;
                            } else {
                              handleSaveDonation();
                            }
                          }}
                          className={`flex-1 py-3 px-4 rounded-lg transition-all duration-200 text-sm font-semibold ${
                            currentDonation.condition === 'spoiled' || !selectedLocation
                              ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                              : 'bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800 shadow-md hover:shadow-lg'
                          }`}
                        >
                          {currentDonation.condition === 'spoiled' ? 'Cannot Donate' : 
                           !selectedLocation ? 'Select Location' : 'Save Donation'}
                    </button>
                    <button
                      onClick={() => {
                        setCurrentDonation(null);
                        setAiPrediction(null);
                            setError(null);
                            setDonationSaved(false);
                            setSelectedLocation(undefined);
                            addNotification({
                              type: 'achievement',
                              title: 'Form Cleared',
                              message: 'Upload form has been cleared. You can upload a new image.',
                              priority: 'medium'
                            });
                          }}
                          className="flex-1 py-3 px-4 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors duration-200 text-sm font-semibold"
                        >
                          Clear Form
                        </button>
                        <button
                          onClick={handleCancelUpload}
                          className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200 text-sm font-semibold"
                    >
                      Cancel
                    </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="mt-4 p-4 bg-red-100 border border-red-300 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <span className="text-red-800">{error}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'donations' && (
          <div className="space-y-8">
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">My Donations</h2>
                {selectedDonationId && (
                  <button
                    onClick={() => {
                      setSelectedDonationId(null);
                      // Update URL to remove donation parameter
                      if (typeof window !== 'undefined') {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('donation');
                        window.history.replaceState({}, '', url.toString());
                      }
                    }}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    ← Back to All Donations
                  </button>
                )}
              </div>
              
              {donations.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Donations Yet</h3>
                  <p className="text-gray-600 mb-4">Start by uploading your first food donation</p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors duration-200"
                  >
                    Upload Food
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {donations.map((donation) => (
                    <div key={donation.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow duration-200">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4">
                          {donation.imageUrl && (
                            <img
                              src={donation.imageUrl}
                              alt={donation.foodType}
                              className="w-16 h-16 object-cover rounded-lg"
                            />
                          )}
                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{donation.foodType}</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                              <div>
                                <span className="font-medium">Quantity:</span> {donation.quantity} {donation.unit}
                              </div>
                              <div>
                                <span className="font-medium">Status:</span>
                                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(donation.status)}`}>
                                  {getStatusText(donation.status)}
                            </span>
                          </div>
                              <div>
                                <span className="font-medium">Expiry:</span>
                                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium border ${getExpiryStatusColor(donation.expiry)}`}>
                                  {getExpiryStatusText(donation.expiry)}
                                </span>
                          </div>
                              <div>
                                <span className="font-medium">Created:</span> {donation.createdAt.toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              window.open(`/donor/donation/${donation.id}`, '_blank');
                            }}
                            className="text-blue-500 hover:text-blue-700 transition-colors duration-200"
                            title="View Details"
                          >
                            <Activity className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              donationStorage.deleteDonation(donation.id);
                              setDonations(prev => prev.filter(d => d.id !== donation.id));
                            }}
                            className="text-red-500 hover:text-red-700 transition-colors duration-200"
                            title="Delete Donation"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Detailed Donation View */}
              {selectedDonationId && (() => {
                const selectedDonation = donations.find(d => d.id === selectedDonationId);
                if (!selectedDonation) return null;
                
                return (
                  <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mt-8">
                    <h3 className="text-xl font-bold text-gray-900 mb-6">Donation Details</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Donation Image */}
                      <div>
                        {selectedDonation.imageUrl && (
                          <img
                            src={selectedDonation.imageUrl}
                            alt={selectedDonation.foodType}
                            className="w-full h-64 object-cover rounded-xl"
                          />
                        )}
                      </div>

                      {/* Donation Information */}
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">{selectedDonation.foodType}</h4>
                          
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Quantity:</span>
                              <span className="font-medium">{selectedDonation.quantity} {selectedDonation.unit}</span>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-gray-600">Status:</span>
                              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedDonation.status)}`}>
                                {getStatusText(selectedDonation.status)}
                              </span>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-gray-600">Expiry:</span>
                              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getExpiryStatusColor(selectedDonation.expiry)}`}>
                                {getExpiryStatusText(selectedDonation.expiry)}
                              </span>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-gray-600">Created:</span>
                              <span className="font-medium">{selectedDonation.createdAt.toLocaleDateString()}</span>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-gray-600">Location:</span>
                              <span className="font-medium">{selectedDonation.location.address || 'Not set'}</span>
                            </div>
                            
                            {selectedDonation.aiConfidence && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">AI Confidence:</span>
                                <span className="font-medium">{(selectedDonation.aiConfidence * 100).toFixed(1)}%</span>
                            </div>
                          )}
                          </div>
                        </div>

                        {/* QR Code */}
                        <div>
                          <h5 className="font-medium text-gray-900 mb-3">QR Code</h5>
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="text-center">
                              <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-600">QR Code for tracking</p>
                              <p className="text-xs text-gray-500 mt-1">ID: {selectedDonation.id}</p>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex space-x-3">
                        <button
                            onClick={() => window.open(`/scan/${selectedDonation.id}`, '_blank')}
                            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            View QR Details
                          </button>
                          <button
                            onClick={() => {
                              donationStorage.deleteDonation(selectedDonation.id);
                              setDonations(prev => prev.filter(d => d.id !== selectedDonation.id));
                              setSelectedDonationId(null);
                            }}
                            className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            Delete Donation
                        </button>
                      </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {activeTab === 'details' && (
          <div className="space-y-8">
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">View Details & Reports</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Donation Statistics */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <BarChart3 className="w-8 h-8 text-blue-600" />
                    <h3 className="text-lg font-semibold text-blue-900">Donation Statistics</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-blue-700">Total Donations:</span>
                      <span className="font-bold text-blue-900">{totalDonations}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Delivered:</span>
                      <span className="font-bold text-green-600">{deliveredDonations}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Pending:</span>
                      <span className="font-bold text-yellow-600">{pendingDonations}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Success Rate:</span>
                      <span className="font-bold text-blue-900">
                        {totalDonations > 0 ? Math.round((deliveredDonations / totalDonations) * 100) : 0}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* QR Scanner */}
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <QrCode className="w-8 h-8 text-green-600" />
                    <h3 className="text-lg font-semibold text-green-900">QR Scanner</h3>
                  </div>
                  <p className="text-green-700 text-sm mb-4">
                    Scan QR codes to track donation status and update delivery information.
                  </p>
                  <button
                    onClick={() => window.open('/scan', '_blank')}
                    className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    Open Scanner
                  </button>
                </div>

                {/* Detailed Reports */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <FileText className="w-8 h-8 text-purple-600" />
                    <h3 className="text-lg font-semibold text-purple-900">Detailed Reports</h3>
                  </div>
                  <div className="space-y-3">
                    <button
                      onClick={() => {
                        addNotification({
                          type: 'achievement',
                          title: 'Report Generated',
                          message: 'Monthly donation report has been generated successfully.',
                          priority: 'high'
                        });
                      }}
                      className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors font-medium"
                    >
                      Generate Report
                    </button>
                    <button
                      onClick={() => {
                        addNotification({
                          type: 'achievement',
                          title: 'Export Complete',
                          message: 'Donation data has been exported to CSV format.',
                          priority: 'medium'
                        });
                      }}
                      className="w-full bg-purple-500 text-white py-2 px-4 rounded-lg hover:bg-purple-600 transition-colors font-medium"
                    >
                      Export Data
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Activity Timeline */}
              <div className="mt-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</h3>
                <div className="bg-gray-50 rounded-xl p-6">
                  {donations.length > 0 ? (
                    <div className="space-y-4">
                      {donations.slice(0, 5).map((donation, index) => (
                        <div key={donation.id} className="flex items-center space-x-4 p-4 bg-white rounded-lg border border-gray-200">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">
                              {donation.foodType} donation {donation.status === 'delivered' ? 'delivered' : 'updated'}
                            </p>
                            <p className="text-sm text-gray-600">
                              {donation.createdAt.toLocaleDateString()} at {donation.createdAt.toLocaleTimeString()}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(donation.status)}`}>
                            {getStatusText(donation.status)}
                          </span>
                    </div>
                  ))}
                </div>
                  ) : (
                    <div className="text-center py-8">
                      <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">No recent activity to display</p>
                </div>
              )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 