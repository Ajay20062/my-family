import { api } from './api.js';
import { useLive, useAction } from './context.js';
import { Page, Empty, DeleteButton, submit } from './ui.jsx';

export default function Shopping() {
  const list = useLive('shopping');
  const { run, error, busy } = useAction(list.reload);
  const items = [...list.items].sort((a, b) => a.bought - b.bought);

  return (
    <Page
      title="Shopping list"
      subtitle="Everyone sees changes as they happen."
      error={error || list.error}
    >
      <form
        className="card inline"
        onSubmit={submit((body) => run(() => api('/shopping', { method: 'POST', body })))}
      >
        <label className="grow">
          Item
          <input name="name" required maxLength={100} />
        </label>
        <label>
          Quantity
          <input name="qty" maxLength={30} placeholder="2 kg" />
        </label>
        <button disabled={busy}>Add item</button>
      </form>
      <section className="card">
        {items.length ? (
          <ul>
            {items.map((i) => (
              <li key={i._id} className={i.bought ? 'done' : ''}>
                <label className="check grow">
                  <input
                    type="checkbox"
                    checked={i.bought}
                    onChange={(e) =>
                      run(() =>
                        api(`/shopping/${i._id}`, {
                          method: 'PATCH',
                          body: { bought: e.target.checked },
                        })
                      )
                    }
                  />
                  <span>
                    {i.name}
                    <small>{i.qty}</small>
                  </span>
                </label>
                <DeleteButton
                  label={i.name}
                  onClick={() => run(() => api(`/shopping/${i._id}`, { method: 'DELETE' }))}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{list.loading ? 'Loading…' : 'Nothing to buy.'}</Empty>
        )}
        {items.some((i) => i.bought) && (
          <button
            className="secondary"
            onClick={() => run(() => api('/shopping-clear', { method: 'POST' }))}
          >
            Clear bought items
          </button>
        )}
      </section>
    </Page>
  );
}
