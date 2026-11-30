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

function success(data) {
  return json(200, { ok: true, data: { ok: true, ...data } });
}

function failure(statusCode, error, cause) {
  console.log("[actions]", statusCode, error, ...(cause instanceof Error ? [cause.constructor.name] : []));
  return json(statusCode, { ok: false, error });
}

async function handleAdminLogin(args) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return failure(503, "ADMIN_PASSWORD가 없어요.");
  if (args.password === password) {
    const { startSession } = await import("./gallery.mjs");
    const cookie = startSession(password).headers.get("set-cookie");
    return json(200, { ok: true }, { "Set-Cookie": cookie });
  }
  return failure(401, "비밀번호가 틀렸어요.");
}

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

export default async function actions(request, context) {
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

    if (action === "admin.login") return await handleAdminLogin(args);
    if (action === "admin.set_password") {
      return failure(409, "관리자 비밀번호는 ADMIN_PASSWORD에서만 변경할 수 있어요.");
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

    if (["video.access", "video.generate", "video.tool.generate", "video.status"].includes(action)) {
      if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return failure(415, "올바른 JSON 요청을 보내 주세요.");
      }
      const origin = new URL(request.url).origin;
      if (request.headers.has("origin") && request.headers.get("origin") !== origin) {
        return json(403, { ok: false, code: "access" });
      }
      const { videoAction } = await import("../lib/video-generation.mjs");
      const { status, body } = await videoAction(action, args, request.headers.get("cookie"), undefined, origin, context?.ip);
      return json(status, body);
    }

    return failure(400, "지원하지 않는 요청이에요.");
  } catch (error) {
    return failure(500, "서버에서 요청을 처리하지 못했어요.", error);
  }
}
