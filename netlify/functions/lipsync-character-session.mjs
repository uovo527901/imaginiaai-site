import { confirmEmail, getUser, login, logout, refreshSession, signup, verifyRequestOrigin } from "@netlify/identity";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });

export default async function characterSession(request) {
  try {
    if (request.method === "GET") {
      if (await refreshSession()) return json({ refreshed: true });
      const user = await getUser();
      return json({ member: user?.confirmedAt ? user.id : null });
    }
    verifyRequestOrigin(request);
    if (request.headers.get("content-type") !== "application/json" || Number(request.headers.get("content-length")) > 4096) return json({ error: "요청을 확인해 주세요." }, 400);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 4096) return json({ error: "요청을 확인해 주세요." }, 400);
    const { action, email, password, token } = JSON.parse(raw) ?? {};
    if (action === "logout") {
      await logout();
      return json({ member: null });
    }
    if (action === "confirm" && typeof token === "string" && token.length && token.length <= 1024) {
      await confirmEmail(token);
      return json({ confirmed: true });
    }
    if (!["login", "signup"].includes(action) || typeof email !== "string" || typeof password !== "string" ||
      !email || email.length > 254 || !password || password.length > 128) return json({ error: "이메일과 비밀번호를 확인해 주세요." }, 400);
    if (action === "signup") {
      const user = await signup(email, password);
      return json({ created: true, confirmed: Boolean(user.confirmedAt) });
    }
    const user = await login(email, password);
    return json({ member: user.confirmedAt ? user.id : null });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "요청을 확인해 주세요." }, 400);
    if (error.status === 403) return json({ error: "이 계정 요청을 처리할 수 없습니다." }, 403);
    if (error.status === 429) return json({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." }, 429);
    if (error.status >= 400 && error.status < 500) return json({ error: "이메일, 비밀번호 또는 이메일 확인 링크를 확인해 주세요." }, 400);
    return json({ error: "계정에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요." }, 503);
  }
}

export const config = { path: "/api/lipsync-character-session", method: ["GET", "POST"], rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] } };
