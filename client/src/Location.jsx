import { useState } from 'react';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { ago } from './dates.js';
import { Page, Avatar } from './ui.jsx';

const position = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser cannot share location'));
    navigator.geolocation.getCurrentPosition(
      resolve,
      () => reject(new Error('Location was blocked or unavailable')),
      { timeout: 15000 }
    );
  });

export default function Location() {
  const { user, members } = useApp();
  const locations = useLive('locations');
  const { run, error, busy } = useAction(locations.reload);
  const [shown, setShown] = useState(null);
  const find = (id) => locations.items.find((l) => l._id === id);

  const share = () =>
    run(async () => {
      const { coords } = await position();
      await api('/locations/me', {
        method: 'PUT',
        body: { lat: coords.latitude, lng: coords.longitude },
      });
    });

  return (
    <Page
      title="Location"
      subtitle="Nothing is shared until you press the button. It does not track you in the background."
      error={error || locations.error}
    >
      <section className="card">
        <ul>
          {members.map((m) => {
            const l = find(m.id);
            return (
              <li key={m.id}>
                <Avatar name={m.name} />
                <span className="grow">
                  <b>
                    {m.name}
                    {m.id === user.id && ' (you)'}
                  </b>
                  <small>{l ? `Shared ${ago(l.updatedAt)}` : 'Not sharing'}</small>
                </span>
                {l && (
                  <button className="secondary" onClick={() => setShown(m.id)}>
                    View map
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <div className="row actions">
          <button onClick={share} disabled={busy}>
            {find(user.id) ? 'Update my location' : 'Share my location'}
          </button>
          {find(user.id) && (
            <button
              className="secondary"
              onClick={() => run(() => api('/locations/me', { method: 'DELETE' }))}
            >
              Stop sharing
            </button>
          )}
        </div>
      </section>
      {(() => {
        const shownLoc = shown && find(shown);
        if (!shownLoc) return null;
        const { lat, lng } = shownLoc;
        const box = [lng - 0.01, lat - 0.006, lng + 0.01, lat + 0.006].join(',');
        return (
          <section className="card">
            <h2>{members.find((m) => m.id === shown)?.name}</h2>
            <iframe
              title="Map"
              className="map"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${box}&marker=${lat},${lng}`}
            />
            <p>
              <a
                href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Open larger map
              </a>
            </p>
          </section>
        );
      })()}
    </Page>
  );
}
