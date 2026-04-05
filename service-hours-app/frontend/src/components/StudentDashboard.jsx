import { useState, useEffect } from 'react';
import { api } from '../api';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function StudentDashboard() {
  const [entries, setEntries] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: '', hours: '', organization: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { loadEntries(); }, []);

  async function loadEntries() {
    try {
      setEntries(await api.getEntries());
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.createEntry({ ...form, hours: parseFloat(form.hours) });
      setForm({ date: '', hours: '', organization: '', description: '' });
      setShowForm(false);
      setMsg('Hours logged successfully!');
      setTimeout(() => setMsg(''), 3000);
      loadEntries();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    try {
      const data = await api.getExportData();
      const { jsPDF } = await import('jspdf');
      await import('jspdf-autotable');

      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.setTextColor(37, 99, 235);
      doc.text('ServiceTrack Report', 14, 22);

      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Student: ${data.student.name}`, 14, 32);
      doc.text(`Email: ${data.student.email}`, 14, 38);
      doc.text(`Generated: ${new Date(data.generatedAt).toLocaleDateString()}`, 14, 44);

      // Summary
      doc.setFontSize(13);
      doc.setTextColor(30);
      doc.text(`Total Hours: ${data.totalHours}`, 14, 56);
      doc.text(`Approved Hours: ${data.approvedHours}`, 14, 63);

      // Table
      doc.autoTable({
        startY: 72,
        head: [['Date', 'Hours', 'Organization', 'Description', 'Status']],
        body: data.entries.map(e => [e.date, e.hours, e.organization, e.description, e.status]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [37, 99, 235] },
      });

      doc.save(`service-hours-${data.student.name.replace(/\s+/g, '-')}.pdf`);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }

  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const approvedHours = entries.filter(e => e.status === 'approved').reduce((s, e) => s + e.hours, 0);
  const pendingCount = entries.filter(e => e.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Hours" value={totalHours} icon="⏱" color="blue" />
        <StatCard label="Approved" value={approvedHours} icon="✓" color="emerald" />
        <StatCard label="Pending" value={pendingCount} icon="…" color="amber" />
      </div>

      {/* Actions */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition"
        >
          {showForm ? '✕ Cancel' : '+ Log Service Hours'}
        </button>
        <button
          onClick={handleExport}
          className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-medium text-sm hover:border-slate-300 transition"
        >
          📄 Export PDF
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-100">
          {msg}
        </div>
      )}

      {/* Log form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h3 className="font-display font-bold text-lg">New Entry</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Date" type="date" value={form.date} onChange={v => setForm(f => ({ ...f, date: v }))} required />
            <Input label="Hours" type="number" step="0.5" min="0.5" value={form.hours} onChange={v => setForm(f => ({ ...f, hours: v }))} required />
            <Input label="Organization" value={form.organization} onChange={v => setForm(f => ({ ...f, organization: v }))} required />
            <Input label="Description" value={form.description} onChange={v => setForm(f => ({ ...f, description: v }))} />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Save Entry'}
          </button>
        </form>
      )}

      {/* Entries list */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-display font-bold text-lg">Your Service Hours</h3>
        </div>
        {entries.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No entries yet. Start logging your service hours!
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {entries.map(entry => (
              <div key={entry.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-slate-800 truncate">{entry.organization}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {entry.date} · {entry.hours}h
                    {entry.description && ` · ${entry.description}`}
                  </p>
                </div>
                <span className={`shrink-0 ml-4 px-2.5 py-1 rounded-lg text-xs font-medium border ${STATUS_STYLES[entry.status]}`}>
                  {entry.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* Reusable input */
function Input({ label, onChange, ...props }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-600 mb-1">{label}</label>
      <input
        {...props}
        onChange={e => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition text-sm"
      />
    </div>
  );
}

/* Stat card */
function StatCard({ label, value, icon, color }) {
  const bg = { blue: 'from-blue-500 to-indigo-500', emerald: 'from-emerald-500 to-teal-500', amber: 'from-amber-400 to-orange-400' };
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${bg[color]} flex items-center justify-center text-white text-lg shadow-md`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-slate-800">{value}</p>
        <p className="text-xs text-slate-400 font-medium">{label}</p>
      </div>
    </div>
  );
}
