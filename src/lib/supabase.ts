import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserProfile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  blood_group: string | null;
  medical_conditions: string[];
  allergies: string[];
  emergency_message: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type EmergencyContact = {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  email: string | null;
  relation: string;
  is_primary: boolean;
  notify_sms: boolean;
  notify_email: boolean;
  notify_push: boolean;
  created_at: string;
};

export type EmergencyAlert = {
  id: string;
  user_id: string;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  accuracy: number | null;
  status: 'active' | 'resolved' | 'false_alarm';
  audio_url: string | null;
  notes: string | null;
  resolved_at: string | null;
  created_at: string;
};

export type PairedDevice = {
  id: string;
  user_id: string;
  device_code: string;
  device_name: string | null;
  device_type: string;
  is_active: boolean;
  battery_level: number;
  last_ping: string | null;
  created_at: string;
};

export type PoliceStation = {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  is_24_hours: boolean;
  created_at: string;
};

export type AlertDelivery = {
  id: string;
  alert_id: string;
  contact_id: string;
  delivery_method: string;
  status: string;
  sent_at: string | null;
  delivered_at: string | null;
  error_message: string | null;
  created_at: string;
};