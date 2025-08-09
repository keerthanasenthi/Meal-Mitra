'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Package, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  Calendar,
  MapPin,
  Users,
  QrCode,
  Download,
  Printer
} from 'lucide-react';
import { formatDate } from '@/app/lib/utils';
import { useAuth } from '@/app/contexts/AuthContext';
import QRCode from 'react-qr-code';

interface OrderItem {
  donationId: string;
  quantity: number;
  donorName: string;
  foodType: string;
  qrCode: string;
}

interface NeedersOrder {
  id: string;
  needersId: string;
  needersName: string;
  items: OrderItem[];
  status: 'pending' | 'picked' | 'delivered';
  orderDate: string;
  deliveryAddress: string;
  contactPerson: string;
  phone: string;
  estimatedDelivery?: string;
  notes?: string;
}

export default function NeedersOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<NeedersOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<NeedersOrder | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = () => {
    setLoading(true);
    try {
      // Load orders from localStorage using user-specific key
      const storageKey = user?.id ? `needersOrders_${user.id}` : 'needersOrders';
      const savedOrders = JSON.parse(localStorage.getItem(storageKey) || '[]');
      // Ensure each order has proper structure with items array
      const validatedOrders = savedOrders.map((order: any) => ({
        ...order,
        items: order.items || []
      }));
      setOrders(validatedOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (orderId: string, newStatus: 'picked' | 'delivered') => {
    setOrders(prev => prev.map(order => 
      order.id === orderId 
        ? { ...order, status: newStatus }
        : order
    ));

    // Update localStorage using user-specific key
    const updatedOrders = orders.map(order => 
      order.id === orderId 
        ? { ...order, status: newStatus }
        : order
    );
    const storageKey = user?.id ? `needersOrders_${user.id}` : 'needersOrders';
    localStorage.setItem(storageKey, JSON.stringify(updatedOrders));
  };

  const handlePrintQR = (order: NeedersOrder) => {
    setSelectedOrder(order);
    setShowQRModal(true);
  };

  const downloadQRCode = (qrValue: string, filename: string) => {
    const svg = document.getElementById(`qr-${qrValue}`);
    if (svg) {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `${filename}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      };
      
      img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'picked':
        return 'bg-blue-100 text-blue-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'picked':
        return <Package className="w-4 h-4" />;
      case 'delivered':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Food Orders</h1>
              <p className="text-gray-600">Track and manage your food orders</p>
            </div>
            <button
              onClick={loadOrders}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
            >
              <Package className="w-4 h-4" />
              <span>Refresh Orders</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Orders List */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Your Orders</h2>
            <p className="text-gray-600">Manage your food donation orders</p>
          </div>
          
          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No orders found</p>
              <p className="text-sm text-gray-400">Orders you place will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {orders.map((order) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-6"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-medium text-gray-900">
                          Order #{order.id?.slice(-6) || 'N/A'}
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(order.status || 'pending')}`}>
                          {getStatusIcon(order.status || 'pending')}
                          <span>{(order.status || 'pending').charAt(0).toUpperCase() + (order.status || 'pending').slice(1)}</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4" />
                          <span>Ordered: {order.orderDate ? formatDate(new Date(order.orderDate)) : 'N/A'}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin className="w-4 h-4" />
                          <span>Delivery: {order.deliveryAddress || 'N/A'}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4" />
                          <span>Contact: {order.contactPerson || 'N/A'}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Package className="w-4 h-4" />
                          <span>Items: {order.items?.length || 1}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handlePrintQR(order)}
                        className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center space-x-2"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>QR Codes</span>
                      </button>
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleStatusChange(order.id, 'picked')}
                          className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Mark as Picked
                        </button>
                      )}
                      {order.status === 'picked' && (
                        <button
                          onClick={() => handleStatusChange(order.id, 'delivered')}
                          className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors"
                        >
                          Mark as Delivered
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-3">Order Items</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(order.items || []).map((item, index) => (
                        <div key={index} className="bg-white rounded-lg p-3 border">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-gray-900">{item.foodType || 'Unknown Food'}</h5>
                            <button
                              onClick={() => downloadQRCode(item.qrCode || 'default', `QR-${item.donationId || 'unknown'}`)}
                              className="text-purple-600 hover:text-purple-700"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-sm text-gray-600">From: {item.donorName || 'Unknown Donor'}</p>
                          <p className="text-sm text-gray-600">Quantity: {item.quantity || 1}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {order.notes && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800"><strong>Notes:</strong> {order.notes}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={loadOrders}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <Package className="w-8 h-8 text-purple-600 mb-3" />
            <h3 className="font-medium text-gray-900 mb-1">Refresh Orders</h3>
            <p className="text-sm text-gray-600">Get the latest order updates</p>
          </button>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <Calendar className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-medium text-gray-900 mb-1">Schedule Delivery</h3>
            <p className="text-sm text-gray-600">Coordinate delivery times with volunteers</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <Users className="w-8 h-8 text-green-600 mb-3" />
            <h3 className="font-medium text-gray-900 mb-1">Contact Support</h3>
            <p className="text-sm text-gray-600">Get help with your orders</p>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQRModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                QR Codes for Order #{selectedOrder.id.slice(-6)}
              </h3>
              <button
                onClick={() => setShowQRModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {(selectedOrder.items || []).map((item, index) => (
                <div key={index} className="text-center p-4 border rounded-lg">
                  <div className="bg-white p-4 rounded-lg mb-3">
                    <QRCode
                      id={`qr-${item.qrCode || 'default'}`}
                      value={item.qrCode || 'N/A'}
                      size={128}
                      className="mx-auto"
                    />
                  </div>
                  <h4 className="font-medium text-gray-900 mb-1">{item.foodType || 'Unknown Food'}</h4>
                  <p className="text-sm text-gray-600 mb-2">From: {item.donorName || 'Unknown Donor'}</p>
                  <div className="flex justify-center space-x-2">
                    <button
                      onClick={() => downloadQRCode(item.qrCode || 'default', `QR-${item.donationId || 'unknown'}`)}
                      className="text-sm bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 transition-colors flex items-center space-x-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="text-sm bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700 transition-colors flex items-center space-x-1"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center">
              <button
                onClick={() => setShowQRModal(false)}
                className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
