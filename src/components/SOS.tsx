import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AlertTriangle, X, MapPin, Radio, Check, AlertCircle, Phone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import type { EmergencyContact, PoliceStation, EmergencyAlert } from '../lib/supabase';

type SOSState = 'idle' | 'countdown' | 'active';

export function SOS() {
  const { user } = useAuth();
  const { latitude, longitude, accuracy, address, loading: locationLoading, refresh: refreshLocation } = useLocation();

  const [sosState, setSosState] = useState<SOSState>('idle');
  const [countdown, setCountdown] = useState(3);
  const [activeAlert, setActiveAlert] = useState<EmergencyAlert | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>([]);
  const [notifiedContacts, setNotifiedContacts] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const countdownIntervalRef = useRef<number | null>(null);

  // Fetch contacts and police stations
  useEffect(() => {
    if (user) {
      fetchContacts();
      fetchPoliceStations();
    }
  }, [user]);

  const fetchContacts = async () => {
    const { data } = await supabase
      .from('emergency_contacts')
      .select('*')
      .order('is_primary', { ascending: false });
    if (data) setContacts(data);
  };

  const fetchPoliceStations = async () => {
    const { data } = await supabase
      .from('police_stations')
      .select('*');
    if (data) setPoliceStations(data);
  };

  // Start countdown
  const startSOS = () => {
    setSosState('countdown');
    setCountdown(3);
    setError(null);
    refreshLocation();

    countdownIntervalRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
          }
          triggerSOS();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Cancel countdown
  const cancelSOS = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    setSosState('idle');
    setCountdown(3);
  };

  // Trigger actual SOS
  const triggerSOS = useCallback(async () => {
    if (!user) return;

    setSosState('active');

    try {
      // Create emergency alert
      const { data: alert, error: alertError } = await supabase
        .from('emergency_alerts')
        .insert({
          user_id: user.id,
          latitude,
          longitude,
          address,
          accuracy,
          status: 'active',
        })
        .select()
        .single();

      if (alertError) throw alertError;
      if (!alert) throw new Error('Failed to create alert');

      setActiveAlert(alert);

      // Notify emergency contacts
      await notifyContacts(alert.id);

      // Find nearest police station and notify
      await notifyNearestPolice(alert.id);

      // Start audio recording
      startAudioRecording();

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger SOS');
      setSosState('idle');
    }
  }, [user, latitude, longitude, address, accuracy]);

  // Notify emergency contacts
  const notifyContacts = async (alertId: string) => {
    for (const contact of contacts) {
      const methods = [];
      if (contact.notify_sms) methods.push('sms');
      if (contact.notify_email) methods.push('email');
      if (contact.notify_push) methods.push('push');

      for (const method of methods) {
        await supabase.from('alert_deliveries').insert({
          alert_id: alertId,
          contact_id: contact.id,
          delivery_method: method,
          status: 'sent',
          sent_at: new Date().toISOString(),
        });
        setNotifiedContacts((prev) => [...prev, contact.id]);
      }
    }
  };

  // Notify nearest police station
  const notifyNearestPolice = async (alertId: string) => {
    if (!latitude || !longitude || policeStations.length === 0) return;

    // Find nearest police station
    let nearestStation = policeStations[0];
    let minDistance = Infinity;

    for (const station of policeStations) {
      const distance = calculateDistance(
        latitude, longitude,
        station.latitude, station.longitude
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearestStation = station;
      }
    }

    // In a real app, we would send notification to police
    console.log('Notifying nearest police station:', nearestStation.name);
  };

  // Calculate distance between two coordinates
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

  // Start audio recording
  const startAudioRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
    } catch (err) {
      console.error('Failed to start audio recording:', err);
    }
  };

  // Stop audio recording
  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  // Resolve alert
  const resolveAlert = async () => {
    if (!activeAlert) return;

    stopAudioRecording();

    const { error: updateError } = await supabase
      .from('emergency_alerts')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', activeAlert.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSosState('idle');
    setActiveAlert(null);
    setNotifiedContacts([]);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      stopAudioRecording();
    };
  }, []);

  return (
    <div className="max-w-2xl mx-auto">
      {error && (
        <div className="bg-danger-500/10 border border-danger-500/50 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
          <p className="text-danger-400">{error}</p>
        </div>
      )}

      {/* SOS Button Section */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 text-center">
        {sosState === 'idle' && (
          <>
            <h2 className="text-2xl font-bold text-white mb-2">Emergency SOS</h2>
            <p className="text-slate-400 mb-8">
              Press and hold the button to trigger an emergency alert
            </p>

            <button
              onClick={startSOS}
              className="relative w-56 h-56 mx-auto rounded-full bg-gradient-to-br from-danger-500 to-danger-700 shadow-lg shadow-danger-500/30 hover:shadow-danger-500/50 transition-all duration-300 group"
            >
              <div className="absolute inset-2 rounded-full bg-gradient-to-br from-danger-400 to-danger-600 flex items-center justify-center">
                <AlertTriangle className="w-24 h-24 text-white group-hover:scale-110 transition-transform" />
              </div>
            </button>

            <p className="text-slate-500 text-sm mt-6">
              Hold for 3 seconds to activate
            </p>
          </>
        )}

        {sosState === 'countdown' && (
          <>
            <h2 className="text-2xl font-bold text-white mb-2">Activating SOS...</h2>
            <p className="text-slate-400 mb-8">
              Tap cancel to abort emergency alert
            </p>

            <div className="relative w-56 h-56 mx-auto">
              <div className="absolute inset-0 rounded-full bg-danger-500/20 animate-ping" />
              <div className="relative w-56 h-56 rounded-full bg-danger-500 flex items-center justify-center">
                <span className="text-8xl font-bold text-white">{countdown}</span>
              </div>
            </div>

            <button
              onClick={cancelSOS}
              className="mt-8 flex items-center gap-2 mx-auto px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition"
            >
              <X className="w-5 h-5" />
              Cancel
            </button>
          </>
        )}

        {sosState === 'active' && (
          <>
            <h2 className="text-2xl font-bold text-danger-400 mb-2 flex items-center justify-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-danger-500"></span>
              </span>
              SOS ACTIVE
            </h2>
            <p className="text-slate-400 mb-6">
              Emergency alert has been sent to your contacts
            </p>

            {/* Location info */}
            {latitude && longitude && (
              <div className="bg-slate-900/50 rounded-xl p-4 mb-6 text-left">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">Your Location</p>
                    <p className="text-slate-400 text-sm">{address || `${latitude}, ${longitude}`}</p>
                    {accuracy && (
                      <p className="text-slate-500 text-xs mt-1">Accuracy: {Math.round(accuracy)}m</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Recording indicator */}
            <div className="flex items-center justify-center gap-2 text-danger-400 mb-6">
              <div className="w-2 h-2 bg-danger-500 rounded-full animate-pulse" />
              <Radio className="w-4 h-4" />
              <span className="text-sm font-medium">Recording Audio</span>
            </div>

            {/* Notified contacts */}
            {contacts.length > 0 && (
              <div className="bg-slate-900/50 rounded-xl p-4 mb-6">
                <p className="text-slate-400 text-sm mb-3">Emergency Contacts Notified</p>
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div key={contact.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                          <span className="text-primary-400 font-medium text-sm">
                            {contact.name[0].toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-white font-medium">{contact.name}</p>
                          <p className="text-slate-500 text-sm">{contact.relation}</p>
                        </div>
                      </div>
                      {notifiedContacts.includes(contact.id) ? (
                        <Check className="w-5 h-5 text-green-500" />
                      ) : (
                        <div className="w-5 h-5 border-2 border-slate-600 border-t-primary-400 rounded-full animate-spin" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={resolveAlert}
              className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              I'm Safe - End Emergency
            </button>
          </>
        )}
      </div>

      {/* Quick actions */}
      {sosState === 'idle' && (
        <div className="grid grid-cols-2 gap-4 mt-6">
          <button
            onClick={refreshLocation}
            disabled={locationLoading}
            className="bg-slate-800/50 backdrop-blur rounded-xl p-4 text-left hover:bg-slate-700/50 transition group"
          >
            <MapPin className="w-6 h-6 text-primary-400 mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-white font-medium">Update Location</p>
            <p className="text-slate-500 text-sm">
              {latitude ? 'Location acquired' : 'Getting location...'}
            </p>
          </button>

          <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 text-left">
            <Phone className="w-6 h-6 text-green-400 mb-2" />
            <p className="text-white font-medium">Quick Dial</p>
            <p className="text-slate-500 text-sm">Emergency: 911</p>
          </div>
        </div>
      )}

      {/* Status info */}
      {sosState === 'idle' && latitude && (
        <div className="mt-6 bg-slate-800/50 backdrop-blur rounded-xl p-4">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-white font-medium">Current Location</p>
              <p className="text-slate-400 text-sm">{address || `${latitude}, ${longitude}`}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
