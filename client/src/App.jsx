import { useCallback, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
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

const NAV = [
  ['/', '🏠', 'Home', Home],
  ['/calendar', '📅', 'Calendar', Calendar],
  ['/tasks', '✅', 'Tasks', Tasks],
  ['/shopping', '🛒', 'Shopping', Shopping],
  ['/chat', '💬', 'Chat', Chat],
  ['/photos', '📷', 'Photos', Photos],
  ['/location', '📍', 'Location', Location],
  ['/family', '👪', 'Family', Family],
];

export default function App() {
  const [token, setTokenState] = useState(getToken);
  const [me, setMe] = useState(null);
  const [socket, setSocket] = useState(null);
  const [error, setError] = useState('');

  const refresh = useCallback(
    () =>
      api('/me')
        .then((data) => {
          setMe(data);
          setError('');
        })
        .catch((e) => setError(e.message)),
    []
  );

  const signIn = (value) => {
    setToken(value);
    setTokenState(value);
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
        <p>{error || 'Loading…'}</p>
        {error && <button onClick={refresh}>Try again</button>}
      </main>
    );

  const value = { ...me, setMe, socket, logout };
  return (
    <AppContext.Provider value={value}>
      {!me.family ? (
        <FamilySetup />
      ) : (
        <div className="shell">
          <nav aria-label="Main">
            <div className="brand">
              🏡 <span>{me.family.name}</span>
            </div>
            {NAV.map(([to, icon, label]) => (
              <NavLink key={to} to={to} end>
                <span aria-hidden="true">{icon}</span>
                {label}
              </NavLink>
            ))}
          </nav>
          <main>
            <Routes>
              {NAV.map(([to, , , Component]) => (
                <Route key={to} path={to} element={<Component />} />
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      )}
    </AppContext.Provider>
  );
}
