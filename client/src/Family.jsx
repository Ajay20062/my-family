import { useState } from 'react';
import { api } from './api.js';
import { useApp, useAction } from './context.js';
import { Page, Avatar } from './ui.jsx';

export default function Family() {
  const { user, family, members, setMe, logout } = useApp();
  const { run, error, busy } = useAction();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  const leave = () =>
    window.confirm('Leave this family? You will need the invite code to rejoin.') &&
    run(async () => setMe(await api('/family/leave', { method: 'POST' })));

  const copyCode = async () => {
    setCopied(false);
    setCopyError('');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(family.code);
      } else {
        throw new Error('Clipboard access is unavailable');
      }
      setCopied(true);
    } catch {
      const field = document.createElement('textarea');
      field.value = family.code;
      field.setAttribute('readonly', '');
      field.className = 'copy-helper';
      try {
        document.body.appendChild(field);
        field.select();
        if (document.execCommand('copy')) setCopied(true);
        else setCopyError('Could not copy the code. Select and copy it instead.');
      } catch {
        setCopyError('Could not copy the code. Select and copy it instead.');
      } finally {
        field.remove();
      }
    }
  };

  return (
    <Page title={family.name} subtitle="Members and invites" error={error || copyError}>
      <section className="card">
        <span className="card-kicker">GROW YOUR CIRCLE</span>
        <h2>Invite someone in</h2>
        <p>Share this code with someone you trust so they can join your family space.</p>
        <p className="code">{family.code}</p>
        <p>
          Anyone with this code can join and see your family's information. Share it only with
          family.
        </p>
        <button type="button" className="secondary" onClick={copyCode}>
          {copied ? 'Copied to clipboard' : 'Copy invite code'}
        </button>
        {copied && (
          <span className="copy-status" role="status">
            Ready to share with your family.
          </span>
        )}
      </section>
      <section className="card">
        <div className="card-heading">
          <div>
            <span className="card-kicker">AT HOME TOGETHER</span>
            <h2>
              Family members <span className="count-badge">{members.length}</span>
            </h2>
          </div>
        </div>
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
          <button type="button" className="secondary" onClick={logout}>
            Log out
          </button>
          <button type="button" className="danger" disabled={busy} onClick={leave}>
            {busy ? 'Leaving…' : 'Leave family'}
          </button>
        </div>
      </section>
    </Page>
  );
}
