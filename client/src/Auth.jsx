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
        <div className="brand-mark auth-mark" aria-hidden="true">
          f
        </div>
        <span className="eyebrow">A LITTLE SPACE, JUST FOR YOU</span>
        <h1>
          Good things
          <br />
          grow together.
        </h1>
        <p>Plans, chores and memories — shared with the people who make a home.</p>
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
            <p className="error notice" role="alert" aria-live="assertive">
              {error}
            </p>
          )}
          <button disabled={busy}>
            {busy ? 'One moment…' : isNew ? 'Create account' : 'Log in'}
          </button>
        </form>
        <button
          type="button"
          className="link"
          onClick={() => setMode(isNew ? 'login' : 'register')}
        >
          {isNew ? 'I already have an account' : 'New here? Create an account'}
        </button>
        <p className="auth-footnote">PRIVATE TO YOUR FAMILY · ALWAYS IN SYNC</p>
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
        <div className="brand-mark auth-mark" aria-hidden="true">
          f
        </div>
        <span className="eyebrow">MAKE ROOM FOR EVERYONE</span>
        <h1>Welcome, {user.name}.</h1>
        <p>Start a family space of your own, or join one with a personal invite code.</p>
        <form onSubmit={send('/family')}>
          <label>
            Family name
            <input name="name" required maxLength={50} autoComplete="organization" />
          </label>
          <button disabled={busy}>{busy ? 'Setting things up…' : 'Create family'}</button>
        </form>
        <p className="divider">or</p>
        <form onSubmit={send('/family/join')}>
          <label>
            Invite code
            <input
              name="code"
              required
              maxLength={8}
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          <button className="secondary" disabled={busy}>
            {busy ? 'Joining…' : 'Join family'}
          </button>
        </form>
        {error && (
          <p className="error notice" role="alert" aria-live="assertive">
            {error}
          </p>
        )}
        <button type="button" className="link" onClick={logout}>
          Log out
        </button>
      </section>
    </main>
  );
}
