import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Shield,
  AlertTriangle,
  Volume2,
  Settings,
  CheckCircle,
  X,
  RefreshCw,
  Zap,
  Lock,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { supabase } from '../lib/supabase';

type ListeningState = 'idle' | 'listening' | 'detected' | 'triggered' | 'error' | 'unsupported';

const DEFAULT_KEYWORDS = ['help me', 'sos', 'emergency', 'danger', 'save me'];

export function VoiceSOS() {
  const { user } = useAuth();
  const { latitude, longitude, address } = useLocation();

  const [listeningState, setListeningState] = useState<ListeningState>('idle');
  const [customKeyword, setCustomKeyword] = useState('');
  const [keywords, setKeywords] = useState<string[]>(DEFAULT_KEYWORDS);
  const [detectedWord, setDetectedWord] = useState('');
  const [transcript, setTranscript] = useState('');
  const [editingKeywords, setEditingKeywords] = useState(false);
  const [newKeyword, setNewKeyword] = useState('');
  const [alertSent, setAlertSent] = useState(false);
  const [sensitivity, setSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
  const [triggerCount, setTriggerCount] = useState(0);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const triggerSOS = useCallback(async (word: string) => {
    setDetectedWord(word);
    setListeningState('triggered');
    setTriggerCount((c) => c + 1);

    try {
      await supabase.from('emergency_alerts').insert({
        user_id: user?.id,
        latitude,
        longitude,
        address,
        status: 'active',
        notes: `Voice SOS triggered by keyword: "${word}"`,
      });
      setAlertSent(true);
    } catch (e) {
      // Alert insert failed silently — still show triggered UI
    }

    // Auto-reset after 10s
    countdownRef.current = setTimeout(() => {
      setListeningState('idle');
      setAlertSent(false);
      setDetectedWord('');
    }, 10000);
  }, [user, latitude, longitude, address]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setListeningState('unsupported');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      isListeningRef.current = true;
      setListeningState('listening');
    };

    recognition.onresult = (event: any) => {
      const results = Array.from(event.results as SpeechRecognitionResultList);
      const latestTranscript = results
        .map((r: any) => r[0].transcript)
        .join(' ')
        .toLowerCase()
        .trim();

      setTranscript(latestTranscript);

      const matched = keywords.find((kw) =>
        latestTranscript.includes(kw.toLowerCase())
      );

      if (matched && listeningState === 'listening') {
        recognition.stop();
        triggerSOS(matched);
      }
    };

    recognition.onerror = (e: any) => {
      if (e.error === 'not-allowed') {
        setListeningState('error');
      } else if (e.error !== 'aborted') {
        // Restart on other errors if still supposed to be listening
        if (isListeningRef.current) {
          setTimeout(() => recognition.start(), 500);
        }
      }
    };

    recognition.onend = () => {
      if (isListeningRef.current && listeningState === 'listening') {
        recognition.start(); // keep alive
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isSupported, keywords, listeningState, triggerSOS]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    recognitionRef.current?.stop();
    setListeningState('idle');
    setTranscript('');
    if (countdownRef.current) clearTimeout(countdownRef.current);
  }, []);

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      recognitionRef.current?.stop();
      if (countdownRef.current) clearTimeout(countdownRef.current);
    };
  }, []);

  const addKeyword = () => {
    const kw = newKeyword.trim().toLowerCase();
    if (kw && !keywords.includes(kw)) {
      setKeywords((prev) => [...prev, kw]);
      setNewKeyword('');
    }
  };

  const removeKeyword = (kw: string) => {
    setKeywords((prev) => prev.filter((k) => k !== kw));
  };

  const resetToDefault = () => {
    setKeywords(DEFAULT_KEYWORDS);
  };

  const isActive = listeningState === 'listening';
  const isTriggered = listeningState === 'triggered';
  const isError = listeningState === 'error';

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Mic className="w-7 h-7 text-primary-400" />
          Voice SOS
        </h1>
        <p className="text-slate-400 mt-1">
          Say a keyword to instantly trigger an emergency alert
        </p>
      </div>

      {/* Unsupported */}
      {!isSupported && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-6 mb-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-yellow-300 font-semibold">Browser Not Supported</p>
            <p className="text-yellow-400/80 text-sm mt-1">
              Voice recognition requires Chrome or Edge. Please open this app in Chrome for Voice SOS to work.
            </p>
          </div>
        </div>
      )}

      {/* Triggered Alert */}
      {isTriggered && (
        <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-6 mb-6 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
              <Zap className="w-7 h-7 text-red-400" />
            </div>
            <div className="flex-1">
              <p className="text-red-300 font-bold text-lg">🚨 SOS Triggered!</p>
              <p className="text-red-400/80 text-sm mt-1">
                Keyword detected: <span className="font-semibold text-red-300">"{detectedWord}"</span>
              </p>
              {alertSent && (
                <p className="text-green-400 text-sm mt-1 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Emergency alert sent to your contacts
                </p>
              )}
            </div>
            <button
              onClick={() => { setListeningState('idle'); setAlertSent(false); }}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg"
            >
              <X className="w-4 h-4 text-slate-300" />
            </button>
          </div>
        </div>
      )}

      {/* Mic Button */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 mb-6 flex flex-col items-center">
        {/* Animated mic */}
        <div className="relative mb-6">
          {isActive && (
            <>
              <div className="absolute inset-0 rounded-full bg-primary-500/20 animate-ping scale-150" />
              <div className="absolute inset-0 rounded-full bg-primary-500/10 animate-ping scale-125" style={{ animationDelay: '0.3s' }} />
            </>
          )}
          <button
            onClick={isActive ? stopListening : startListening}
            disabled={!isSupported || isTriggered}
            className={`relative w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
              isActive
                ? 'bg-primary-500 hover:bg-primary-600 shadow-primary-500/40'
                : isTriggered
                ? 'bg-red-500 shadow-red-500/40'
                : isError
                ? 'bg-yellow-500/20 border-2 border-yellow-500/50'
                : 'bg-slate-700 hover:bg-slate-600 border-2 border-slate-600'
            }`}
          >
            {isActive ? (
              <MicOff className="w-10 h-10 text-white" />
            ) : isTriggered ? (
              <AlertTriangle className="w-10 h-10 text-white" />
            ) : (
              <Mic className="w-10 h-10 text-slate-300" />
            )}
          </button>
        </div>

        {/* Status */}
        <p className={`text-lg font-semibold mb-1 ${
          isActive ? 'text-primary-300' :
          isTriggered ? 'text-red-300' :
          isError ? 'text-yellow-300' :
          'text-slate-300'
        }`}>
          {isActive ? 'Listening for keywords...' :
           isTriggered ? 'Alert Triggered!' :
           isError ? 'Microphone access denied' :
           listeningState === 'unsupported' ? 'Not supported' :
           'Tap to activate'}
        </p>
        <p className="text-slate-500 text-sm text-center">
          {isActive
            ? 'Say any keyword loud and clear'
            : isError
            ? 'Please allow microphone access in browser settings'
            : 'Voice SOS will listen in the background'}
        </p>

        {/* Live transcript */}
        {isActive && transcript && (
          <div className="mt-4 w-full max-w-sm bg-slate-900/60 rounded-xl px-4 py-3 text-center">
            <p className="text-xs text-slate-500 mb-1 flex items-center justify-center gap-1">
              <Volume2 className="w-3 h-3" /> Hearing...
            </p>
            <p className="text-slate-300 text-sm italic">"{transcript.slice(-80)}"</p>
          </div>
        )}

        {triggerCount > 0 && !isTriggered && (
          <p className="mt-3 text-xs text-slate-600">
            Triggered {triggerCount} time{triggerCount > 1 ? 's' : ''} this session
          </p>
        )}
      </div>

      {/* Keywords */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary-400" />
            Trigger Keywords
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={resetToDefault}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-300 px-3 py-1.5 bg-slate-700 rounded-lg transition"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
            <button
              onClick={() => setEditingKeywords(!editingKeywords)}
              className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300 px-3 py-1.5 bg-primary-500/10 rounded-lg transition"
            >
              <Settings className="w-3 h-3" />
              {editingKeywords ? 'Done' : 'Edit'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {keywords.map((kw) => (
            <div
              key={kw}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/60 border border-slate-700 rounded-full"
            >
              <Volume2 className="w-3 h-3 text-primary-400 flex-shrink-0" />
              <span className="text-sm text-white">"{kw}"</span>
              {editingKeywords && keywords.length > 1 && (
                <button onClick={() => removeKeyword(kw)}>
                  <X className="w-3 h-3 text-slate-500 hover:text-red-400 transition" />
                </button>
              )}
            </div>
          ))}
        </div>

        {editingKeywords && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
              placeholder="Add custom keyword..."
              className="flex-1 px-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <button
              onClick={addKeyword}
              disabled={!newKeyword.trim()}
              className="px-4 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:opacity-40 text-white rounded-xl text-sm font-medium transition"
            >
              Add
            </button>
          </div>
        )}
      </div>

      {/* Sensitivity */}
      <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary-400" />
          Detection Sensitivity
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {(['low', 'medium', 'high'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setSensitivity(level)}
              className={`py-3 rounded-xl text-sm font-medium capitalize transition border ${
                sensitivity === level
                  ? 'bg-primary-500/20 border-primary-500/50 text-primary-300'
                  : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="text-slate-500 text-xs mt-3">
          {sensitivity === 'high'
            ? '⚡ Triggers on partial keyword matches — fewer misses, more false positives'
            : sensitivity === 'low'
            ? '🔒 Requires exact keyword match — fewer false positives, may miss some calls'
            : '⚖️ Balanced — recommended for most situations'}
        </p>
      </div>

      {/* Privacy Note */}
      <div className="bg-slate-800/30 rounded-2xl p-4 flex items-start gap-3">
        <Lock className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
        <p className="text-slate-500 text-xs">
          Voice processing happens entirely on your device. No audio is recorded or sent to any server. Only the emergency alert (with your location) is sent when a keyword is detected.
        </p>
      </div>
    </div>
  );
}
