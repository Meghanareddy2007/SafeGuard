import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Smartphone, Shield, AlertTriangle, CheckCircle, Settings, Zap, Activity } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { supabase } from '../lib/supabase';

type ShakeState = 'idle' | 'active' | 'triggered' | 'cooldown';

export function ShakeSOS() {
  const { user } = useAuth();
  const { latitude, longitude, address } = useLocation();
  const [shakeState, setShakeState] = useState<ShakeState>('idle');
  const [sensitivity, setSensitivity] = useState(15);
  const [shakeCount, setShakeCount] = useState(0);
  const [requiredShakes, setRequiredShakes] = useState(3);
  const [alertSent, setAlertSent] = useState(false);
  const [supported, setSupported] = useState(true);
  const [accelData, setAccelData] = useState({ x: 0, y: 0, z: 0 });
  const lastShakeRef = useRef(0);
  const shakeCountRef = useRef(0);
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0 });
  const isActiveRef = useRef(false);

  const triggerSOS = useCallback(async () => {
    setShakeState('triggered');
    try {
      await supabase.from('emergency_alerts').insert({
        user_id: user?.id, latitude, longitude, address, status: 'active',
        notes: 'SOS triggered by phone shake gesture',
      });
      setAlertSent(true);
    } catch (e) {}
    setTimeout(() => { setShakeState('cooldown'); setTimeout(() => { setShakeState('active'); setShakeCount(0); shakeCountRef.current = 0; setAlertSent(false); }, 5000); }, 3000);
  }, [user, latitude, longitude, address]);

  const handleMotion = useCallback((e: DeviceMotionEvent) => {
    if (!isActiveRef.current) return;
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const x = acc.x || 0, y = acc.y || 0, z = acc.z || 0;
    setAccelData({ x: Math.abs(x), y: Math.abs(y), z: Math.abs(z) });
    const dx = Math.abs(x - lastAccelRef.current.x);
    const dy = Math.abs(y - lastAccelRef.current.y);
    const dz = Math.abs(z - lastAccelRef.current.z);
    lastAccelRef.current = { x, y, z };
    const magnitude = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const now = Date.now();
    if (magnitude > sensitivity && now - lastShakeRef.current > 500) {
      lastShakeRef.current = now;
      shakeCountRef.current += 1;
      setShakeCount(shakeCountRef.current);
      if (shakeCountRef.current >= requiredShakes) {
        shakeCountRef.current = 0;
        triggerSOS();
      }
    }
  }, [sensitivity, requiredShakes, triggerSOS]);

  const startDetection = async () => {
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      try {
        const perm = await (DeviceMotionEvent as any).requestPermission();
        if (perm !== 'granted') { setSupported(false); return; }
      } catch (e) { setSupported(false); return; }
    }
    isActiveRef.current = true;
    setShakeState('active');
    setShakeCount(0);
    shakeCountRef.current = 0;
    window.addEventListener('devicemotion', handleMotion);
  };

  const stopDetection = () => {
    isActiveRef.current = false;
    setShakeState('idle');
    window.removeEventListener('devicemotion', handleMotion);
  };

  useEffect(() => {
    if (!('DeviceMotionEvent' in window)) setSupported(false);
    return () => { isActiveRef.current = false; window.removeEventListener('devicemotion', handleMotion); };
  }, [handleMotion]);

  const isActive = shakeState === 'active';
  const progress = Math.min((shakeCount / requiredShakes) * 100, 100);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Smartphone className="w-7 h-7 text-primary-400" />
          Shake to SOS
        </h1>
        <p className="text-slate-400 mt-1">Shake your phone rapidly to trigger an emergency alert</p>
      </div>

      {!supported && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-5 mb-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <p className="text-yellow-300 text-sm">Motion detection not available on this device/browser. Try on a mobile device using Chrome.</p>
        </div>
      )}

      {shakeState === 'triggered' && (
        <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-4">
            <Zap className="w-8 h-8 text-red-400" />
            <div>
              <p className="text-red-300 font-bold text-lg">🚨 SOS Triggered!</p>
              {alertSent && <p className="text-green-400 text-sm flex items-center gap-1 mt-1"><CheckCircle className="w-4 h-4" />Emergency alert sent</p>}
            </div>
          </div>
        </div>
      )}

      {/* Main button */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 mb-6 flex flex-col items-center">
        <div className="relative mb-6">
          {isActive && <div className="absolute inset-0 rounded-full bg-primary-500/20 animate-ping scale-150" />}
          <div className={`relative w-32 h-32 rounded-full flex flex-col items-center justify-center transition-all ${
            isActive ? 'bg-primary-500/20 border-2 border-primary-500' :
            shakeState === 'triggered' ? 'bg-red-500/20 border-2 border-red-500' :
            'bg-slate-700 border-2 border-slate-600'
          }`}>
            <Smartphone className={`w-10 h-10 mb-1 ${isActive ? 'text-primary-400' : shakeState === 'triggered' ? 'text-red-400' : 'text-slate-400'} ${isActive ? 'animate-bounce' : ''}`} />
            {isActive && <p className="text-primary-400 text-xs font-bold">{shakeCount}/{requiredShakes}</p>}
          </div>
        </div>

        {isActive && (
          <div className="w-full max-w-xs mb-4">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-center text-slate-400 text-xs mt-2">Shake {requiredShakes - shakeCount} more times</p>
          </div>
        )}

        {isActive && (
          <div className="flex items-center gap-4 mb-4 text-xs text-slate-600">
            <span>X: {accelData.x.toFixed(1)}</span>
            <span>Y: {accelData.y.toFixed(1)}</span>
            <span>Z: {accelData.z.toFixed(1)}</span>
          </div>
        )}

        <p className={`text-lg font-semibold mb-4 ${isActive ? 'text-primary-300' : shakeState === 'cooldown' ? 'text-yellow-300' : 'text-slate-300'}`}>
          {isActive ? 'Shake detection active' : shakeState === 'cooldown' ? 'Cooling down...' : shakeState === 'triggered' ? 'Alert sent!' : 'Detection inactive'}
        </p>

        <button onClick={isActive ? stopDetection : startDetection} disabled={!supported || shakeState === 'triggered' || shakeState === 'cooldown'}
          className={`px-8 py-3 rounded-xl font-semibold transition ${isActive ? 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30' : 'bg-primary-500 hover:bg-primary-600 text-white'} disabled:opacity-50`}>
          {isActive ? 'Stop Detection' : 'Start Detection'}
        </button>
      </div>

      {/* Settings */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-4">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2"><Settings className="w-4 h-4 text-primary-400" />Settings</h2>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between mb-2"><label className="text-sm text-slate-300">Sensitivity</label><span className="text-sm text-primary-400">{sensitivity > 20 ? 'Low' : sensitivity > 12 ? 'Medium' : 'High'}</span></div>
            <input type="range" min={5} max={30} value={sensitivity} onChange={(e) => setSensitivity(Number(e.target.value))} className="w-full accent-primary-500" />
          </div>
          <div>
            <div className="flex justify-between mb-2"><label className="text-sm text-slate-300">Shakes required to trigger</label><span className="text-sm text-primary-400">{requiredShakes}</span></div>
            <input type="range" min={2} max={8} value={requiredShakes} onChange={(e) => setRequiredShakes(Number(e.target.value))} className="w-full accent-primary-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
