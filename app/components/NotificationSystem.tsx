'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, CheckCircle, AlertTriangle, Info, Award, Truck, Package } from 'lucide-react';
import { useSettings } from '@/app/contexts/SettingsContext';
import { useNotifications, Notification } from '@/app/contexts/NotificationContext';

export default function NotificationSystem() {
  const { settings } = useSettings();
  const { notifications, removeNotification, markAllAsRead } = useNotifications();
  const [hoveredNotifications, setHoveredNotifications] = useState<Set<string>>(new Set());

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'donation':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'food_picked':
        return <Truck className="w-5 h-5 text-green-500" />;
      case 'food_delivered':
        return <CheckCircle className="w-5 h-5 text-purple-500" />;
      case 'achievement':
        return <Award className="w-5 h-5 text-yellow-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const getNotificationStyles = (type: Notification['type']) => {
    switch (type) {
      case 'donation':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'food_picked':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'food_delivered':
        return 'bg-purple-50 border-purple-200 text-purple-800';
      case 'achievement':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  // Don't auto-remove notifications - keep them visible permanently
  // Only hide when manually marked as read
  // useEffect(() => {
  //   // Removed auto-remove functionality
  // }, [notifications, removeNotification, hoveredNotifications]);

  // Don't show notifications if user has disabled them
  if (!settings.notifications.pushNotifications) {
    return null;
  }

  // Show notifications permanently (no auto-hide)
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
            {/* Mark All as Read Button */}
      {notifications.filter(n => !n.read).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg border shadow-lg p-3 mb-2"
        >
          <button
            onClick={() => {
              markAllAsRead();
            }}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            Mark All as Read ({notifications.filter(n => !n.read).length})
          </button>
        </motion.div>
      )}
      <AnimatePresence>
        {notifications.filter(n => !n.read).map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 300, scale: 0.8, y: -20 }}
            animate={{ opacity: 1, x: 0, scale: 1, y: 0 }}
            exit={{ opacity: 0, x: 300, scale: 0.8, y: -20 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`max-w-sm w-full p-4 rounded-lg border shadow-lg ${getNotificationStyles(
              notification.type
            )}`}
          >
            <div className="flex items-start space-x-3">
              {getNotificationIcon(notification.type)}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium">{notification.title}</h4>
                <p className="text-sm mt-1">{notification.message}</p>
                <p className="text-xs opacity-75 mt-2">
                  {notification.timestamp.toLocaleTimeString()}
                </p>
                {/* Permanent status indicator */}
                <div className="w-full bg-gray-200 rounded-full h-1 mt-2">
                  <div 
                    className="bg-green-600 h-1 rounded-full"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
              <button
                onClick={() => removeNotification(notification.id)}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded hover:bg-gray-100"
                title="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
} 