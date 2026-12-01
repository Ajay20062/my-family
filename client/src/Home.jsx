import { Link } from 'react-router-dom';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { upcoming, niceDate } from './dates.js';
import { Page, Empty } from './ui.jsx';

export default function Home() {
  const { user, family } = useApp();
  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const events = useLive('events');
  const tasks = useLive('tasks');
  const shopping = useLive('shopping');
  const messages = useLive('messages');
  const { run, error } = useAction(tasks.reload);

  const next = upcoming(events.items, 4);
  const mine = tasks.items.filter((t) => !t.done && t.assigneeId === user.id);
  const toBuy = shopping.items.filter((i) => !i.bought);
  const allErrors = error || events.error || tasks.error || shopping.error || messages.error;
  const taskStatus = tasks.loading ? 'Loading your tasks…' : "You're all caught up.";
  const eventStatus = events.loading ? 'Finding what’s coming up…' : 'Nothing planned just yet.';

  return (
    <Page
      title={`Hello, ${user.name}`}
      subtitle={`${dateLabel} · ${family.name}`}
      error={allErrors}
    >
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="eyebrow">A LITTLE MORE IN SYNC</span>
          <h2>
            Home feels better
            <br />
            when it’s shared.
          </h2>
          <p>Your plans, lists and little moments — all in one place.</p>
        </div>
        <div className="welcome-detail" aria-hidden="true">
          <span className="sun-disc" />
          <span className="home-line">⌂</span>
          <span className="welcome-note">
            made of
            <br />
            everyday things
          </span>
        </div>
      </section>

      <section className="quick-links" aria-label="Quick links">
        <Link to="/calendar">
          <span className="quick-symbol">01</span>
          <span>
            <strong>Plan the week</strong>
            <small>See your calendar</small>
          </span>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link to="/tasks">
          <span className="quick-symbol">02</span>
          <span>
            <strong>Share the load</strong>
            <small>{mine.length ? `${mine.length} for you` : 'Check family tasks'}</small>
          </span>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link to="/shopping">
          <span className="quick-symbol">03</span>
          <span>
            <strong>Pick up a few things</strong>
            <small>{toBuy.length ? `${toBuy.length} on the list` : 'Open the list'}</small>
          </span>
          <b aria-hidden="true">↗</b>
        </Link>
      </section>

      <div className="section-heading">
        <div>
          <span className="eyebrow">THE FAMILY BOARD</span>
          <h2>At a glance</h2>
        </div>
        <span className="board-date">{dateLabel}</span>
      </div>
      <div className="grid home-grid">
        <section className="card overview-card upcoming-card">
          <div className="card-heading">
            <span className="card-kicker">01 / ON THE HORIZON</span>
            <h2>
              <Link to="/calendar">
                Coming up <span aria-hidden="true">↗</span>
              </Link>
            </h2>
          </div>
          {next.length ? (
            <ul>
              {next.map((e) => (
                <li key={e._id}>
                  <span className="event-marker" aria-hidden="true" />
                  <span className="grow">
                    <b>{e.title}</b>
                    <small>
                      {niceDate(e.on)}
                      {e.time ? ` · ${e.time}` : ''}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{eventStatus}</Empty>
          )}
        </section>
        <section className="card overview-card task-card">
          <div className="card-heading">
            <span className="card-kicker">02 / YOUR TO-DO</span>
            <h2>
              <Link to="/tasks">
                My tasks <span aria-hidden="true">↗</span>
              </Link>
            </h2>
          </div>
          {mine.length ? (
            <ul>
              {mine.slice(0, 5).map((t) => (
                <li key={t._id}>
                  <label className="check grow">
                    <input
                      type="checkbox"
                      checked={false}
                      aria-label={`Mark ${t.title} complete`}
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
            <Empty>{taskStatus}</Empty>
          )}
        </section>
        <section className="card overview-card shopping-card">
          <div className="card-heading">
            <span className="card-kicker">03 / DON’T FORGET</span>
            <h2>
              <Link to="/shopping">
                On the list <span className="count-badge">{toBuy.length}</span>
              </Link>
            </h2>
          </div>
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
            <Empty>{shopping.loading ? 'Checking the list…' : 'The list is clear for now.'}</Empty>
          )}
        </section>
        <section className="card overview-card messages-card">
          <div className="card-heading">
            <span className="card-kicker">04 / A NOTE FROM HOME</span>
            <h2>
              <Link to="/chat">
                Latest messages <span aria-hidden="true">↗</span>
              </Link>
            </h2>
          </div>
          {messages.items.length ? (
            <ul>
              {messages.items
                .slice(-4)
                .reverse()
                .map((m) => (
                  <li key={m._id}>
                    <span className="grow">
                      <small>{m.authorName}</small>
                      <span className="message-preview">{m.body}</span>
                    </span>
                  </li>
                ))}
            </ul>
          ) : (
            <Empty>
              {messages.loading ? 'Listening for a hello…' : 'Say hello to your family.'}
            </Empty>
          )}
        </section>
      </div>
      <footer className="home-footer">
        <span>
          OURPLACE <i aria-hidden="true">·</i> THE GOOD STUFF HAPPENS TOGETHER
        </span>
        <Link to="/family">
          Family details <span aria-hidden="true">↗</span>
        </Link>
      </footer>
    </Page>
  );
}
