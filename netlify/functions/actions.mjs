// deploy check 2026-12-18
if (!global.__users) global.__users = [];

function json(statusCode, payload, headers = {}) {
  return Response.json(payload, {
    status: statusCode,
    headers: {
      "Cache-Control": "no-store",
      Vary: "Cookie",
      "Access-Control-Allow-Origin": "*",
      ...headers,
    },
  });
}

function success(data, headers) {
  return json(200, { ok: true, data: { ok: true, ...data } }, headers);
}

function failure(statusCode, error, cause) {
  console.log("[actions]", statusCode, error, ...(cause instanceof Error ? [cause.constructor.name] : []));
  return json(statusCode, { ok: false, error });
}

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

export default async function actions(request) {
  try {
    if (request.method === "OPTIONS") {
      return json(200, { ok: true }, { "Access-Control-Allow-Headers": "Content-Type" });
    }
    if (request.method !== "POST") return failure(405, "POST 요청만 사용할 수 있어요.");
    const maxBodyBytes = 4 * 1024 * 1024;
    if (Number(request.headers.get("content-length")) > maxBodyBytes) return failure(413, "요청이 너무 커요.");
    const raw = await request.text();
    if (Buffer.byteLength(raw) > maxBodyBytes) return failure(413, "요청이 너무 커요.");

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return failure(400, "올바른 JSON 요청을 보내 주세요.");
    }
    const { action, args = {} } = body ?? {};
    if (typeof action !== "string" || !args || typeof args !== "object" || Array.isArray(args)) {
      return failure(400, "요청 형식을 확인해 주세요.");
    }

    if (["generation.access", "tts.generate", "lipsync.generate", "lipsync.status", "video.generate", "video.tool.generate", "video.status"].includes(action)) {
      const { hasAdminSession, renewAdminSession } = await import("./gallery.mjs");
      const cookie = request.headers.get("cookie");
      if (!hasAdminSession(cookie)) {
        return json(401, { ok: false, code: "admin", error: "관리자만 생성할 수 있습니다. 관리자 계정으로 로그인해 주세요." });
      }
      if (action === "generation.access") {
        const sameOrigin = request.headers.get("origin") === new URL(request.url).origin;
        return success({ admin: true }, sameOrigin ? renewAdminSession(cookie) : undefined);
      }
    }

    // 회원가입
    if (action === "auth.signup") {
      const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";
      const password = args.password || "";
      if (!email || !password) return failure(400, "이메일과 비밀번호를 입력해 주세요.");
      const exists = global.__users.find(u => u.email === email);
      if (exists) return failure(200, "이미 있는 이메일이에요.");
      const user = { email, password, createdAt: new Date().toISOString(), totalCount: 0, todayKey: todayKey(), todayCount: 0 };
      global.__users.push(user);
      return success({ token: "token-" + email });
    }

    // 로그인
    if (action === "auth.login") {
      const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";
      const password = args.password || "";
      const user = global.__users.find(u => u.email === email);
      if (!user) return failure(200, "없는 이메일이에요.");
      if (user.password !== password) return failure(200, "비밀번호가 틀렸어요.");
      return success({ token: "token-" + email });
    }

    if (action === "admin.login" || action === "admin.logout") {
      if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return failure(415, "올바른 JSON 요청을 보내 주세요.");
      }
      if (request.headers.has("origin") && request.headers.get("origin") !== new URL(request.url).origin) {
        return failure(403, "관리자 로그인이 필요해요.");
      }
      const { loginAdmin, logoutAdmin } = await import("./gallery.mjs");
      return action === "admin.login" ? await loginAdmin(args.password) : logoutAdmin(request.headers.get("cookie"));
    }

    // 가입한 사람 목록
    if (action === "admin.list_users") {
      const { hasAdminSession } = await import("./gallery.mjs");
      if (!hasAdminSession(request.headers.get("cookie"))) return failure(401, "관리자 로그인이 필요해요.");
      const users = global.__users.map(u => ({
        email: u.email,
        createdAt: u.createdAt,
        todayCount: u.todayKey === todayKey() ? u.todayCount : 0,
        totalCount: u.totalCount || 0,
      }));
      return success({ users });
    }

    if (action === "tts.voices" || action === "tts.generate") {
      if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return json(415, { ok: false, error: "올바른 JSON 요청을 보내 주세요." });
      }
      if (request.headers.has("origin") && request.headers.get("origin") !== new URL(request.url).origin) {
        return json(403, { ok: false, error: "같은 사이트에서 다시 요청해 주세요." });
      }
      const { typecastSpeech } = await import("../lib/typecast-speech.mjs");
      return await typecastSpeech(action, args);
    }

    if (action === "lipsync.generate" || action === "lipsync.status") {
      if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return failure(415, "올바른 JSON 요청을 보내 주세요.");
      }
      if (request.headers.has("origin") && request.headers.get("origin") !== new URL(request.url).origin) {
        return failure(403, "같은 사이트에서 다시 요청해 주세요.");
      }
      const { lipsyncAction } = await import("../lib/lipsync-generation.mjs");
      const { status, body } = await lipsyncAction(action, args, new URL(request.url).origin);
      return json(status, body);
    }

    if (["video.access", "video.generate", "video.tool.generate", "video.status"].includes(action)) {
      if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return failure(415, "올바른 JSON 요청을 보내 주세요.");
      }
      const origin = new URL(request.url).origin;
      if (request.headers.has("origin") && request.headers.get("origin") !== origin) {
        return json(403, { ok: false, code: "access" });
      }
      const { videoAction } = await import("../lib/video-generation.mjs");
      const { status, body } = await videoAction(action, args, request.headers.get("cookie"), undefined, origin);
      return json(status, body);
    }

    return failure(400, "지원하지 않는 요청이에요.");
  } catch (error) {
    return failure(500, "서버에서 요청을 처리하지 못했어요.", error);
  }
}
