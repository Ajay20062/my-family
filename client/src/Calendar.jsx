import { useState } from 'react';
import { api } from './api.js';
import { useLive, useAction } from './context.js';
import { dateInYear, niceDate, toKey, today } from './dates.js';
import { Page, Empty, DeleteButton, submit } from './ui.jsx';

const ICON = { event: '📌', birthday: '🎂', reminder: '⏰' };

export default function Calendar() {
  const events = useLive('events');
  const { run, error, busy } = useAction(events.reload);
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [selected, setSelected] = useState(today);

  const year = month.getFullYear();
  const days = new Date(year, month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7; // week starts on Monday
  const on = (key) =>
    events.items
      .filter((e) => dateInYear(e, Number(key.slice(0, 4))) === key)
      .sort((a, b) => a.time.localeCompare(b.time));
  const move = (n) => {
    const next = new Date(year, month.getMonth() + n, 1);
    setMonth(next);
    setSelected(toKey(next));
  };
  const dayEvents = on(selected);

  return (
    <Page title="Calendar" subtitle="Birthdays repeat every year." error={error || events.error}>
      <div className="split">
        <section className="card">
          <div className="month-head">
            <button className="icon" onClick={() => move(-1)} aria-label="Previous month">
              ‹
            </button>
            <h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <button className="icon" onClick={() => move(1)} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="month">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <b key={d}>{d}</b>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`gap${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const key = toKey(new Date(year, month.getMonth(), i + 1));
              const found = on(key);
              return (
                <button
                  key={key}
                  onClick={() => setSelected(key)}
                  aria-pressed={key === selected}
                  aria-label={`${niceDate(key)}, ${found.length} events`}
                  className={key === today() ? 'day today' : 'day'}
                >
                  {i + 1}
                  <span className="dots">
                    {found.slice(0, 3).map((e) => (
                      <i key={e._id} className={e.type} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <section className="card">
          <h2>{niceDate(selected)}</h2>
          {dayEvents.length ? (
            <ul>
              {dayEvents.map((e) => (
                <li key={e._id}>
                  <span>{ICON[e.type]}</span>
                  <span className="grow">
                    <b>{e.title}</b>
                    <small>{[e.time, e.notes].filter(Boolean).join(' · ')}</small>
                  </span>
                  <DeleteButton
                    label={e.title}
                    onClick={() => run(() => api(`/events/${e._id}`, { method: 'DELETE' }))}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>
              {events.loading ? 'Loading your calendar…' : 'Nothing on this day. Add a plan below.'}
            </Empty>
          )}
          <h3>Add to this day</h3>
          <form
            onSubmit={submit((body) =>
              run(() => api('/events', { method: 'POST', body: { ...body, date: selected } }))
            )}
          >
            <label>
              Title
              <input name="title" required maxLength={100} />
            </label>
            <div className="row">
              <label>
                Type
                <select name="type">
                  <option value="event">Event</option>
                  <option value="birthday">Birthday</option>
                  <option value="reminder">Reminder</option>
                </select>
              </label>
              <label>
                Time
                <input name="time" type="time" />
              </label>
            </div>
            <label>
              Notes
              <input name="notes" maxLength={500} />
            </label>
            <button disabled={busy}>Add</button>
          </form>
        </section>
      </div>
    </Page>
  );
}
