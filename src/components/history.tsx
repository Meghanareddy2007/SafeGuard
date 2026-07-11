import React, { useState, useEffect } from 'react';
import {
  History as HistoryIcon,
  AlertTriangle,
  MapPin,
  Clock,
  Check,
  X,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { EmergencyAlert } from '../lib/supabase';

export function History() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('emergency_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setAlerts(data);
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-danger-500/20 text-danger-400 text-sm font-medium rounded-full">
            <span className="w-2 h-2 bg-danger-500 rounded-full animate-pulse" />
            Active
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-500/20 text-green-400 text-sm font-medium rounded-full">
            <Check className="w-3.5 h-3.5" />
            Resolved
          </span>
        );
      case 'false_alarm':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 text-amber-400 text-sm font-medium rounded-full">
            <X className="w-3.5 h-3.5" />
            False Alarm
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const openInMaps = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  const stats = {
    total: alerts.length,
    resolved: alerts.filter(a => a.status === 'resolved').length,
    active: alerts.filter(a => a.status === 'active').length,
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <HistoryIcon className="w-7 h-7 text-primary-400" />
          Alert History
        </h1>
        <p className="text-slate-400 mt-1">
          View your past emergency alerts and their status
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-white">{stats.total}</div>
          <div className="text-slate-400 text-sm">Total Alerts</div>
        </div>
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-green-400">{stats.resolved}</div>
          <div className="text-slate-400 text-sm">Resolved</div>
        </div>
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-danger-400">{stats.active}</div>
          <div className="text-slate-400 text-sm">Active</div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-12 text-center">
          <div className="w-16 h-16 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <HistoryIcon className="w-8 h-8 text-slate-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">No Alert History</h2>
          <p className="text-slate-400 max-w-md mx-auto">
            Your emergency alerts will appear here once triggered
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-slate-800/50 backdrop-blur rounded-xl p-5 hover:bg-slate-700/50 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    alert.status === 'active'
                      ? 'bg-danger-500/20'
                      : alert.status === 'resolved'
                      ? 'bg-green-500/20'
                      : 'bg-amber-500/20'
                  }`}>
                    <AlertTriangle className={`w-6 h-6 ${
                      alert.status === 'active'
                        ? 'text-danger-400'
                        : alert.status === 'resolved'
                        ? 'text-green-400'
                        : 'text-amber-400'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-lg font-semibold text-white">
                        Emergency Alert
                      </h3>
                      {getStatusBadge(alert.status)}
                    </div>

                    {/* Location */}
                    {alert.latitude && alert.longitude && (
                      <div className="mt-2">
                        <button
                          onClick={() => openInMaps(alert.latitude!, alert.longitude!)}
                          className="flex items-center gap-2 text-primary-400 hover:text-primary-300 text-sm transition"
                        >
                          <MapPin className="w-4 h-4" />
                          {alert.address || `${alert.latitude.toFixed(4)}, ${alert.longitude.toFixed(4)}`}
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Timestamps */}
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        {new Date(alert.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {formatDate(alert.created_at)}
                      </div>
                      {alert.resolved_at && (
                        <div className="flex items-center gap-1.5 text-green-400">
                          <Check className="w-4 h-4" />
                          Resolved at {new Date(alert.resolved_at).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      )}
                    </div>

                    {/* Notes */}
                    {alert.notes && (
                      <div className="mt-3 bg-slate-900/50 rounded-lg p-3 text-sm text-slate-300">
                        {alert.notes}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Audio recording indicator */}
              {alert.audio_url && (
                <div className="mt-4 pt-4 border-t border-primary-700/50">
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <div className="w-2 h-2 bg-primary-400 rounded-full" />
                    Audio recording available
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
