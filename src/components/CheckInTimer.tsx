import React, { useState, useEffect, useRef } from 'react';
import { Timer, CheckCircle, AlertTriangle, Bell, Plus, Minus, Shield, Clock, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { supabase } from '../lib/supabase';

type TimerState = 'idle' | 'running' | 'warning' | 'expired';

const PRESET_TIMES = [
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
];

export function CheckInTimer() {
  const { user } = useAuth();
  const { latitude, longitude, address } = useLocation();
  const [timerState, setTimerState] = useState<TimerState>('idle');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tripNote, setTripNote] = useState('');
  const [alertTriggered, setAlertTriggered] = useState(false);
  const [checkInCount, setCheckInCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const startTimer = () => {
    setSecondsLeft(durationMinutes * 60);
    setTimerState('running');
    setAlertTriggered(false);
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          triggerExpired();
          return 0;
        }
        if (prev <= 60) setTimerState('warning');
        return prev - 1;
      });
    }, 1000);
  };

  const triggerExpired = async () => {
    setTimerState('expired');
    try {
      await supabase.from('emergency_alerts').insert({
        user_id: user?.id, latitude, longitude, address, status: 'active',
        notes: `Check-in timer expired. Trip: "${tripNote || 'No note provided'}"`,
      });
      setAlertTriggered(true);
    } catch (e) {}
  };

  const checkIn = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCheckInCount((c) => c + 1);
    setSecondsLeft(durationMinutes * 60);
    setTimerState('running');
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) { clearInterval(intervalRef.current!); triggerExpired(); return 0; }
        if (prev <= 60) setTimerState('warning');
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setTimerState('idle');
    setSecondsLeft(0);
    setAlertTriggered(false);
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const progress = timerState !== 'idle' ? ((durationMinutes * 60 - secondsLeft) / (durationMinutes * 60)) * 100 : 0;
  const circumference = 2 * Math.PI * 54;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Timer className="w-7 h-7 text-primary-400" />
          Safety Check-in Timer
        </h1>
        <p className="text-slate-400 mt-1">Set a timer — if you don't check in, contacts are auto-alerted</p>
      </div>

      {timerState === 'expired' && (
        <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-7 h-7 text-red-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-red-300 font-bold text-lg">⏰ Check-in Missed!</p>
              <p className="text-red-400/80 text-sm mt-1">You didn't check in on time.</p>
              {alertTriggered && <p className="text-green-400 text-sm mt-2 flex items-center gap-1"><CheckCircle className="w-4 h-4" />Emergency contacts have been alerted</p>}
            </div>
            <button onClick={stopTimer}><X className="w-5 h-5 text-slate-400 hover:text-slate-300" /></button>
          </div>
          <button onClick={checkIn} className="mt-4 w-full py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2">
            <CheckCircle className="w-5 h-5" />I'm Safe — Restart Timer
          </button>
        </div>
      )}

      {/* Timer display */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 mb-6 flex flex-col items-center">
        <div className="relative mb-6">
          <svg className="w-36 h-36 -rotate-90">
            <circle cx="72" cy="72" r="54" fill="none" stroke="#1e293b" strokeWidth="8" />
            <circle cx="72" cy="72" r="54" fill="none"
              stroke={timerState === 'warning' || timerState === 'expired' ? '#ef4444' : '#06b6d4'}
              strokeWidth="8" strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (circumference * progress) / 100}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {timerState === 'idle' ? (
              <Timer className="w-10 h-10 text-slate-500" />
            ) : (
              <>
                <span className={`text-2xl font-mono font-bold ${timerState === 'warning' ? 'text-red-400' : 'text-white'}`}>
                  {formatTime(secondsLeft)}
                </span>
                <span className="text-xs text-slate-500 mt-1">remaining</span>
              </>
            )}
          </div>
        </div>

        {timerState === 'idle' ? (
          <>
            <div className="flex items-center gap-4 mb-4">
              <button onClick={() => setDurationMinutes(Math.max(5, durationMinutes - 5))} className="w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded-full flex items-center justify-center transition">
                <Minus className="w-4 h-4 text-white" />
              </button>
              <span className="text-2xl font-bold text-white w-24 text-center">{durationMinutes} min</span>
              <button onClick={() => setDurationMinutes(Math.min(240, durationMinutes + 5))} className="w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded-full flex items-center justify-center transition">
                <Plus className="w-4 h-4 text-white" />
              </button>
            </div>
            <div className="flex gap-2 mb-6">
              {PRESET_TIMES.map((p) => (
                <button key={p.value} onClick={() => setDurationMinutes(p.value)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition border ${durationMinutes === p.value ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'bg-slate-700 border-slate-600 text-slate-400 hover:border-slate-500'}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex gap-3 mb-4">
            <button onClick={checkIn} className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition">
              <CheckCircle className="w-5 h-5" />I'm Safe
            </button>
            <button onClick={stopTimer} className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition">
              <X className="w-4 h-4" />Stop
            </button>
          </div>
        )}

        {checkInCount > 0 && <p className="text-slate-500 text-xs">Checked in {checkInCount} time{checkInCount > 1 ? 's' : ''}</p>}
      </div>

      {/* Trip note */}
      {timerState === 'idle' && (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">Trip Note (optional)</label>
          <input type="text" value={tripNote} onChange={(e) => setTripNote(e.target.value)}
            placeholder="e.g. Going to Ameerpet, back by 9pm"
            className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500" />
          <p className="text-slate-500 text-xs mt-2">This note will be included in the alert if you miss check-in</p>
        </div>
      )}

      {timerState === 'idle' && (
        <button onClick={startTimer} className="w-full py-4 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-2xl flex items-center justify-center gap-2 transition text-lg">
          <Shield className="w-5 h-5" />
          Start {durationMinutes}-Minute Timer
        </button>
      )}
    </div>
  );
}
