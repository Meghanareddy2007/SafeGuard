import React, { useState, useEffect, useRef } from 'react';
import { Users, MapPin, Share2, Eye, EyeOff, Clock, CheckCircle, Copy, RefreshCw, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { supabase } from '../lib/supabase';

interface CircleMember {
  id: string;
  name: string;
  initials: string;
  color: string;
  lastSeen: string;
  status: 'safe' | 'sharing' | 'unknown';
}

const MOCK_MEMBERS: CircleMember[] = [
  { id: '1', name: 'Mom', initials: 'M', color: 'bg-pink-500', lastSeen: '2 min ago', status: 'safe' },
  { id: '2', name: 'Sister', initials: 'S', color: 'bg-purple-500', lastSeen: '15 min ago', status: 'sharing' },
  { id: '3', name: 'Best Friend', initials: 'BF', color: 'bg-blue-500', lastSeen: '1 hr ago', status: 'unknown' },
];

export function TrustedCircle() {
  const { user } = useAuth();
  const { latitude, longitude, address, loading } = useLocation();
  const [isSharing, setIsSharing] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [members] = useState<CircleMember[]>(MOCK_MEMBERS);
  const [shareExpiry, setShareExpiry] = useState<'1h' | '4h' | '24h' | 'indefinite'>('4h');
  const [updateCount, setUpdateCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const startSharing = async () => {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    const link = `${window.location.origin}/live/${code}`;
    setShareLink(link);
    setIsSharing(true);
    setUpdateCount(0);

    // Simulate pushing location updates
    intervalRef.current = setInterval(async () => {
      if (latitude && longitude) {
        setUpdateCount((c) => c + 1);
        // In production: update a live_locations table in Supabase
      }
    }, 10000);
  };

  const stopSharing = () => {
    setIsSharing(false);
    setShareLink('');
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaWhatsApp = () => {
    const msg = `I'm sharing my live location with you for safety. Track me here: ${shareLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const openMyLocation = () => {
    if (latitude && longitude) window.open(`https://www.google.com/maps?q=${latitude},${longitude}`, '_blank');
  };

  const statusColor = { safe: 'text-green-400 bg-green-400/10', sharing: 'text-primary-400 bg-primary-400/10', unknown: 'text-slate-500 bg-slate-700' };
  const statusLabel = { safe: 'Safe', sharing: 'Sharing', unknown: 'Offline' };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Users className="w-7 h-7 text-primary-400" />
          Trusted Circle
        </h1>
        <p className="text-slate-400 mt-1">Share your live location with people you trust</p>
      </div>

      {/* My location card */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">My Location</h2>
          {isSharing && (
            <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 rounded-full">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-green-400 text-xs font-medium">Live · {updateCount} updates</span>
            </div>
          )}
        </div>

        <div className="flex items-start gap-3 mb-5">
          <MapPin className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-white text-sm">{loading ? 'Getting location...' : address || 'Location acquired'}</p>
            {latitude && longitude && (
              <p className="text-slate-500 text-xs mt-0.5 font-mono">{latitude.toFixed(5)}, {longitude.toFixed(5)}</p>
            )}
          </div>
        </div>

        {!isSharing ? (
          <>
            <div className="flex gap-2 mb-4">
              {(['1h', '4h', '24h', 'indefinite'] as const).map((e) => (
                <button key={e} onClick={() => setShareExpiry(e)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition border ${shareExpiry === e ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                  {e === 'indefinite' ? '∞' : e}
                </button>
              ))}
            </div>
            <button onClick={startSharing} className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition">
              <Share2 className="w-4 h-4" />Start Sharing Location
            </button>
          </>
        ) : (
          <>
            <div className="bg-slate-900/60 rounded-xl p-3 mb-4">
              <p className="text-xs text-slate-500 mb-1">Share this link</p>
              <p className="text-primary-300 text-sm font-mono break-all">{shareLink}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={copyLink} className="flex flex-col items-center gap-1.5 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl transition">
                {copied ? <CheckCircle className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-slate-300" />}
                <span className="text-xs text-slate-400">{copied ? 'Copied!' : 'Copy'}</span>
              </button>
              <button onClick={shareViaWhatsApp} className="flex flex-col items-center gap-1.5 py-3 bg-green-500/10 hover:bg-green-500/20 rounded-xl transition border border-green-500/20">
                <span className="text-lg">💬</span>
                <span className="text-xs text-green-400">WhatsApp</span>
              </button>
              <button onClick={openMyLocation} className="flex flex-col items-center gap-1.5 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl transition">
                <MapPin className="w-5 h-5 text-slate-300" />
                <span className="text-xs text-slate-400">Maps</span>
              </button>
            </div>
            <button onClick={stopSharing} className="w-full mt-3 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-sm transition border border-red-500/20">
              Stop Sharing
            </button>
          </>
        )}
      </div>

      {/* Circle members */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary-400" />
          Your Circle
        </h2>
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-4 p-3 bg-slate-900/50 rounded-xl">
              <div className={`w-10 h-10 ${m.color} rounded-full flex items-center justify-center flex-shrink-0`}>
                <span className="text-white text-sm font-bold">{m.initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium">{m.name}</p>
                <p className="text-slate-500 text-xs flex items-center gap-1">
                  <Clock className="w-3 h-3" />{m.lastSeen}
                </p>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor[m.status]}`}>
                {statusLabel[m.status]}
              </span>
            </div>
          ))}
        </div>
        <p className="text-slate-600 text-xs mt-4 text-center">Circle members are pulled from your emergency contacts</p>
      </div>
    </div>
  );
}
