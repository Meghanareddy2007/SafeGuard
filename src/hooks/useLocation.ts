import { useState, useEffect, useCallback } from 'react';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  address: string | null;
  loading: boolean;
  error: string | null;
}

export function useLocation() {
  const [location, setLocation] = useState<LocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    address: null,
    loading: false,
    error: null,
  });

  const getLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setLocation(prev => ({ ...prev, error: 'Geolocation is not supported', loading: false }));
      return;
    }

    setLocation(prev => ({ ...prev, loading: true, error: null }));

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude, accuracy } = position.coords;

      let address = null;
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          {
            headers: {
              'User-Agent': 'SafeGuard-WomensSafety-App',
            },
          }
        );
        if (response.ok) {
          const data = await response.json();
          address = data.display_name;
        }
      } catch {
        // Address resolution failed, continue without it
      }

      setLocation({
        latitude,
        longitude,
        accuracy,
        address,
        loading: false,
        error: null,
      });
    } catch (err) {
      setLocation(prev => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to get location',
      }));
    }
  }, []);

  useEffect(() => {
    getLocation();
  }, [getLocation]);

  return { ...location, refresh: getLocation };
}
