import React, { useState, useEffect } from 'react';
import {
  Radio,
  Plus,
  Trash2,
  Battery,
  Wifi,
  WifiOff,
  Activity,
  X,
  Check,
  AlertCircle,
  Watch,
  Gem,
  Circle,
  Eye,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { PairedDevice } from '../lib/supabase';

type DeviceType = 'necklace' | 'bracelet' | 'ring' | 'pendant' | 'watch' | 'other';

const deviceTypeOptions: { value: DeviceType; label: string; icon: typeof Watch }[] = [
  { value: 'necklace', label: 'Necklace', icon: Gem },
  { value: 'bracelet', label: 'Bracelet', icon: Watch },
  { value: 'ring', label: 'Ring', icon: Circle },
  { value: 'pendant', label: 'Pendant', icon: Eye },
  { value: 'watch', label: 'Smart Watch', icon: Watch },
  { value: 'other', label: 'Other', icon: Radio },
];

export function Devices() {
  const { user } = useAuth();
  const [devices, setDevices] = useState<PairedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [deviceCode, setDeviceCode] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [deviceType, setDeviceType] = useState<DeviceType>('necklace');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, [user]);

  const fetchDevices = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('paired_devices')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setDevices(data);
    setLoading(false);
  };

  const openModal = () => {
    setDeviceCode('');
    setDeviceName('');
    setDeviceType('necklace');
    setShowModal(true);
    setError(null);
  };

  const closeModal = () => {
    setShowModal(false);
    setError(null);
  };

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      // Check if device code already exists
      const { data: existing } = await supabase
        .from('paired_devices')
        .select('id')
        .eq('device_code', deviceCode)
        .maybeSingle();

      if (existing) {
        setError('This device code is already paired with another account');
        setSaving(false);
        return;
      }

      const { error: insertError } = await supabase
        .from('paired_devices')
        .insert({
          device_code: deviceCode,
          device_name: deviceName || `My ${deviceTypeOptions.find(t => t.value === deviceType)?.label}`,
          device_type: deviceType,
          is_active: true,
          battery_level: 100,
        });

      if (insertError) throw insertError;

      await fetchDevices();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pair device');
    } finally {
      setSaving(false);
    }
  };

  const toggleDevice = async (device: PairedDevice) => {
    const { error: updateError } = await supabase
      .from('paired_devices')
      .update({ is_active: !device.is_active })
      .eq('id', device.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDevices(devices.map(d =>
      d.id === device.id ? { ...d, is_active: !d.is_active } : d
    ));
  };

  const deleteDevice = async (device: PairedDevice) => {
    if (!confirm(`Unpair "${device.device_name}"?`)) return;

    const { error: deleteError } = await supabase
      .from('paired_devices')
      .delete()
      .eq('id', device.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setDevices(devices.filter((d) => d.id !== device.id));
  };

  const getBatteryColor = (level: number) => {
    if (level > 50) return 'text-green-400';
    if (level > 20) return 'text-amber-400';
    return 'text-danger-400';
  };

  const isOnline = (lastPing: string | null) => {
    if (!lastPing) return false;
    const pingDate = new Date(lastPing);
    const now = new Date();
    return now.getTime() - pingDate.getTime() < 5 * 60 * 1000; // Online if pinged within 5 minutes
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Radio className="w-7 h-7 text-primary-400" />
            Paired Devices
          </h1>
          <p className="text-slate-400 mt-1">
            Connect your safety jewelry and wearable devices
          </p>
        </div>
        <button
          onClick={openModal}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition"
        >
          <Plus className="w-5 h-5" />
          Pair Device
        </button>
      </div>

      {error && (
        <div className="bg-danger-500/10 border border-danger-500/50 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
          <p className="text-danger-400">{error}</p>
        </div>
      )}

      {/* Device Info */}
      <div className="bg-gradient-to-br from-primary-500/10 to-primary-600/5 border border-primary-500/30 rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-white mb-3">How It Works</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="text-center p-4">
            <div className="w-12 h-12 bg-primary-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Radio className="w-6 h-6 text-primary-400" />
            </div>
            <p className="text-slate-300 text-sm">Pair your safety jewelry using the unique device code</p>
          </div>
          <div className="text-center p-4">
            <div className="w-12 h-12 bg-primary-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Activity className="w-6 h-6 text-primary-400" />
            </div>
            <p className="text-slate-300 text-sm">Wearable automatically triggers SOS when activated</p>
          </div>
          <div className="text-center p-4">
            <div className="w-12 h-12 bg-primary-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Battery className="w-6 h-6 text-primary-400" />
            </div>
            <p className="text-slate-300 text-sm">Monitor battery level to ensure your device is always ready</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : devices.length === 0 ? (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-12 text-center">
          <div className="w-20 h-20 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gem className="w-10 h-10 text-slate-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">No Paired Devices</h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Pair your safety jewelry to enable quick emergency triggers from your wearable devices
          </p>
          <button
            onClick={openModal}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition"
          >
            <Plus className="w-5 h-5" />
            Pair Your First Device
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {devices.map((device) => {
            const online = isOnline(device.last_ping);
            const DeviceIcon = deviceTypeOptions.find(t => t.value === device.device_type)?.icon || Radio;

            return (
              <div
                key={device.id}
                className={`bg-slate-800/50 backdrop-blur rounded-xl p-5 hover:bg-slate-700/50 transition ${
                  !device.is_active ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-lg flex items-center justify-center ${
                      online ? 'bg-primary-500/20' : 'bg-slate-700/50'
                    }`}>
                      <DeviceIcon className={`w-7 h-7 ${online ? 'text-primary-400' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-white">{device.device_name}</h3>
                        {online ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-500/20 text-green-400 text-xs font-medium rounded-full">
                            <Wifi className="w-3 h-3" />
                            Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-600 text-slate-400 text-xs font-medium rounded-full">
                            <WifiOff className="w-3 h-3" />
                            Offline
                          </span>
                        )}
                      </div>
                      <p className="text-slate-400 text-sm capitalize">{device.device_type}</p>

                      {/* Status indicators */}
                      <div className="mt-3 flex flex-wrap gap-3">
                        <div className="flex items-center gap-1.5">
                          <Battery className={`w-4 h-4 ${getBatteryColor(device.battery_level)}`} />
                          <span className="text-sm text-slate-400">{device.battery_level}%</span>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 text-sm ${
                          device.is_active ? 'text-green-400' : 'text-slate-500'
                        }`}>
                          <div className={`w-2 h-2 rounded-full ${
                            device.is_active ? 'bg-green-400' : 'bg-slate-500'
                          }`} />
                          {device.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleDevice(device)}
                      className={`p-2 rounded-lg transition ${
                        device.is_active
                          ? 'text-green-400 hover:bg-green-500/10'
                          : 'text-slate-400 hover:bg-slate-700'
                      }`}
                      title={device.is_active ? 'Deactivate' : 'Activate'}
                    >
                      <Activity className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => deleteDevice(device)}
                      className="p-2 text-slate-400 hover:text-danger-400 hover:bg-danger-500/10 rounded-lg transition"
                      title="Unpair"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pair Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">Pair New Device</h2>
              <button
                onClick={closeModal}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="bg-danger-500/10 border border-danger-500/50 rounded-lg p-4 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
                <p className="text-danger-400 text-sm">{error}</p>
              </div>
            )}

            <form onSubmit={handlePair} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Device Code *</label>
                <input
                  type="text"
                  value={deviceCode}
                  onChange={(e) => setDeviceCode(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white font-mono placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="SG-XXXX-XXXX"
                  required
                />
                <p className="text-slate-500 text-xs mt-1">
                  Enter the unique code found on your device or packaging
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Device Name</label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="My Safety Necklace"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Device Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {deviceTypeOptions.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDeviceType(opt.value)}
                        className={`p-3 rounded-lg border transition flex flex-col items-center gap-1.5 ${
                          deviceType === opt.value
                            ? 'border-primary-500 bg-primary-500/10'
                            : 'border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${
                          deviceType === opt.value ? 'text-primary-400' : 'text-slate-400'
                        }`} />
                        <span className={`text-xs ${
                          deviceType === opt.value ? 'text-primary-400' : 'text-slate-400'
                        }`}>
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      Pair Device
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
