import { useState, useEffect } from 'react';
import { api } from '../api';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('entries'); // 'entries' | 'events'
  const [entries, setEntries] = useState([]);
  const [events, setEvents] = useState([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', description: '', date: '', hours: 1 });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filter, setFilter] = useState('all');
  const [msg, setMsg] = useState('');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [e, ev] = await Promise.all([api.getAllEntries(), api.getEvents()]);
      setEntries(e);
      setEvents(ev);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStatus(id, status) {
    try {
      await api.updateEntryStatus(id, status);
      setEntries(prev => prev.map(e => e.id === id ? { ...e, status } : e));
    } catch (err) {
      console.error(err);
    }
  }

  async function createEvent(e) {
    e.preventDefault();
    try {
      await api.createEvent({ ...eventForm, hours: parseFloat(eventForm.hours) });
      setEventForm({ title: '', description: '', date: '', hours: 1 });
      setShowEventForm(false);
      setMsg('Event created!');
      setTimeout(() => setMsg(''), 3000);
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function viewParticipants(eventId) {
    try {
      const data = await api.getEvent(eventId);
      setSelectedEvent(data);
    } catch (err) {
      console.error(err);
    }
  }

  const filtered = filter === 'all' ? entries : entries.filter(e => e.status === filter);
  const pendingCount = entries.filter(e => e.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Tab bar */}
      <div className="flex gap-1 bg-white rounded-xl border border-slate-100 p-1 w-fit shadow-sm">
        {[
          { key: 'entries', label: `📋 Submissions${pendingCount ? ` (${pendingCount})` : ''}` },
          { key: 'events', label: '📅 Events' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition
              ${tab === t.key ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-100">{msg}</div>
      )}

      {/* ============ ENTRIES TAB ============ */}
      {tab === 'entries' && (
        <div className="space-y-4">
          {/* Filter */}
          <div className="flex gap-2 flex-wrap">
            {['all', 'pending', 'approved', 'rejected'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium border transition capitalize
                  ${filter === f ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
              >
                {f} {f !== 'all' && `(${entries.filter(e => e.status === f).length})`}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">No submissions to show.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      <th className="px-6 py-3">Student</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Hours</th>
                      <th className="px-4 py-3">Organization</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map(entry => (
                      <tr key={entry.id} className="hover:bg-slate-50/50 transition">
                        <td className="px-6 py-3">
                          <p className="font-medium text-slate-800">{entry.student_name}</p>
                          <p className="text-xs text-slate-400">{entry.student_email}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{entry.date}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{entry.hours}h</td>
                        <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{entry.organization}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${STATUS_STYLES[entry.status]}`}>
                            {entry.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {entry.status === 'pending' ? (
                            <div className="flex gap-1.5 justify-end">
                              <button
                                onClick={() => handleStatus(entry.id, 'approved')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 border border-emerald-200 transition"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleStatus(entry.id, 'rejected')}
                                className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-medium hover:bg-red-100 border border-red-200 transition"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleStatus(entry.id, 'pending')}
                              className="text-xs text-slate-400 hover:text-slate-600 transition"
                            >
                              Reset
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============ EVENTS TAB ============ */}
      {tab === 'events' && (
        <div className="space-y-4">
          <button
            onClick={() => setShowEventForm(!showEventForm)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition"
          >
            {showEventForm ? '✕ Cancel' : '+ Create Event'}
          </button>

          {showEventForm && (
            <form onSubmit={createEvent} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
              <h3 className="font-display font-bold text-lg">New Event</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Title</label>
                  <input
                    value={eventForm.title}
                    onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={eventForm.date}
                    onChange={e => setEventForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={eventForm.hours}
                    onChange={e => setEventForm(f => ({ ...f, hours: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Description</label>
                  <input
                    value={eventForm.description}
                    onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition"
              >
                Create Event
              </button>
            </form>
          )}

          {/* Events list */}
          <div className="grid gap-4">
            {events.map(ev => (
              <div key={ev.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col sm:flex-row gap-4">
                {/* QR code */}
                {ev.qr_code && (
                  <div className="shrink-0">
                    <img src={ev.qr_code} alt="QR Code" className="w-28 h-28 rounded-xl border border-slate-100" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-bold text-base text-slate-800">{ev.title}</h4>
                  <p className="text-xs text-slate-400 mt-1">{ev.date} · {ev.hours}h · {ev.checkin_count} checked in</p>
                  {ev.description && <p className="text-sm text-slate-500 mt-2">{ev.description}</p>}
                  <button
                    onClick={() => viewParticipants(ev.id)}
                    className="mt-3 text-xs text-blue-600 font-medium hover:underline"
                  >
                    View participants →
                  </button>
                </div>
              </div>
            ))}
            {events.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-100">
                No events yet. Create one to generate a QR code for check-ins.
              </div>
            )}
          </div>

          {/* Participants modal */}
          {selectedEvent && (
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedEvent(null)}>
              <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-bold text-lg">{selectedEvent.title}</h3>
                  <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>
                {selectedEvent.participants?.length > 0 ? (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {selectedEvent.participants.map(p => (
                      <div key={p.id} className="flex items-center justify-between px-4 py-2.5 bg-slate-50 rounded-xl">
                        <div>
                          <p className="text-sm font-medium text-slate-700">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.email}</p>
                        </div>
                        <p className="text-xs text-slate-400">{new Date(p.checked_in_at).toLocaleTimeString()}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 text-center py-6">No participants yet.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
