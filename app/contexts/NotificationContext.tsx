'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Donation } from '@/app/types';

export type NotificationType = 
  | 'donation' 
  | 'achievement' 
  | 'volunteer_request'
  | 'food_picked'
  | 'food_delivered'
  | 'order_placed'
  | 'expiry_warning'
  | 'pickup_request'
  | 'delivery_complete';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  timestamp: Date;
  read: boolean;
  priority?: 'low' | 'medium' | 'high';
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Get user-specific storage key for notifications
  const getNotificationStorageKey = () => {
    // Try to get current user ID from localStorage (set by AuthContext)
    const currentUser = localStorage.getItem('zeroFoodHero_currentUser');
    if (currentUser) {
      try {
        const user = JSON.parse(currentUser);
        return `zeroFoodHero_notifications_${user.id}`;
      } catch (error) {
        // Fallback to default key if parsing fails
      }
    }
    return 'zeroFoodHero_notifications';
  };

  // Load notifications from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storageKey = getNotificationStorageKey();
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const notificationsWithDates = parsed.map((n: any) => ({
            ...n,
            timestamp: new Date(n.timestamp)
          }));
          setNotifications(notificationsWithDates);
        } catch (error) {
          console.error('Error loading notifications:', error);
        }
      }
    }
  }, []);

  // Save notifications to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storageKey = getNotificationStorageKey();
      localStorage.setItem(storageKey, JSON.stringify(notifications));
    }
  }, [notifications]);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false
    };

    setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Keep only last 50 notifications

    // Show browser notification if supported
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(newNotification.title, {
        body: newNotification.message,
        icon: '/favicon.ico',
        tag: newNotification.id
      });
    }

    // Play notification sound (if enabled)
    if (typeof window !== 'undefined' && window.localStorage.getItem('notificationSound') !== 'disabled') {
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
        audio.volume = 0.3;
        audio.play().catch(() => {
          // Ignore errors if audio fails to play
        });
      } catch (error) {
        // Ignore audio errors
      }
    }
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      clearNotifications,
      removeNotification
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

// Helper functions for creating specific types of notifications
export function createDonationNotification(donation: Donation): Omit<Notification, 'id' | 'timestamp' | 'read'> {
  return {
    type: 'donation',
    title: 'New Donation Available!',
    message: `${donation.foodType} (${donation.quantity} ${donation.unit}) is available for pickup near ${donation.location?.address || 'your area'}`,
    actionUrl: `/scan/${donation.id}`
  };
}

export function createPickupNotification(donation: Donation, volunteerName: string): Omit<Notification, 'id' | 'timestamp' | 'read'> {
  return {
    type: 'food_picked',
    title: 'Donation Picked Up!',
    message: `${volunteerName} has picked up your donation of ${donation.foodType}`,
    actionUrl: `/donor/dashboard`
  };
}

export function createDeliveryNotification(donation: Donation, needersName: string): Omit<Notification, 'id' | 'timestamp' | 'read'> {
  return {
    type: 'food_delivered',
    title: 'Donation Delivered!',
    message: `Your donation of ${donation.foodType} has been delivered to ${needersName}`,
    actionUrl: `/donor/dashboard`
  };
}

export function createAchievementNotification(achievement: string): Omit<Notification, 'id' | 'timestamp' | 'read'> {
  return {
    type: 'achievement',
    title: 'Achievement Unlocked! 🏆',
    message: `Congratulations! You've earned the "${achievement}" achievement!`,
    actionUrl: `/donor/dashboard`
  };
} 

export const createVolunteerRequestNotification = (donation: any) => {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  return {
    type: 'volunteer_request' as NotificationType,
    title: 'Volunteer Needed 🚚',
    message: `${donation.donorName || 'Arjoon M'} needs volunteer delivery for "${donation.foodType}"`,
    actionUrl: `/volunteer/request/${requestId}`,
    priority: 'high' as const
  };
};

export const createFoodPickedNotification = (donation: any) => ({
  type: 'food_picked' as NotificationType,
  title: 'Food Picked Up ✅',
  message: `Your donation "${donation.foodType}" has been picked up by a volunteer`,
  actionUrl: `/donor/dashboard`,
  priority: 'medium' as const
});

export const createFoodDeliveredNotification = (donation: any) => ({
  type: 'food_delivered' as NotificationType,
  title: 'Food Delivered 🎉',
  message: `Your donation "${donation.foodType}" has been successfully delivered`,
  actionUrl: `/donor/dashboard`,
  priority: 'medium' as const
});

export const createOrderPlacedNotification = (order: any) => ({
  type: 'order_placed' as NotificationType,
  title: 'Order Placed 📋',
  message: `Your order for ${order.totalItems} items has been placed successfully`,
  actionUrl: `/needers/orders`,
  priority: 'medium' as const
});

export const createExpiryWarningNotification = (donation: any) => ({
  type: 'expiry_warning' as NotificationType,
  title: 'Expiry Warning ⚠️',
  message: `Food "${donation.foodType}" expires soon. Please arrange pickup.`,
  actionUrl: `/donor/dashboard`,
  priority: 'high' as const
});

export const createDirectPickupNotification = (donation: any, neederName: string) => {
  const requestId = `pickup_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  return {
    type: 'pickup_request' as NotificationType,
    title: 'Direct Pickup Request 🚗',
    message: `${neederName} wants to pick up your donation "${donation.foodType}" directly`,
    actionUrl: `/donor/pickup-request/${requestId}`,
    priority: 'high' as const
  };
};

export const createVolunteerDeliveryRequestNotification = (donation: any, neederName: string) => {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  return {
    type: 'volunteer_request' as NotificationType,
    title: 'Volunteer Needed 🚚',
    message: `${neederName} needs volunteer delivery for "${donation.foodType}"`,
    actionUrl: `/volunteer/request/${requestId}`,
    priority: 'medium' as const
  };
}; 