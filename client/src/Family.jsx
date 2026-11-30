import { useState } from 'react';
import { api } from './api.js';
import { useApp, useAction } from './context.js';
import { Page, Avatar } from './ui.jsx';

export default function Family() {
  const { user, family, members, setMe, logout } = useApp();
  const { run, error } = useAction();
  const [copied, setCopied] = useState(false);

  const leave = () =>
    window.confirm('Leave this family? You will need the invite code to rejoin.') &&
    run(async () => setMe(await api('/family/leave', { method: 'POST' })));

  return (
    <Page title={family.name} subtitle="Members and invites" error={error}>
      <section className="card">
        <h2>Invite code</h2>
        <p className="code">{family.code}</p>
        <p>
          Anyone with this code can join and see your family's information. Share it only with
          family.
        </p>
        <button
          className="secondary"
          onClick={() => navigator.clipboard?.writeText(family.code).then(() => setCopied(true))}
        >
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </section>
      <section className="card">
        <h2>Members ({members.length})</h2>
        <ul>
          {members.map((m) => (
            <li key={m.id}>
              <Avatar name={m.name} />
              <span className="grow">
                <b>
                  {m.name}
                  {m.id === user.id && ' (you)'}
                </b>
                <small>{m.email}</small>
              </span>
            </li>
          ))}
        </ul>
        <div className="row actions">
          <button onClick={logout}>Log out</button>
          <button className="danger" onClick={leave}>
            Leave family
          </button>
        </div>
      </section>
    </Page>
  );
}
