import React, { useState, useEffect } from 'react';
import {
  MapPin,
  RefreshCw,
  Building2,
  Navigation,
  AlertCircle,
  Phone,
  Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocation } from '../hooks/useLocation';
import type { PoliceStation } from '../lib/supabase';

export function Location() {
  const { latitude, longitude, accuracy, address, loading: locationLoading, error: locationError, refresh } = useLocation();
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>([]);
  const [nearestStation, setNearestStation] = useState<PoliceStation | null>(null);
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    fetchPoliceStations();
  }, []);

  useEffect(() => {
    if (latitude && longitude && policeStations.length > 0) {
      findNearestStation();
    }
  }, [latitude, longitude, policeStations]);

  const fetchPoliceStations = async () => {
    const { data } = await supabase.from('police_stations').select('*');
    if (data) setPoliceStations(data);
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const findNearestStation = () => {
    if (!latitude || !longitude || policeStations.length === 0) return;

    let nearest = policeStations[0];
    let minDist = Infinity;

    for (const station of policeStations) {
      const dist = calculateDistance(
        latitude, longitude,
        station.latitude, station.longitude
      );
      if (dist < minDist) {
        minDist = dist;
        nearest = station;
      }
    }

    setNearestStation(nearest);
    setDistance(minDist);
  };

  const openInMaps = () => {
    if (latitude && longitude) {
      window.open(`https://www.google.com/maps?q=${latitude},${longitude}`, '_blank');
    }
  };

  const openStationInMaps = (station: PoliceStation) => {
    window.open(`https://www.google.com/maps?q=${station.latitude},${station.longitude}`, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <MapPin className="w-7 h-7 text-primary-400" />
          Location Tracking
        </h1>
        <p className="text-slate-400 mt-1">
          Your current location is shared during emergencies
        </p>
      </div>

      {/* Current Location Card */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Current Location</h2>
          <button
            onClick={refresh}
            disabled={locationLoading}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${locationLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {locationError ? (
          <div className="bg-danger-500/10 border border-danger-500/50 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-danger-400 font-medium">Location Error</p>
              <p className="text-danger-400/80 text-sm mt-1">{locationError}</p>
            </div>
          </div>
        ) : latitude && longitude ? (
          <div className="space-y-4">
            {/* Map placeholder */}
            <div
              className="relative w-full h-64 bg-slate-900 rounded-xl overflow-hidden cursor-pointer group"
              onClick={openInMaps}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="relative inline-block">
                    <div className="absolute inset-0 bg-primary-500/20 rounded-full animate-ping" />
                    <div className="relative w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center">
                      <MapPin className="w-8 h-8 text-white" />
                    </div>
                  </div>
                  <p className="text-slate-400 mt-4 text-sm">Click to open in Google Maps</p>
                </div>
              </div>
            </div>

            {/* Location details */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-slate-900/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <Navigation className="w-4 h-4" />
                  <span className="text-sm">Coordinates</span>
                </div>
                <p className="text-white font-mono">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              </div>
              <div className="bg-slate-900/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">Accuracy</span>
                </div>
                <p className="text-white">{accuracy ? `${Math.round(accuracy)} meters` : 'Unknown'}</p>
              </div>
            </div>

            {/* Address */}
            {address && (
              <div className="bg-slate-900/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <Building2 className="w-4 h-4" />
                  <span className="text-sm">Address</span>
                </div>
                <p className="text-white">{address}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-12 h-12 border-2 border-primary-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-400">Getting your location...</p>
            </div>
          </div>
        )}
      </div>

      {/* Nearest Police Station */}
      {nearestStation && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-400" />
            Nearest Police Station
          </h2>

          <div className="bg-slate-900/50 rounded-xl p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-white font-semibold">{nearestStation.name}</h3>
                <p className="text-slate-400 text-sm mt-1">{nearestStation.address}</p>

                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                  {distance && (
                    <span className="flex items-center gap-1.5 text-primary-400">
                      <Navigation className="w-4 h-4" />
                      {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`} away
                    </span>
                  )}
                  {nearestStation.phone && (
                    <a href={`tel:${nearestStation.phone}`} className="flex items-center gap-1.5 text-green-400 hover:text-green-300">
                      <Phone className="w-4 h-4" />
                      {nearestStation.phone}
                    </a>
                  )}
                  {nearestStation.is_24_hours && (
                    <span className="flex items-center gap-1.5 text-amber-400">
                      <Clock className="w-4 h-4" />
                      24/7
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => openStationInMaps(nearestStation)}
                className="p-3 bg-primary-500/20 hover:bg-primary-500/30 text-primary-400 rounded-lg transition"
              >
                <MapPin className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Police Stations */}
      {policeStations.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Nearby Police Stations</h2>

          <div className="space-y-3">
            {policeStations.map((station) => {
              const stationDistance = latitude && longitude
                ? calculateDistance(latitude, longitude, station.latitude, station.longitude)
                : null;

              return (
                <div
                  key={station.id}
                  className="bg-slate-900/50 rounded-xl p-4 hover:bg-slate-900/70 transition cursor-pointer"
                  onClick={() => openStationInMaps(station)}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-white font-medium">{station.name}</h3>
                        {station.is_24_hours && (
                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded-full">
                            24/7
                          </span>
                        )}
                      </div>
                      <p className="text-slate-400 text-sm truncate">{station.address}</p>
                    </div>
                    {stationDistance && (
                      <span className="text-primary-400 text-sm flex-shrink-0">
                        {stationDistance < 1 ? `${Math.round(stationDistance * 1000)}m` : `${stationDistance.toFixed(1)}km`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
