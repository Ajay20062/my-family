import { useCallback, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, getToken, setToken } from './api.js';
import { AppContext } from './context.js';
import { Login, FamilySetup } from './Auth.jsx';
import Home from './Home.jsx';
import Calendar from './Calendar.jsx';
import Tasks from './Tasks.jsx';
import Shopping from './Shopping.jsx';
import Chat from './Chat.jsx';
import Photos from './Photos.jsx';
import Location from './Location.jsx';
import Family from './Family.jsx';
import { Avatar } from './ui.jsx';

const NAV = [
  ['/', 'home', 'Home', Home],
  ['/calendar', 'calendar', 'Calendar', Calendar],
  ['/tasks', 'tasks', 'Tasks', Tasks],
  ['/shopping', 'shopping', 'Shopping', Shopping],
  ['/chat', 'chat', 'Chat', Chat],
  ['/photos', 'photos', 'Photos', Photos],
  ['/location', 'location', 'Location', Location],
  ['/family', 'family', 'Family', Family],
];

const ICONS = {
  home: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v11h14V9M9 20v-6h6v6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  tasks: (
    <>
      <path d="m5 12 4 4L19 6" />
      <path d="M20 12v7H4V5h11" />
    </>
  ),
  shopping: (
    <>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6" />
      <circle cx="10" cy="21" r="1" />
      <circle cx="18" cy="21" r="1" />
    </>
  ),
  chat: (
    <>
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
    </>
  ),
  photos: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </>
  ),
  location: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  family: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.2a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6V20" />
    </>
  ),
};

function NavIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}

function FamilyShell({ me, value }) {
  const location = useLocation();
  const current = NAV.find(([to]) => to === location.pathname);
  return (
    <div className="shell">
      <nav className="side-nav" aria-label="Main navigation">
        <NavLink to="/" end className="brand">
          <span className="brand-mark" aria-hidden="true">
            f
          </span>
          <span className="brand-copy">
            <strong>ourplace</strong>
            <small>A space for your family</small>
          </span>
        </NavLink>
        <div className="nav-section-label">YOUR HOME</div>
        <div className="nav-links">
          {NAV.map(([to, icon, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <NavIcon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
        <div className="nav-family">
          <span className="family-mark" aria-hidden="true">
            ⌂
          </span>
          <span>
            <small>FAMILY SPACE</small>
            <strong>{me.family.name}</strong>
          </span>
        </div>
        <button className="nav-account" type="button" onClick={value.logout}>
          <Avatar name={me.user.name} />
          <span>
            <strong>{me.user.name}</strong>
            <small>Log out</small>
          </span>
          <span className="logout-arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </nav>
      <main className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              f
            </span>
            <span>{me.family.name}</span>
          </div>
          <p>
            <span>YOUR FAMILY SPACE</span>
            <strong>{current?.[2] || 'Home'}</strong>
          </p>
          <div className="topbar-user">
            <span>{me.user.name}</span>
            <Avatar name={me.user.name} />
          </div>
        </header>
        <Routes>
          {NAV.map(([to, , , Component]) => (
            <Route key={to} path={to} element={<Component />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="mobile-nav" aria-label="Main navigation">
        {NAV.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <NavIcon name={icon} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  const [token, setTokenState] = useState(getToken);
  const [me, setMe] = useState(null);
  const [socket, setSocket] = useState(null);
  const [error, setError] = useState('');
  const [profileLoading, setProfileLoading] = useState(Boolean(getToken()));

  const refresh = useCallback(async () => {
    setProfileLoading(true);
    try {
      const data = await api('/me');
      setMe(data);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const signIn = (value) => {
    setToken(value);
    setTokenState(value);
    setProfileLoading(Boolean(value));
    setError('');
  };
  const logout = () => {
    signIn(null);
    setMe(null);
  };

  useEffect(() => {
    if (!token) return;
    refresh();
    const s = io({ auth: { token } });
    s.on('changed', (name) => name === 'members' && refresh());
    setSocket(s);
    return () => {
      s.close();
      setSocket(null);
    };
  }, [token, refresh]);

  if (!token) return <Login onToken={signIn} />;
  if (!me)
    return (
      <main className="center">
        <section className="card loading-card" aria-live="polite">
          <span className="brand-mark" aria-hidden="true">
            f
          </span>
          {profileLoading ? (
            <p>Opening your family space…</p>
          ) : (
            <>
              <p className="error" role="alert">
                {error || 'We could not load your family space.'}
              </p>
              <button onClick={refresh}>Try again</button>
            </>
          )}
        </section>
      </main>
    );

  const value = { ...me, setMe, socket, logout };
  return (
    <AppContext.Provider value={value}>
      {!me.family ? <FamilySetup /> : <FamilyShell me={me} value={value} />}
    </AppContext.Provider>
  );
}
