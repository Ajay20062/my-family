export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Every value from the client is type-checked, which also blocks query-operator injection.
export function text(value, label, { max = 100, required = true } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HttpError(400, `${label} must be text`);
  const clean = value.trim();
  if (required && !clean) throw new HttpError(400, `${label} is required`);
  if (clean.length > max) throw new HttpError(400, `${label} is too long (max ${max} characters)`);
  return clean;
}

export function date(value, label, { required = true } = {}) {
  const clean = text(value, label, { required });
  if (!clean) return '';
  const parsed = new Date(`${clean}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(clean) ||
    Number.isNaN(+parsed) ||
    !parsed.toISOString().startsWith(clean)
  )
    throw new HttpError(400, `${label} must be a valid date`);
  return clean;
}

export function time(value) {
  const clean = text(value, 'Time', { required: false });
  if (clean && !/^([01]\d|2[0-3]):[0-5]\d$/.test(clean))
    throw new HttpError(400, 'Time must be HH:MM');
  return clean;
}

export function bool(value, label) {
  if (typeof value !== 'boolean') throw new HttpError(400, `${label} must be true or false`);
  return value;
}

export function number(value, label, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw new HttpError(400, `${label} is out of range`);
  return value;
}
