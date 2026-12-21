export async function request(action: string, fields: object = {}, signal?: AbortSignal) {
  const response = await fetch("/api/admin", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, action }), cache: "no-store", signal,
  });
  if (response.status === 401 && action !== "login") window.location.replace("/admin/login");
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}
