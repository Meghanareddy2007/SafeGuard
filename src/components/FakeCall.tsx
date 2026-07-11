import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, PhoneIncoming, User, Clock, ChevronDown, Volume2, VolumeX } from 'lucide-react';

const FAKE_CALLERS = [
  { name: 'Mom', number: '+91 98765 43210' },
  { name: 'Dad', number: '+91 98765 43211' },
  { name: 'Best Friend', number: '+91 87654 32109' },
  { name: 'Sister', number: '+91 76543 21098' },
  { name: 'Office', number: '+91 11 2345 6789' },
];

const DELAY_OPTIONS = [
  { label: 'Immediately', value: 0 },
  { label: '5 seconds', value: 5 },
  { label: '10 seconds', value: 10 },
  { label: '30 seconds', value: 30 },
  { label: '1 minute', value: 60 },
];

type CallState = 'idle' | 'scheduled' | 'ringing' | 'active' | 'ended';

export function FakeCall() {
  const [callState, setCallState] = useState<CallState>('idle');
  const [selectedCaller, setSelectedCaller] = useState(FAKE_CALLERS[0]);
  const [selectedDelay, setSelectedDelay] = useState(DELAY_OPTIONS[1]);
  const [countdown, setCountdown] = useState(0);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showCallerPicker, setShowCallerPicker] = useState(false);
  const [showDelayPicker, setShowDelayPicker] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNumber, setCustomNumber] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const playRingtone = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioRef.current = ctx;
      const playBeep = (time: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 440;
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8);
        osc.start(time);
        osc.stop(time + 0.8);
      };
      for (let i = 0; i < 5; i++) playBeep(ctx.currentTime + i * 1.5);
    } catch (e) {}
  };

  const stopAudio = () => {
    audioRef.current?.close();
    audioRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopAudio();
    };
  }, []);

  const scheduleFakeCall = () => {
    const caller = customName
      ? { name: customName, number: customNumber || '+91 99999 00000' }
      : selectedCaller;

    if (selectedDelay.value === 0) {
      startRinging(caller);
      return;
    }

    setCallState('scheduled');
    setCountdown(selectedDelay.value);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          startRinging(caller);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startRinging = (caller = selectedCaller) => {
    setSelectedCaller(caller);
    setCallState('ringing');
    playRingtone();
    timerRef.current = setTimeout(() => {
      if (callState !== 'active') endCall();
    }, 30000) as any;
  };

  const answerCall = () => {
    stopAudio();
    if (timerRef.current) clearTimeout(timerRef.current as any);
    setCallState('active');
    setCallDuration(0);
    timerRef.current = setInterval(() => {
      setCallDuration((d) => d + 1);
    }, 1000);
  };

  const endCall = () => {
    stopAudio();
    if (timerRef.current) clearInterval(timerRef.current as any);
    setCallState('ended');
    setTimeout(() => setCallState('idle'), 2000);
  };

  const cancelScheduled = () => {
    if (timerRef.current) clearInterval(timerRef.current as any);
    setCallState('idle');
  };

  const formatDuration = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (callState === 'ringing') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-between py-16 px-8">
        <div className="text-center">
          <div className="w-28 h-28 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6 ring-4 ring-primary-500/30 animate-pulse">
            <User className="w-14 h-14 text-slate-300" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">{selectedCaller.name}</h2>
          <p className="text-slate-400 text-lg">{selectedCaller.number}</p>
          <p className="text-primary-400 mt-4 animate-pulse">Incoming call...</p>
        </div>
        <div className="flex items-center justify-center gap-16">
          <button onClick={endCall} className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition">
            <PhoneOff className="w-7 h-7 text-white" />
          </button>
          <button onClick={answerCall} className="w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center transition">
            <Phone className="w-7 h-7 text-white" />
          </button>
        </div>
      </div>
    );
  }

  if (callState === 'active') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-between py-16 px-8">
        <div className="text-center">
          <div className="w-28 h-28 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6">
            <User className="w-14 h-14 text-slate-300" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">{selectedCaller.name}</h2>
          <p className="text-slate-400 text-lg">{selectedCaller.number}</p>
          <p className="text-primary-400 font-mono text-xl mt-4">{formatDuration(callDuration)}</p>
        </div>
        <div className="flex flex-col items-center gap-8 w-full">
          <button onClick={() => setIsMuted(!isMuted)} className={`flex flex-col items-center gap-2 ${isMuted ? 'text-primary-400' : 'text-slate-400'}`}>
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            <span className="text-xs">{isMuted ? 'Unmute' : 'Mute'}</span>
          </button>
          <button onClick={endCall} className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition">
            <PhoneOff className="w-7 h-7 text-white" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <PhoneIncoming className="w-7 h-7 text-primary-400" />
          Fake Call
        </h1>
        <p className="text-slate-400 mt-1">Simulate an incoming call to escape uncomfortable situations</p>
      </div>

      {callState === 'ended' && (
        <div className="bg-slate-700/50 rounded-2xl p-4 mb-6 text-center text-slate-300">Call ended</div>
      )}

      {callState === 'scheduled' && (
        <div className="bg-primary-500/10 border border-primary-500/30 rounded-2xl p-6 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-500/20 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <p className="text-white font-semibold">Call incoming in {countdown}s</p>
              <p className="text-slate-400 text-sm">From {selectedCaller.name}</p>
            </div>
          </div>
          <button onClick={cancelScheduled} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl text-sm transition">Cancel</button>
        </div>
      )}

      {/* Caller Selection */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-4">
        <h2 className="text-base font-semibold text-white mb-4">Caller</h2>
        <div className="relative mb-4">
          <button onClick={() => setShowCallerPicker(!showCallerPicker)} className="w-full flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-700 hover:border-slate-600 transition">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-slate-700 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-slate-300" />
              </div>
              <div className="text-left">
                <p className="text-white text-sm font-medium">{selectedCaller.name}</p>
                <p className="text-slate-500 text-xs">{selectedCaller.number}</p>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition ${showCallerPicker ? 'rotate-180' : ''}`} />
          </button>
          {showCallerPicker && (
            <div className="absolute z-10 w-full mt-2 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl">
              {FAKE_CALLERS.map((c) => (
                <button key={c.name} onClick={() => { setSelectedCaller(c); setShowCallerPicker(false); }} className="w-full flex items-center gap-3 p-3 hover:bg-slate-700 transition text-left">
                  <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                  <div>
                    <p className="text-white text-sm">{c.name}</p>
                    <p className="text-slate-500 text-xs">{c.number}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input type="text" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Custom name (optional)" className="px-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500" />
          <input type="text" value={customNumber} onChange={(e) => setCustomNumber(e.target.value)} placeholder="Custom number (optional)" className="px-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
      </div>

      {/* Delay */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <h2 className="text-base font-semibold text-white mb-4">Call Delay</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {DELAY_OPTIONS.map((d) => (
            <button key={d.value} onClick={() => setSelectedDelay(d)} className={`py-2.5 rounded-xl text-sm font-medium transition border ${selectedDelay.value === d.value ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600'}`}>
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={scheduleFakeCall} disabled={callState === 'scheduled'} className="w-full py-4 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-semibold rounded-2xl flex items-center justify-center gap-2 transition text-lg">
        <PhoneIncoming className="w-5 h-5" />
        {selectedDelay.value === 0 ? 'Trigger Call Now' : `Schedule Call in ${selectedDelay.label}`}
      </button>
    </div>
  );
}
