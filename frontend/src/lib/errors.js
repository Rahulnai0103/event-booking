const FRIENDLY_MESSAGES = {
  INVALID_CREDENTIALS: "That email or password doesn't look right. Please try again.",
  EMAIL_TAKEN: 'An account with this email already exists. Try signing in instead.',
  EVENT_CODE_EXISTS: 'This event code is already in use. Please choose a different one.',
  SOLD_OUT: 'Sorry, this event just sold out.',
  EVENT_STARTED: "This event has already started, so this action isn't available.",
  ALREADY_CANCELLED: 'This booking was already cancelled.',
  NOT_BOOKING_OWNER: "You don't have permission to do that.",
  FORBIDDEN: "You don't have permission to do that.",
  EVENT_NOT_FOUND: 'This event is no longer available.',
  UNAUTHENTICATED: 'Your session expired. Please sign in again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
};

export function normalizeApiError(err) {
  if (!err?.response) {
    return { status: 0, code: 'NETWORK_ERROR', message: "Can't reach the server. Check your connection and retry.", fieldErrors: {} };
  }
  const { status, data } = err.response;
  const code = data?.error?.code || 'UNKNOWN_ERROR';
  const serverMsg = data?.error?.message || 'An unexpected error occurred.';
  const fieldErrors = {};
  for (const item of data?.error?.details || []) {
    if (item.field) fieldErrors[item.field] = item.message;
  }
  const message = code === 'INSUFFICIENT_SEATS' ? serverMsg : (FRIENDLY_MESSAGES[code] || serverMsg);
  return { status, code, message, fieldErrors };
}
