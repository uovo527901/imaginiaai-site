const RUNPOD_API_KEY = process.env.RUNPOD_API_KEY || "";
const RUNPOD_ENDPOINT_ID = process.env.RUNPOD_ENDPOINT_ID || "";

if (!global.__users) global.__users = [];

function json(statusCode, payload, headers = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      ...headers,
    },
    body: JSON.stringify(payload),
  };
}

function success(data) {
  return json(200, { ok: true, data: { ok: true, ...data } });
}

function failure(statusCode, error, cause) {
  console.log("[actions]", statusCode, error, ...(cause instanceof Error ? [cause.constructor.name] : []));
  return json(statusCode, { ok: false, error });
}

function adminCookie(event) {
  return event.headers?.cookie ?? event.headers?.Cookie ?? "";
}

async function handleAdminLogin(event, args, generationLogin) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return failure(503, "ADMIN_PASSWORD가 없어요.");
  if (args.password === password) {
    const { hasGenerationSession, startAdminSession } = await import("../lib/admin-session.mjs");
    const cookie = startAdminSession(password, generationLogin || hasGenerationSession(adminCookie(event)));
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

exports.handler = async (event) => {
  try {
    if (event.httpMethod === "OPTIONS") {
      return json(200, { ok: true }, { "Access-Control-Allow-Headers": "Content-Type" });
    }
    if (event.httpMethod !== "POST") return failure(405, "POST 요청만 사용할 수 있어요.");

    let body;
    try {
      body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body);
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

    if (action === "admin.login" || action === "admin.generation_login") {
      return await handleAdminLogin(event, args, action === "admin.generation_login");
    }
    if (action === "admin.set_password") {
      return failure(409, "관리자 비밀번호는 ADMIN_PASSWORD에서만 변경할 수 있어요.");
    }

    // 가입한 사람 목록
    if (action === "admin.list_users") {
      const { hasGenerationSession } = await import("../lib/admin-session.mjs");
      if (!hasGenerationSession(adminCookie(event))) return failure(401, "관리자 로그인이 필요해요.");
      const users = global.__users.map(u => ({
        email: u.email,
        createdAt: u.createdAt,
        todayCount: u.todayKey === todayKey() ? u.todayCount : 0,
        totalCount: u.totalCount || 0,
      }));
      return success({ users });
    }

    // 영상 만들기 - RunPod
    if (["admin.generation_access", "generate", "runpod.generate", "runpod.status"].includes(action)) {
      const { hasGenerationSession } = await import("../lib/admin-session.mjs");
      if (!hasGenerationSession(adminCookie(event))) {
        const { generationComingSoon } = await import("../../generation-availability.mjs");
        return json(401, { ok: false, error: generationComingSoon });
      }
      if (action === "admin.generation_access") return json(200, { ok: true });
    }
    if (action === "generate") {
      if (!RUNPOD_API_KEY || !RUNPOD_ENDPOINT_ID) return failure(200, "RunPod 키가 설정이 안 됐어요.");
      return success({ message: "RunPod 호출 준비됨" });
    }

    return failure(400, "지원하지 않는 요청이에요.");
  } catch (error) {
    return failure(500, "서버에서 요청을 처리하지 못했어요.", error);
  }
};
