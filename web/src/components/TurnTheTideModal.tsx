import { useState, type FormEvent } from 'react';
import { X, CheckCircle2, MapPin } from 'lucide-react';
import { apiPost } from '../lib/api';

export function TurnTheTideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({
    waterbody_name: '',
    state: 'Tamil Nadu',
    district: '',
    reporter_name: '',
    reporter_email: '',
    condition_notes: '',
  });
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await apiPost('/reports', form);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-3xl border-2 border-[#0e5a82]/25 bg-[#fcfaf2] p-6 shadow-2xl sm:p-8">
        <button onClick={() => { setDone(false); onClose(); }} className="absolute right-4 top-4 rounded-lg p-1.5 text-[#47280d] hover:bg-black/5">
          <X className="h-5 w-5" />
        </button>

        {done ? (
          <div className="space-y-4 py-8 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#5d9c04]" />
            <h3 className="font-display text-3xl font-extrabold text-[#2a2e23]">Water Body Shared!</h3>
            <p className="text-sm text-[#4f5745]">
              Thank you for speaking up for water. Our #TurnTheTide team has saved this location in our Admin review queue.
            </p>
            <button onClick={() => { setDone(false); onClose(); }} className="stamp-btn rounded-full px-6 py-2.5 text-sm font-bold">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#dff0fa] px-3 py-1 text-xs font-extrabold text-[#0e5a82]">
              <MapPin className="h-3.5 w-3.5" /> #TurnTheTide — Report a Water Body
            </div>
            <h3 className="font-display text-2xl font-extrabold text-[#2a2e23]">Spot a neglected lake or pond near you?</h3>
            <p className="text-xs text-[#4f5745]">Not to scare, it’s time to share. Give us the location so volunteers can document & explore adoption.</p>
            <input required placeholder="Lake / Pond Name" value={form.waterbody_name} onChange={(e) => setForm({ ...form, waterbody_name: e.target.value })} className="w-full rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
              <input required placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
              <input required placeholder="Your Name" value={form.reporter_name} onChange={(e) => setForm({ ...form, reporter_name: e.target.value })} className="rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
              <input required type="email" placeholder="Your Email" value={form.reporter_email} onChange={(e) => setForm({ ...form, reporter_email: e.target.value })} className="rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
            </div>
            <textarea required rows={3} placeholder="Describe its current state (waste dumping, weeds, dried bed, landmark)…" value={form.condition_notes} onChange={(e) => setForm({ ...form, condition_notes: e.target.value })} className="w-full rounded-xl border border-[#643a15]/25 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0e5a82]" />
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <button type="submit" disabled={saving} className="w-full rounded-full bg-[#0e5a82] py-3 text-sm font-extrabold text-white shadow-md hover:bg-[#0a4666]">
              {saving ? 'Sending…' : 'Submit Water Body Report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
