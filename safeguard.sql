/*
# SafeGuard Women's Safety Platform - Initial Schema

## Overview
This migration creates the complete database schema for a women's safety platform.
*/

-- User profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  blood_group text,
  medical_conditions text[] DEFAULT '{}',
  allergies text[] DEFAULT '{}',
  emergency_message text DEFAULT 'I am in emergency. Please help me immediately!',
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON user_profiles;
CREATE POLICY "select_own_profile" ON user_profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON user_profiles;
CREATE POLICY "insert_own_profile" ON user_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON user_profiles;
CREATE POLICY "update_own_profile" ON user_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Emergency contacts table
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  relation text NOT NULL DEFAULT 'other',
  is_primary boolean DEFAULT false,
  notify_sms boolean DEFAULT true,
  notify_email boolean DEFAULT true,
  notify_push boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_contacts" ON emergency_contacts;
CREATE POLICY "select_own_contacts" ON emergency_contacts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_contacts" ON emergency_contacts;
CREATE POLICY "insert_own_contacts" ON emergency_contacts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_contacts" ON emergency_contacts;
CREATE POLICY "update_own_contacts" ON emergency_contacts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_contacts" ON emergency_contacts;
CREATE POLICY "delete_own_contacts" ON emergency_contacts FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Emergency alerts table
CREATE TABLE IF NOT EXISTS emergency_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  latitude double precision,
  longitude double precision,
  address text,
  accuracy double precision,
  status text NOT NULL DEFAULT 'active',
  audio_url text,
  notes text,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE emergency_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_alerts" ON emergency_alerts;
CREATE POLICY "select_own_alerts" ON emergency_alerts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_alerts" ON emergency_alerts;
CREATE POLICY "insert_own_alerts" ON emergency_alerts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_alerts" ON emergency_alerts;
CREATE POLICY "update_own_alerts" ON emergency_alerts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Paired devices table
CREATE TABLE IF NOT EXISTS paired_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  device_code text UNIQUE NOT NULL,
  device_name text,
  device_type text DEFAULT 'necklace',
  is_active boolean DEFAULT true,
  battery_level integer DEFAULT 100,
  last_ping timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE paired_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_devices" ON paired_devices;
CREATE POLICY "select_own_devices" ON paired_devices FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_devices" ON paired_devices;
CREATE POLICY "insert_own_devices" ON paired_devices FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_devices" ON paired_devices;
CREATE POLICY "update_own_devices" ON paired_devices FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_devices" ON paired_devices;
CREATE POLICY "delete_own_devices" ON paired_devices FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Police stations table
CREATE TABLE IF NOT EXISTS police_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  phone text,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  is_24_hours boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE police_stations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_stations" ON police_stations;
CREATE POLICY "authenticated_read_stations" ON police_stations FOR SELECT
  TO authenticated USING (true);

-- Alert deliveries table
CREATE TABLE IF NOT EXISTS alert_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id uuid NOT NULL REFERENCES emergency_alerts(id) ON DELETE CASCADE,
  contact_id uuid NOT NULL REFERENCES emergency_contacts(id) ON DELETE CASCADE,
  delivery_method text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  sent_at timestamptz,
  delivered_at timestamptz,
  error_message text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE alert_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_deliveries" ON alert_deliveries;
CREATE POLICY "select_own_deliveries" ON alert_deliveries FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM emergency_alerts WHERE emergency_alerts.id = alert_deliveries.alert_id AND emergency_alerts.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_deliveries" ON alert_deliveries;
CREATE POLICY "insert_own_deliveries" ON alert_deliveries FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM emergency_alerts WHERE emergency_alerts.id = alert_deliveries.alert_id AND emergency_alerts.user_id = auth.uid())
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user_id ON emergency_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_user_id ON emergency_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_status ON emergency_alerts(status);
CREATE INDEX IF NOT EXISTS idx_paired_devices_user_id ON paired_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_deliveries_alert_id ON alert_deliveries(alert_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_id ON user_profiles(id);

-- Insert sample police stations
INSERT INTO police_stations (name, address, phone, latitude, longitude, is_24_hours) VALUES
  ('Central Police Station', '123 Main Street, Downtown', '+1-555-0100', 40.7128, -74.0060, true),
  ('North District Police', '456 North Avenue', '+1-555-0101', 40.7589, -73.9851, true),
  ('South Community Police', '789 South Boulevard', '+1-555-0102', 40.6892, -74.0445, false),
  ('East Side Police Department', '321 East Road', '+1-555-0103', 40.7282, -73.9942, true),
  ('West Valley Police Station', '654 West Lane', '+1-555-0104', 40.7489, -73.9680, false)
ON CONFLICT DO NOTHING;
