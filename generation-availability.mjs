export const generationComingSoon = "곧 오픈합니다. Coming soon. 관리자만 사용할 수 있습니다.";

export function showGenerationComingSoon() {
  window.alert(generationComingSoon);
}

export async function requireGenerationAccess() {
  try {
    const response = await fetch("/.netlify/functions/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin.generation_access" }),
      cache: "no-store",
    });
    if (response.ok && (await response.json())?.ok === true) return true;
  } catch {}
  showGenerationComingSoon();
  return false;
}
