import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  Star,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { EmergencyContact } from '../lib/supabase';

type RelationType = 'parent' | 'spouse' | 'sibling' | 'friend' | 'relative' | 'colleague' | 'other';

const relationOptions: { value: RelationType; label: string }[] = [
  { value: 'parent', label: 'Parent' },
  { value: 'spouse', label: 'Spouse' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'friend', label: 'Friend' },
  { value: 'relative', label: 'Relative' },
  { value: 'colleague', label: 'Colleague' },
  { value: 'other', label: 'Other' },
];

export function Contacts() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [relation, setRelation] = useState<RelationType>('other');
  const [isPrimary, setIsPrimary] = useState(false);
  const [notifySms, setNotifySms] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyPush, setNotifyPush] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, [user]);

  const fetchContacts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('emergency_contacts')
      .select('*')
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setContacts(data);
    setLoading(false);
  };

  const openModal = (contact?: EmergencyContact) => {
    if (contact) {
      setEditingContact(contact);
      setName(contact.name);
      setPhone(contact.phone);
      setEmail(contact.email || '');
      setRelation(contact.relation as RelationType);
      setIsPrimary(contact.is_primary);
      setNotifySms(contact.notify_sms);
      setNotifyEmail(contact.notify_email);
      setNotifyPush(contact.notify_push);
    } else {
      setEditingContact(null);
      resetForm();
    }
    setShowModal(true);
    setError(null);
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setRelation('other');
    setIsPrimary(false);
    setNotifySms(true);
    setNotifyEmail(true);
    setNotifyPush(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingContact(null);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      if (editingContact) {
        // Update existing contact
        const { error: updateError } = await supabase
          .from('emergency_contacts')
          .update({
            name,
            phone,
            email: email || null,
            relation,
            is_primary: isPrimary,
            notify_sms: notifySms,
            notify_email: notifyEmail,
            notify_push: notifyPush,
          })
          .eq('id', editingContact.id);

        if (updateError) throw updateError;
      } else {
        // Create new contact
        const { error: insertError } = await supabase
          .from('emergency_contacts')
          .insert({
            name,
            phone,
            email: email || null,
            relation,
            is_primary: isPrimary,
            notify_sms: notifySms,
            notify_email: notifyEmail,
            notify_push: notifyPush,
          });

        if (insertError) throw insertError;
      }

      // If setting as primary, update other contacts
      if (isPrimary) {
        const otherContacts = contacts.filter(c => c.id !== editingContact?.id);
        for (const c of otherContacts) {
          await supabase
            .from('emergency_contacts')
            .update({ is_primary: false })
            .eq('id', c.id);
        }
      }

      await fetchContacts();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save contact');
    } finally {
      setSaving(false);
    }
  };

  const deleteContact = async (contact: EmergencyContact) => {
    if (!confirm(`Delete ${contact.name}?`)) return;

    const { error: deleteError } = await supabase
      .from('emergency_contacts')
      .delete()
      .eq('id', contact.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setContacts(contacts.filter((c) => c.id !== contact.id));
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Users className="w-7 h-7 text-primary-400" />
            Emergency Contacts
          </h1>
          <p className="text-slate-400 mt-1">
            Trusted people who will be notified in emergencies
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition"
        >
          <Plus className="w-5 h-5" />
          Add Contact
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : contacts.length === 0 ? (
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-12 text-center">
          <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Emergency Contacts</h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Add trusted contacts who will be immediately notified when you trigger an emergency alert
          </p>
          <button
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition"
          >
            <Plus className="w-5 h-5" />
            Add Your First Contact
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              className="bg-slate-800/50 backdrop-blur rounded-xl p-4 sm:p-6 hover:bg-slate-700/50 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-400 text-xl font-bold">
                      {contact.name[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-white">{contact.name}</h3>
                      {contact.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs font-medium rounded-full">
                          <Star className="w-3 h-3" />
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-primary-400 text-sm capitalize">{contact.relation}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-400">
                      <a href={`tel:${contact.phone}`} className="flex items-center gap-1 hover:text-white transition">
                        <Phone className="w-4 h-4" />
                        {contact.phone}
                      </a>
                      {contact.email && (
                        <a href={`mailto:${contact.email}`} className="flex items-center gap-1 hover:text-white transition">
                          <Mail className="w-4 h-4" />
                          {contact.email}
                        </a>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {contact.notify_sms && (
                        <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">SMS</span>
                      )}
                      {contact.notify_email && (
                        <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">Email</span>
                      )}
                      {contact.notify_push && (
                        <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">Push</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => openModal(contact)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => deleteContact(contact)}
                    className="p-2 text-slate-400 hover:text-danger-400 hover:bg-danger-500/10 rounded-lg transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">
                {editingContact ? 'Edit Contact' : 'Add Contact'}
              </h2>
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter contact name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="+1-555-123-4567"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Relation</label>
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value as RelationType)}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  {relationOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isPrimary"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="w-5 h-5 rounded bg-slate-900/50 border-slate-700 text-primary-500 focus:ring-primary-500"
                />
                <label htmlFor="isPrimary" className="text-slate-300">
                  Set as primary contact
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">Notify via</label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifySms}
                      onChange={(e) => setNotifySms(e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-900/50 border-slate-700 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-slate-300 text-sm">SMS</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-900/50 border-slate-700 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-slate-300 text-sm">Email</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyPush}
                      onChange={(e) => setNotifyPush(e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-900/50 border-slate-700 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-slate-300 text-sm">Push</span>
                  </label>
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
                      {editingContact ? 'Update' : 'Add'}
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
