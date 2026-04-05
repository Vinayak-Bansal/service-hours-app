import { useState, useEffect } from 'react';
import { api } from '../api';
import AuthPage from './AuthPage';

// This page renders when a student scans a QR code link like /checkin/3
export default function CheckinPage({ eventId, user, onLogin }) {
  const [status, setStatus] = useState('loading'); // loading | ready | success | error | login
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) {
      setStatus('login');
      return;
    }
    loadEvent();
  }, [user]);

  async function loadEvent() {
    try {
      const data = await api.getEvent(eventId);
      setEvent(data);
      setStatus('ready');
    } catch {
      setStatus('error');
      setMessage('Event not found.');
    }
  }

  async function handleCheckin() {
    try {
      await api.checkin(eventId);
      setStatus('success');
      setMessage('You\'re checked in! Hours have been added to your log.');
    } catch (err) {
      setStatus('error');
      setMessage(err.message);
    }
  }

  // If not logged in, show auth first
  if (status === 'login') {
    return (
      <div>
        <div className="bg-blue-600 text-white text-center py-3 text-sm font-medium">
          Sign in to check in to this event
        </div>
        <AuthPage onLogin={onLogin} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 px-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8 max-w-sm w-full text-center">
        {status === 'loading' && <p className="text-slate-400">Loading event…</p>}

        {status === 'ready' && event && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center mx-auto mb-4 text-2xl">
              📅
            </div>
            <h2 className="font-display font-bold text-xl text-slate-800">{event.title}</h2>
            <p className="text-sm text-slate-400 mt-1">{event.date} · {event.hours}h</p>
            {event.description && <p className="text-sm text-slate-500 mt-3">{event.description}</p>}
            <button
              onClick={handleCheckin}
              className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition"
            >
              ✓ Check In
            </button>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="font-display font-bold text-xl text-emerald-700">Checked In!</h2>
            <p className="text-sm text-slate-500 mt-2">{message}</p>
            <a
              href="/"
              className="inline-block mt-6 px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition"
            >
              Go to Dashboard
            </a>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="font-display font-bold text-xl text-red-600">Oops</h2>
            <p className="text-sm text-slate-500 mt-2">{message}</p>
            <a
              href="/"
              className="inline-block mt-6 px-6 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:border-slate-300 transition"
            >
              Go to Dashboard
            </a>
          </>
        )}
      </div>
    </div>
  );
}
