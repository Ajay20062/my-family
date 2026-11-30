import { useState } from 'react';
import { api } from './api.js';
import { useApp, useAction } from './context.js';
import { submit } from './ui.jsx';

export function Login({ onToken }) {
  const [mode, setMode] = useState('login');
  const { run, error, busy } = useAction();
  const isNew = mode === 'register';

  return (
    <main className="center">
      <section className="card auth">
        <div className="logo">🏡</div>
        <h1>Family App</h1>
        <p>Plans, chores and memories in one place.</p>
        <form
          key={mode}
          onSubmit={submit((body) =>
            run(async () => onToken((await api(`/auth/${mode}`, { method: 'POST', body })).token))
          )}
        >
          {isNew && (
            <label>
              Your name
              <input name="name" required maxLength={40} autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={isNew ? 8 : 1}
              maxLength={72}
              autoComplete={isNew ? 'new-password' : 'current-password'}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy}>{isNew ? 'Create account' : 'Log in'}</button>
        </form>
        <button className="link" onClick={() => setMode(isNew ? 'login' : 'register')}>
          {isNew ? 'I already have an account' : 'New here? Create an account'}
        </button>
      </section>
    </main>
  );
}

export function FamilySetup() {
  const { user, setMe, logout } = useApp();
  const { run, error, busy } = useAction();
  const send = (path) =>
    submit((body) => run(async () => setMe(await api(path, { method: 'POST', body }))));

  return (
    <main className="center">
      <section className="card auth">
        <h1>Hi, {user.name}</h1>
        <p>Start a new family group, or join one with an invite code.</p>
        <form onSubmit={send('/family')}>
          <label>
            Family name
            <input name="name" required maxLength={50} />
          </label>
          <button disabled={busy}>Create family</button>
        </form>
        <p className="divider">or</p>
        <form onSubmit={send('/family/join')}>
          <label>
            Invite code
            <input name="code" required maxLength={8} autoCapitalize="characters" />
          </label>
          <button className="secondary" disabled={busy}>
            Join family
          </button>
        </form>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="link" onClick={logout}>
          Log out
        </button>
      </section>
    </main>
  );
}
