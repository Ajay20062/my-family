export function Page({ title, subtitle, error, children }) {
  return (
    <>
      <header className="page-head">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {children}
    </>
  );
}

export const Empty = ({ children }) => <p className="empty">{children}</p>;

export function DeleteButton({ label, onClick }) {
  return (
    <button
      type="button"
      className="icon"
      aria-label={`Delete ${label}`}
      title="Delete"
      onClick={() => window.confirm(`Delete "${label}"?`) && onClick()}
    >
      ✕
    </button>
  );
}

export const Avatar = ({ name = '?' }) => {
  const hue = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 360;
  return (
    <span className="avatar" style={{ background: `hsl(${hue} 55% 38%)` }}>
      {name[0]?.toUpperCase()}
    </span>
  );
};

// Reads a form's fields into an object, then clears it if the submit succeeded.
export const submit = (handler) => async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  if (await handler(Object.fromEntries(new FormData(form)), form)) form.reset();
};
