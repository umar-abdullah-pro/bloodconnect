const API_URL = import.meta.env.VITE_API_URL || "";

export const api = async (endpoint, options = {}) => {
  const { headers, ...restOptions } = options;

  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...headers,
    },
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }

  return data ?? {};
};
