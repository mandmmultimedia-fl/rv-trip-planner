import { useState, useEffect, useRef } from 'react';
import { gpsService, GPSPosition, RouteTracking } from '../services/gps-service';

export interface GPSState {
  currentPosition: GPSPosition | null;
  isTracking: boolean;
  accuracy: number | null;
  error: string | null;
  permissions: 'granted' | 'denied' | 'prompt' | 'unknown';
}

export interface UseGPSResult {
  gpsState: GPSState;
  getCurrentLocation: () => Promise<void>;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  startRouteTracking: (tripId: string) => Promise<void>;
  pauseRouteTracking: () => Promise<void>;
  resumeRouteTracking: () => Promise<void>;
  stopRouteTracking: () => Promise<RouteTracking | null>;
  currentRoute: RouteTracking | null;
  isGPSAvailable: boolean;
}

export function useGPS(): UseGPSResult {
  const [gpsState, setGPSState] = useState<GPSState>({
    currentPosition: null,
    isTracking: false,
    accuracy: null,
    error: null,
    permissions: 'unknown'
  });
  
  const [currentRoute, setCurrentRoute] = useState<RouteTracking | null>(null);
  const [isGPSAvailable] = useState(gpsService.isGPSAvailable());
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Check permissions on mount
  useEffect(() => {
    checkPermissions();
  }, []);

  // Subscribe to GPS updates
  useEffect(() => {
    if (gpsState.isTracking) {
      unsubscribeRef.current = gpsService.onPositionUpdate((position) => {
        setGPSState(prev => ({
          ...prev,
          currentPosition: position,
          accuracy: position.accuracy,
          error: null
        }));
      });
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [gpsState.isTracking]);

  // Update route tracking status
  useEffect(() => {
    const interval = setInterval(() => {
      const tracking = gpsService.getCurrentRouteTracking();
      if (tracking) {
        setCurrentRoute({ ...tracking });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const checkPermissions = async () => {
    if (!isGPSAvailable) {
      setGPSState(prev => ({ ...prev, permissions: 'denied' }));
      return;
    }

    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      setGPSState(prev => ({ ...prev, permissions: permission.state }));
      
      permission.addEventListener('change', () => {
        setGPSState(prev => ({ ...prev, permissions: permission.state }));
      });
    } catch (error) {
      // Fallback for browsers that don't support permissions API
      setGPSState(prev => ({ ...prev, permissions: 'prompt' }));
    }
  };

  const getCurrentLocation = async () => {
    try {
      setGPSState(prev => ({ ...prev, error: null }));
      
      const position = await gpsService.getCurrentPosition();
      
      setGPSState(prev => ({
        ...prev,
        currentPosition: position,
        accuracy: position.accuracy,
        permissions: 'granted'
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown GPS error';
      setGPSState(prev => ({
        ...prev,
        error: errorMessage,
        permissions: errorMessage.includes('denied') ? 'denied' : prev.permissions
      }));
    }
  };

  const startTracking = async () => {
    try {
      setGPSState(prev => ({ ...prev, error: null, isTracking: true }));
      
      await gpsService.startTracking();
      
      setGPSState(prev => ({ ...prev, permissions: 'granted' }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start GPS tracking';
      setGPSState(prev => ({
        ...prev,
        error: errorMessage,
        isTracking: false,
        permissions: errorMessage.includes('denied') ? 'denied' : prev.permissions
      }));
    }
  };

  const stopTracking = () => {
    gpsService.stopTracking();
    setGPSState(prev => ({ ...prev, isTracking: false }));
    
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
  };

  const startRouteTracking = async (tripId: string) => {
    try {
      setGPSState(prev => ({ ...prev, error: null }));
      
      await gpsService.startRouteTracking(tripId);
      
      setGPSState(prev => ({ ...prev, isTracking: true, permissions: 'granted' }));
      setCurrentRoute(gpsService.getCurrentRouteTracking());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start route tracking';
      setGPSState(prev => ({
        ...prev,
        error: errorMessage,
        permissions: errorMessage.includes('denied') ? 'denied' : prev.permissions
      }));
    }
  };

  const pauseRouteTracking = async () => {
    try {
      await gpsService.pauseRouteTracking();
      setCurrentRoute(gpsService.getCurrentRouteTracking());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to pause route tracking';
      setGPSState(prev => ({ ...prev, error: errorMessage }));
    }
  };

  const resumeRouteTracking = async () => {
    try {
      await gpsService.resumeRouteTracking();
      setCurrentRoute(gpsService.getCurrentRouteTracking());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to resume route tracking';
      setGPSState(prev => ({ ...prev, error: errorMessage }));
    }
  };

  const stopRouteTracking = async () => {
    try {
      const completedRoute = await gpsService.stopRouteTracking();
      setCurrentRoute(null);
      setGPSState(prev => ({ ...prev, isTracking: false }));
      
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      
      return completedRoute;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to stop route tracking';
      setGPSState(prev => ({ ...prev, error: errorMessage }));
      return null;
    }
  };

  return {
    gpsState,
    getCurrentLocation,
    startTracking,
    stopTracking,
    startRouteTracking,
    pauseRouteTracking,
    resumeRouteTracking,
    stopRouteTracking,
    currentRoute,
    isGPSAvailable
  };
}