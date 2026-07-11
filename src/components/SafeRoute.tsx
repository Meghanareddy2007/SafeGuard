import React, { useState, useEffect, useRef } from 'react';
import {
  Navigation,
  MapPin,
  Search,
  Shield,
  AlertTriangle,
  Clock,
  Star,
  ChevronRight,
  Loader,
  X,
  Route,
  Building2,
  Lightbulb,
} from 'lucide-react';
import { useLocation } from '../hooks/useLocation';

interface RouteStep {
  instruction: string;
  distance: string;
  duration: string;
  isSafe: boolean;
  tip?: string;
}

interface SafePlace {
  name: string;
  type: 'police' | 'hospital' | 'store' | 'metro';
  distance: string;
  isOpen: boolean;
}

const SAFETY_TIPS = [
  'Stay on well-lit main roads especially after dark',
  'Share your live location with a trusted contact',
  'Prefer routes with CCTV coverage and foot traffic',
  'Avoid shortcuts through isolated lanes or parks at night',
  'Keep emergency contacts ready on speed dial',
  'Trust your instincts — if a route feels unsafe, change it',
];

const PLACE_TYPE_COLORS: Record<string, string> = {
  police: 'text-blue-400 bg-blue-400/10',
  hospital: 'text-red-400 bg-red-400/10',
  store: 'text-green-400 bg-green-400/10',
  metro: 'text-yellow-400 bg-yellow-400/10',
};

const PLACE_TYPE_LABELS: Record<string, string> = {
  police: 'Police Station',
  hospital: 'Hospital',
  store: '24hr Store',
  metro: 'Metro/Bus Stop',
};

export function SafeRoute() {
  const { latitude, longitude, address, loading: locLoading } = useLocation();
  const [destination, setDestination] = useState('');
  const [isCalculating, setIsCalculating] = useState(false);
  const [routeSteps, setRouteSteps] = useState<RouteStep[]>([]);
  const [safePlaces, setSafePlaces] = useState<SafePlace[]>([]);
  const [safetyScore, setSafetyScore] = useState<number | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [routeGenerated, setRouteGenerated] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'night'>('day');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const hour = new Date().getHours();
    setTimeOfDay(hour >= 6 && hour < 20 ? 'day' : 'night');
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % SAFETY_TIPS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const generateMockRoute = (dest: string): RouteStep[] => {
    const isNight = timeOfDay === 'night';
    return [
      {
        instruction: `Head north on your current street toward ${dest}`,
        distance: '0.3 km',
        duration: '4 min',
        isSafe: true,
        tip: 'Well-lit road with CCTV coverage',
      },
      {
        instruction: 'Turn right onto Main Road — stay on the footpath',
        distance: '1.2 km',
        duration: '15 min',
        isSafe: true,
        tip: 'Busy commercial area, good foot traffic',
      },
      {
        instruction: isNight
          ? '⚠️ Avoid the shortcut via Park Lane — poorly lit at night'
          : 'Continue straight — Park Lane shortcut available',
        distance: '0.5 km',
        duration: '6 min',
        isSafe: !isNight,
        tip: isNight ? 'Recommended: Take the longer but safer main road' : undefined,
      },
      {
        instruction: `Turn left at the signal toward ${dest}`,
        distance: '0.4 km',
        duration: '5 min',
        isSafe: true,
        tip: 'Police chowki on this stretch',
      },
      {
        instruction: `Arrive at ${dest}`,
        distance: '0 km',
        duration: '0 min',
        isSafe: true,
      },
    ];
  };

  const generateMockSafePlaces = (): SafePlace[] => [
    { name: 'City Police Station', type: 'police', distance: '0.4 km', isOpen: true },
    { name: 'Apollo Hospital', type: 'hospital', distance: '0.9 km', isOpen: true },
    { name: '24hr Medical Store', type: 'store', distance: '0.2 km', isOpen: true },
    { name: 'Metro Station', type: 'metro', distance: '0.6 km', isOpen: timeOfDay === 'day' },
  ];

  const handleGenerateRoute = async () => {
    if (!destination.trim()) return;
    setIsCalculating(true);
    setRouteGenerated(false);

    await new Promise((r) => setTimeout(r, 1800));

    const steps = generateMockRoute(destination);
    const unsafe = steps.filter((s) => !s.isSafe).length;
    const score = Math.max(60, 100 - unsafe * 20 - (timeOfDay === 'night' ? 10 : 0));

    setRouteSteps(steps);
    setSafePlaces(generateMockSafePlaces());
    setSafetyScore(score);
    setIsCalculating(false);
    setRouteGenerated(true);
  };

  const scoreColor =
    safetyScore !== null
      ? safetyScore >= 80
        ? 'text-green-400'
        : safetyScore >= 60
        ? 'text-yellow-400'
        : 'text-red-400'
      : '';

  const scoreLabel =
    safetyScore !== null
      ? safetyScore >= 80
        ? 'Safe Route'
        : safetyScore >= 60
        ? 'Moderate Risk'
        : 'Use Caution'
      : '';

  const openInGoogleMaps = () => {
    if (latitude && longitude && destination) {
      const url = `https://www.google.com/maps/dir/${latitude},${longitude}/${encodeURIComponent(destination)}`;
      window.open(url, '_blank');
    } else if (destination) {
      window.open(`https://www.google.com/maps/dir//${encodeURIComponent(destination)}`, '_blank');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Route className="w-7 h-7 text-primary-400" />
          Safe Route Planner
        </h1>
        <p className="text-slate-400 mt-1">
          Plan your journey with safety-first routing
        </p>
      </div>

      {/* Time of day indicator */}
      <div className={`flex items-center gap-2 px-4 py-2 rounded-xl mb-4 w-fit ${
        timeOfDay === 'night'
          ? 'bg-slate-700/60 text-slate-300'
          : 'bg-primary-500/10 text-primary-300'
      }`}>
        <Clock className="w-4 h-4" />
        <span className="text-sm font-medium">
          {timeOfDay === 'night' ? '🌙 Night mode — extra safety alerts enabled' : '☀️ Daytime — standard safety routing'}
        </span>
      </div>

      {/* Search box */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <div className="mb-4">
          {/* From */}
          <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-xl mb-3">
            <div className="w-3 h-3 rounded-full bg-primary-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-slate-500 mb-0.5">From</p>
              <p className="text-white text-sm truncate">
                {locLoading ? 'Getting your location...' : address || `${latitude?.toFixed(4)}, ${longitude?.toFixed(4)}` || 'Your current location'}
              </p>
            </div>
            {locLoading && <Loader className="w-4 h-4 text-slate-500 animate-spin flex-shrink-0" />}
          </div>

          {/* To */}
          <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-xl">
            <div className="w-3 h-3 rounded-full bg-danger-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-slate-500 mb-0.5">To</p>
              <input
                ref={inputRef}
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateRoute()}
                placeholder="Enter destination..."
                className="w-full bg-transparent text-white text-sm placeholder-slate-600 focus:outline-none"
              />
            </div>
            {destination && (
              <button onClick={() => { setDestination(''); setRouteGenerated(false); }}>
                <X className="w-4 h-4 text-slate-500 hover:text-slate-300" />
              </button>
            )}
          </div>
        </div>

        <button
          onClick={handleGenerateRoute}
          disabled={!destination.trim() || isCalculating}
          className="w-full py-3 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition"
        >
          {isCalculating ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Calculating safest route...
            </>
          ) : (
            <>
              <Shield className="w-4 h-4" />
              Find Safe Route
            </>
          )}
        </button>
      </div>

      {/* Safety Score + Open Maps */}
      {routeGenerated && safetyScore !== null && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-900 flex items-center justify-center border-2 border-primary-700/50">
                <span className={`text-xl font-bold ${scoreColor}`}>{safetyScore}</span>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Safety Score</p>
                <p className={`text-lg font-bold ${scoreColor}`}>{scoreLabel}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {routeSteps.filter(s => !s.isSafe).length} caution points on this route
                </p>
              </div>
            </div>
            <button
              onClick={openInGoogleMaps}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-500/20 hover:bg-primary-500/30 text-primary-400 rounded-xl transition text-sm font-medium"
            >
              <Navigation className="w-4 h-4" />
              Open in Google Maps
            </button>
          </div>
        </div>
      )}

      {/* Route Steps */}
      {routeGenerated && routeSteps.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary-400" />
            Turn-by-Turn Route
          </h2>

          <div className="space-y-3">
            {routeSteps.map((step, i) => (
              <div
                key={i}
                className={`rounded-xl p-4 border ${
                  step.isSafe
                    ? 'bg-slate-900/50 border-primary-700/40'
                    : 'bg-red-500/5 border-red-500/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5 ${
                    step.isSafe ? 'bg-primary-500/20 text-primary-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {i + 1 === routeSteps.length ? <MapPin className="w-3.5 h-3.5" /> : i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${step.isSafe ? 'text-white' : 'text-red-300'}`}>
                      {step.instruction}
                    </p>
                    {step.tip && (
                      <p className={`text-xs mt-1 flex items-center gap-1 ${step.isSafe ? 'text-green-400' : 'text-yellow-400'}`}>
                        {step.isSafe ? <Shield className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        {step.tip}
                      </p>
                    )}
                  </div>
                  {step.distance !== '0 km' && (
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-slate-400">{step.distance}</p>
                      <p className="text-xs text-slate-500">{step.duration}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safe Places Nearby */}
      {routeGenerated && safePlaces.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-400" />
            Safe Places Along Route
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {safePlaces.map((place, i) => (
              <div key={i} className="bg-slate-900/50 rounded-xl p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${PLACE_TYPE_COLORS[place.type]}`}>
                  <Shield className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{place.name}</p>
                  <p className="text-slate-500 text-xs">{PLACE_TYPE_LABELS[place.type]} · {place.distance}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                  place.isOpen ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-500'
                }`}>
                  {place.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safety Tips Ticker */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-yellow-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <Lightbulb className="w-4 h-4 text-yellow-400" />
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-xs text-slate-500 mb-0.5">Safety Tip</p>
            <p
              key={tipIndex}
              className="text-sm text-slate-300 transition-all"
              style={{ animation: 'fadeIn 0.5s ease' }}
            >
              {SAFETY_TIPS[tipIndex]}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
