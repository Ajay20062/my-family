import { useEffect, useState } from 'react';
import { api } from './api.js';
import { useApp, useLive, useAction } from './context.js';
import { Page, Empty, DeleteButton, submit } from './ui.jsx';

// Photos need the login token, so they are fetched and shown from a temporary object URL.
function Photo({ photo }) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url = '';
    let gone = false;
    api(`/photos/${photo._id}/file`, { blob: true })
      .then((blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      URL.revokeObjectURL(url);
    };
  }, [photo._id]);
  return src ? (
    <img src={src} alt={photo.caption || 'Family photo'} />
  ) : (
    <div className="placeholder" role="status">
      {failed ? 'Photo unavailable' : 'Loading photo…'}
    </div>
  );
}

export default function Photos() {
  const { members } = useApp();
  const photos = useLive('photos');
  const { run, error, busy } = useAction(photos.reload);

  return (
    <Page
      title="Photo album"
      subtitle="JPG, PNG, GIF or WebP, up to 5 MB."
      error={error || photos.error}
    >
      <form
        className="card inline"
        onSubmit={submit((_, form) =>
          run(() => api('/photos', { method: 'POST', form: new FormData(form) }))
        )}
      >
        <label>
          Photo
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            required
          />
        </label>
        <label className="grow">
          Caption
          <input name="caption" maxLength={200} />
        </label>
        <button disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
      </form>
      {!photos.items.length && <Empty>{photos.loading ? 'Loading…' : 'No photos yet.'}</Empty>}
      <div className="gallery">
        {photos.items.map((p) => (
          <figure key={p._id} className="card">
            <Photo photo={p} />
            <figcaption>
              <span className="grow">
                {p.caption}
                <small>{members.find((m) => m.id === p.createdBy)?.name || 'Former member'}</small>
              </span>
              <DeleteButton
                label={p.caption || 'this photo'}
                onClick={() => run(() => api(`/photos/${p._id}`, { method: 'DELETE' }))}
              />
            </figcaption>
          </figure>
        ))}
      </div>
    </Page>
  );
}
