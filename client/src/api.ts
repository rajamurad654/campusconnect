const API = "http://localhost:5000/api";

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  // photos ke saath FormData jata hai, usme Content-Type browser khud lagata hai
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${API}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body
      ? isForm
        ? (options.body as FormData)
        : JSON.stringify(options.body)
      : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}