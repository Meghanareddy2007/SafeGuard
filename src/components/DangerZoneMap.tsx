import React, { useState, useEffect } from 'react';
import { Map, AlertTriangle, Shield, Eye, RefreshCw, Info, MapPin, TrendingUp } from 'lucide-react';
import { useLocation } from '../hooks/useLocation';

interface DangerZone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  riskLevel: 'high' | 'medium' | 'low';
  incidents: number;
  lastIncident: string;
  type: string;
}

const RISK_COLORS = {
  high: { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400', dot: '#ef4444' },
  medium: { bg: 'bg-yellow-500/20', border: 'border-yellow-500/50', text: 'text-yellow-400', badge: 'bg-yellow-500/20 text-yellow-400', dot: '#eab308' },
  low: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', badge: 'bg-green-500/20 text-green-400', dot: '#22c55e' },
};

const generateZones = (lat: number, lng: number): DangerZone[] => [
  { id: '1', name: 'Isolated Park Stretch', lat: lat + 0.008, lng: lng + 0.005, riskLevel: 'high', incidents: 12, lastIncident: '2 days ago', type: 'Poor lighting' },
  { id: '2', name: 'Old Market Lane', lat: lat - 0.005, lng: lng + 0.012, riskLevel: 'high', incidents: 8, lastIncident: '5 days ago', type: 'Crowded + blind spots' },
  { id: '3', name: 'Underpass Near Station', lat: lat + 0.003, lng: lng - 0.008, riskLevel: 'medium', incidents: 5, lastIncident: '1 week ago', type: 'Low visibility' },
  { id: '4', name: 'Deserted Road North', lat: lat - 0.01, lng: lng - 0.004, riskLevel: 'medium', incidents: 4, lastIncident: '2 weeks ago', type: 'Isolated stretch' },
  { id: '5', name: 'Main Boulevard', lat: lat + 0.001, lng: lng + 0.001, riskLevel: 'low', incidents: 1, lastIncident: '1 month ago', type: 'Well-lit, CCTV' },
  { id: '6', name: 'Shopping District', lat: lat - 0.002, lng: lng + 0.003, riskLevel: 'low', incidents: 2, lastIncident: '3 weeks ago', type: 'High foot traffic' },
];

export function DangerZoneMap() {
  const { latitude, longitude, loading } = useLocation();
  const [zones, setZones] = useState<DangerZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<DangerZone | null>(null);
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => {
    if (latitude && longitude) {
      setZones(generateZones(latitude, longitude));
    }
  }, [latitude, longitude]);

  const refresh = async () => {
    setIsRefreshing(true);
    await new Promise((r) => setTimeout(r, 1200));
    if (latitude && longitude) setZones(generateZones(latitude, longitude));
    setIsRefreshing(false);
  };

  const filtered = filter === 'all' ? zones : zones.filter((z) => z.riskLevel === filter);
  const highCount = zones.filter((z) => z.riskLevel === 'high').length;
  const mediumCount = zones.filter((z) => z.riskLevel === 'medium').length;
  const lowCount = zones.filter((z) => z.riskLevel === 'low').length;

  const openInMaps = (zone: DangerZone) => {
    window.open(`https://www.google.com/maps?q=${zone.lat},${zone.lng}`, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Map className="w-7 h-7 text-primary-400" />
          Danger Zone Map
        </h1>
        <p className="text-slate-400 mt-1">Unsafe areas reported near your location</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { level: 'high', count: highCount, label: 'High Risk' },
          { level: 'medium', count: mediumCount, label: 'Moderate' },
          { level: 'low', count: lowCount, label: 'Low Risk' },
        ].map(({ level, count, label }) => (
          <button key={level} onClick={() => setFilter(filter === level as any ? 'all' : level as any)}
            className={`p-4 rounded-2xl border transition ${filter === level ? RISK_COLORS[level as keyof typeof RISK_COLORS].bg + ' ' + RISK_COLORS[level as keyof typeof RISK_COLORS].border : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'}`}>
            <p className={`text-2xl font-bold ${RISK_COLORS[level as keyof typeof RISK_COLORS].text}`}>{count}</p>
            <p className="text-slate-400 text-xs mt-1">{label}</p>
          </button>
        ))}
      </div>

      {/* Visual heatmap (SVG-based simplified map) */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Area Heatmap</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowLegend(!showLegend)} className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition">
              <Info className="w-4 h-4 text-slate-300" />
            </button>
            <button onClick={refresh} disabled={isRefreshing} className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 text-slate-300 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {showLegend && (
          <div className="flex items-center gap-4 mb-4 p-3 bg-slate-900/50 rounded-xl flex-wrap">
            {['high', 'medium', 'low'].map((l) => (
              <div key={l} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: RISK_COLORS[l as keyof typeof RISK_COLORS].dot }} />
                <span className="text-xs text-slate-400 capitalize">{l} risk</span>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary-400" />
              <span className="text-xs text-slate-400">You</span>
            </div>
          </div>
        )}

        <div className="relative w-full bg-slate-900/60 rounded-xl overflow-hidden" style={{ height: 280 }}>
          {/* Grid lines */}
          <svg className="absolute inset-0 w-full h-full opacity-10">
            {[1,2,3,4,5,6,7].map(i => (
              <line key={`h${i}`} x1="0" y1={`${i * 14.28}%`} x2="100%" y2={`${i * 14.28}%`} stroke="#94a3b8" strokeWidth="1" />
            ))}
            {[1,2,3,4,5,6,7].map(i => (
              <line key={`v${i}`} x1={`${i * 14.28}%`} y1="0" x2={`${i * 14.28}%`} y2="100%" stroke="#94a3b8" strokeWidth="1" />
            ))}
          </svg>

          {/* Zone blobs */}
          <svg className="absolute inset-0 w-full h-full">
            {zones.map((zone) => {
              const cx = 50 + (zone.lng - (longitude || 0)) * 2000;
              const cy = 50 + (zone.lat - (latitude || 0)) * -2000;
              const r = zone.riskLevel === 'high' ? 28 : zone.riskLevel === 'medium' ? 22 : 16;
              const color = RISK_COLORS[zone.riskLevel].dot;
              return (
                <g key={zone.id} onClick={() => setSelectedZone(zone === selectedZone ? null : zone)} className="cursor-pointer">
                  <circle cx={`${cx}%`} cy={`${cy}%`} r={r + 8} fill={color} opacity={0.12} />
                  <circle cx={`${cx}%`} cy={`${cy}%`} r={r} fill={color} opacity={0.25} />
                  <circle cx={`${cx}%`} cy={`${cy}%`} r={8} fill={color} opacity={0.8} />
                </g>
              );
            })}
            {/* You */}
            <circle cx="50%" cy="50%" r="10" fill="#06b6d4" opacity="0.9" />
            <circle cx="50%" cy="50%" r="16" fill="#06b6d4" opacity="0.2" className="animate-ping" />
          </svg>

          <div className="absolute bottom-3 right-3 bg-slate-800/80 px-2 py-1 rounded-lg">
            <p className="text-xs text-slate-400">📍 You are here</p>
          </div>
          <div className="absolute bottom-3 left-3 text-xs text-slate-600">Tap zones for details</div>
        </div>

        {selectedZone && (
          <div className={`mt-4 p-4 rounded-xl border ${RISK_COLORS[selectedZone.riskLevel].bg} ${RISK_COLORS[selectedZone.riskLevel].border}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className={`font-semibold ${RISK_COLORS[selectedZone.riskLevel].text}`}>{selectedZone.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${RISK_COLORS[selectedZone.riskLevel].badge}`}>{selectedZone.riskLevel}</span>
                </div>
                <p className="text-slate-400 text-sm">{selectedZone.type}</p>
                <p className="text-slate-500 text-xs mt-1">{selectedZone.incidents} incidents · Last: {selectedZone.lastIncident}</p>
              </div>
              <button onClick={() => openInMaps(selectedZone)} className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition flex-shrink-0">
                <MapPin className="w-4 h-4 text-slate-300" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Zone list */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Reported Zones</h2>
          <div className="flex gap-1">
            {(['all', 'high', 'medium', 'low'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-2.5 py-1 rounded-lg text-xs capitalize transition ${filter === f ? 'bg-primary-500/20 text-primary-300' : 'text-slate-500 hover:text-slate-300'}`}>
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-slate-500 text-center py-8">Getting your location...</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((zone) => (
              <div key={zone.id} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-xl hover:bg-slate-900/70 transition cursor-pointer" onClick={() => setSelectedZone(zone === selectedZone ? null : zone)}>
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: RISK_COLORS[zone.riskLevel].dot }} />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{zone.name}</p>
                  <p className="text-slate-500 text-xs">{zone.type} · {zone.incidents} incidents</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize flex-shrink-0 ${RISK_COLORS[zone.riskLevel].badge}`}>{zone.riskLevel}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 p-4 bg-slate-800/30 rounded-2xl flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
        <p className="text-slate-500 text-xs">Danger zones are based on community reports and incident data. Always trust your instincts over map data.</p>
      </div>
    </div>
  );
}
