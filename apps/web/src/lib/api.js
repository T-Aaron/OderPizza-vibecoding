const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const { body, headers, signal, ...requestOptions } = options;
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    ...requestOptions,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    // A malformed success response is not a confirmed order creation.
    throw new ApiError(
      'Không đọc được phản hồi máy chủ.',
      response.ok ? undefined : response.status,
    );
  }
  if (!response.ok) {
    throw new ApiError(
      data.error || 'Không thể thực hiện yêu cầu.',
      response.status,
    );
  }
  return data;
}
