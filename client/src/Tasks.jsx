import { useState } from 'react';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { niceDate, today } from './dates.js';
import { Page, Empty, DeleteButton, submit } from './ui.jsx';

export default function Tasks() {
  const { members } = useApp();
  const tasks = useLive('tasks');
  const { run, error, busy } = useAction(tasks.reload);
  const [who, setWho] = useState('');
  const nameOf = (id) => members.find((m) => m.id === id)?.name || 'Anyone';
  const shown = tasks.items
    .filter((t) => !who || t.assigneeId === who)
    .sort((a, b) => a.done - b.done);

  return (
    <Page title="Tasks" subtitle="Assign chores and tick them off." error={error || tasks.error}>
      <form
        className="card inline"
        onSubmit={submit((body) => run(() => api('/tasks', { method: 'POST', body })))}
      >
        <label className="grow">
          Task
          <input name="title" required maxLength={100} />
        </label>
        <label>
          Assign to
          <select name="assigneeId">
            <option value="">Anyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Due
          <input name="due" type="date" />
        </label>
        <button disabled={busy}>Add task</button>
      </form>
      <section className="card">
        <label className="filter">
          Show tasks for
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">Everyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        {shown.length ? (
          <ul>
            {shown.map((t) => (
              <li key={t._id} className={t.done ? 'done' : ''}>
                <label className="check grow">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={(e) =>
                      run(() =>
                        api(`/tasks/${t._id}`, {
                          method: 'PATCH',
                          body: { done: e.target.checked },
                        })
                      )
                    }
                  />
                  <span>
                    {t.title}
                    <small className={!t.done && t.due && t.due < today() ? 'late' : ''}>
                      {nameOf(t.assigneeId)}
                      {t.due && ` · due ${niceDate(t.due)}`}
                    </small>
                  </span>
                </label>
                <DeleteButton
                  label={t.title}
                  onClick={() => run(() => api(`/tasks/${t._id}`, { method: 'DELETE' }))}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{tasks.loading ? 'Loading…' : 'No tasks here.'}</Empty>
        )}
      </section>
    </Page>
  );
}
