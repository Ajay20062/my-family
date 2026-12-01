import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { ago } from './dates.js';
import { Page, Empty, DeleteButton, Avatar } from './ui.jsx';

export default function Chat() {
  const { user } = useApp();
  const chat = useLive('messages');
  const { run, error, busy } = useAction(chat.reload);
  const [draft, setDraft] = useState('');
  const box = useRef(null);
  const newest = chat.items.at(-1)?._id;

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [newest]);

  const send = async (e) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    if (await run(() => api('/messages', { method: 'POST', body: { body: draft } }))) setDraft('');
  };

  return (
    <Page title="Family chat" error={error || chat.error}>
      <section className="card chat">
        <div className="messages" ref={box} aria-live="polite">
          {!chat.items.length && (
            <Empty>
              {chat.loading
                ? 'Loading your family conversation…'
                : chat.error
                  ? 'Messages are unavailable right now.'
                  : 'No messages yet. Send the first hello.'}
            </Empty>
          )}
          {chat.items.map((m) => (
            <div key={m._id} className={m.createdBy === user.id ? 'msg own' : 'msg'}>
              <Avatar name={m.authorName} />
              <div className="bubble">
                <small>
                  {m.authorName} · {ago(m.createdAt)}
                </small>
                {m.body}
              </div>
              {m.createdBy === user.id && (
                <DeleteButton
                  label={m.body.slice(0, 30)}
                  onClick={() => run(() => api(`/messages/${m._id}`, { method: 'DELETE' }))}
                />
              )}
            </div>
          ))}
        </div>
        <form className="send" onSubmit={send}>
          <input
            aria-label="Message"
            placeholder="Write a message"
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button disabled={busy || !draft.trim()}>{busy ? 'Sending…' : 'Send'}</button>
        </form>
      </section>
    </Page>
  );
}
