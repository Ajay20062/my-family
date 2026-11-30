import { Link } from 'react-router-dom';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { upcoming, niceDate } from './dates.js';
import { Page, Empty } from './ui.jsx';

export default function Home() {
  const { user } = useApp();
  const events = useLive('events');
  const tasks = useLive('tasks');
  const shopping = useLive('shopping');
  const messages = useLive('messages');
  const { run, error } = useAction(tasks.reload);

  const next = upcoming(events.items, 4);
  const mine = tasks.items.filter((t) => !t.done && t.assigneeId === user.id);
  const toBuy = shopping.items.filter((i) => !i.bought);

  return (
    <Page
      title={`Hello, ${user.name}`}
      subtitle={new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}
      error={error || events.error}
    >
      <div className="grid">
        <section className="card">
          <h2>
            <Link to="/calendar">Coming up</Link>
          </h2>
          {next.length ? (
            <ul>
              {next.map((e) => (
                <li key={e._id}>
                  <span className="grow">
                    <b>
                      {e.type === 'birthday' ? '🎂 ' : e.type === 'reminder' ? '⏰ ' : ''}
                      {e.title}
                    </b>
                    <small>
                      {niceDate(e.on)} {e.time}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing planned yet.</Empty>
          )}
        </section>
        <section className="card">
          <h2>
            <Link to="/tasks">My tasks</Link>
          </h2>
          {mine.length ? (
            <ul>
              {mine.slice(0, 5).map((t) => (
                <li key={t._id}>
                  <label className="check grow">
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() =>
                        run(() => api(`/tasks/${t._id}`, { method: 'PATCH', body: { done: true } }))
                      }
                    />
                    <span>
                      {t.title}
                      {t.due && <small>Due {niceDate(t.due)}</small>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>You're all caught up.</Empty>
          )}
        </section>
        <section className="card">
          <h2>
            <Link to="/shopping">To buy ({toBuy.length})</Link>
          </h2>
          {toBuy.length ? (
            <ul>
              {toBuy.slice(0, 5).map((i) => (
                <li key={i._id}>
                  <span className="grow">{i.name}</span>
                  <small>{i.qty}</small>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>The list is empty.</Empty>
          )}
        </section>
        <section className="card">
          <h2>
            <Link to="/chat">Latest messages</Link>
          </h2>
          {messages.items.length ? (
            <ul>
              {messages.items.slice(-4).map((m) => (
                <li key={m._id}>
                  <span className="grow">
                    <small>{m.authorName}</small>
                    {m.body}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Say hello to your family.</Empty>
          )}
        </section>
      </div>
    </Page>
  );
}
