import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { apiPost } from '../lib/api';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', city: '', inquiry_type: 'CSR Partnership', message: '' });
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await apiPost('/contact', form);
    setDone(true);
  };

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Pan-India Coordination Desk</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329]">Reach Out to E.F.I</h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="glass-card rounded-3xl p-8 lg:col-span-7">
            {done ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <h2 className="font-display text-2xl font-bold text-[#0c2329]">Message Received!</h2>
                <p className="text-sm text-[#4e6b71]">Our team will respond shortly.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                  <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                  <input placeholder="City / State" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                  <select value={form.inquiry_type} onChange={(e) => setForm({ ...form, inquiry_type: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
                    <option>CSR Partnership</option><option>Volunteer</option><option>Internship</option><option>Media / EFA</option><option>General</option>
                  </select>
                </div>
                <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                <textarea required rows={5} placeholder="How can we collaborate?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                <button type="submit" className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-600">Send Message</button>
              </form>
            )}
          </div>
          <div className="glass-card rounded-3xl p-7 lg:col-span-5 space-y-4 text-sm text-[#39555b]">
            <h3 className="font-display text-xl font-bold text-[#0c2329]">HQ Contacts</h3>
            <p className="flex items-start gap-2.5"><MapPin className="mt-1 h-4 w-4 shrink-0 text-teal-700" /> 21/11, Arundale Beach Road, Besant Nagar, Chennai – 600090</p>
            <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-teal-700" /> +91 99402 03871 / +91 73580 61118</p>
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-teal-700" /> arun@indiaenvironment.org</p>
          </div>
        </div>
      </div>
    </div>
  );
}
