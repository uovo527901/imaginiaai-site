import { characterAccept, characterByteLimit, characterExtension, characterLimit, characterNameLimit, characterPartBytes,
  characterPath, characterSessionPath, characterTypes } from "./lipsync-character-config.mjs";

export const characterAccountEvent = "lipsync-character-account";
const fallback = "요청을 완료하지 못했습니다. 다시 시도해 주세요.";
const isVideo = type => type?.startsWith("video/");

async function request(url, method = "GET", { data, bytes, signal } = {}) {
  const response = await fetch(url, { method, cache: "no-store", credentials: "same-origin",
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
    ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }
      : bytes ? { headers: { "Content-Type": "application/octet-stream" }, body: bytes } : {}),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw Object.assign(new Error(result?.error ?? fallback), { status: response.status });
  return result;
}

export async function fetchCharacterFile(card, signal) {
  const response = await fetch(card.url, { cache: "no-store", credentials: "same-origin", signal });
  if (!response.ok) throw new Error("캐릭터 파일을 불러오지 못했습니다. 다시 로그인하거나 파일을 확인해 주세요.");
  return new File([await response.blob()], `character.${characterExtension(card.type)}`, { type: card.type });
}

async function saveCard(card, name, file, signal) {
  const url = card ? `${characterPath}?${new URLSearchParams({ id: card.id })}` : characterPath;
  let upload;
  if (file) {
    ({ upload } = await request(url, "POST", { data: { action: "start", type: file.type, size: file.size }, signal }));
    for (let offset = 0; offset < file.size; offset += characterPartBytes) {
      await request(`${characterPath}?${new URLSearchParams({ upload, part: offset / characterPartBytes })}`, "PUT", {
        bytes: file.slice(offset, offset + characterPartBytes), signal,
      });
    }
  }
  return (await request(url, "POST", { data: { action: "save", name, upload }, signal })).card;
}

export function createLipsyncCharacters({ useEffect, useRef, useState }, jsx, jsxs, useFileUrl) {
  const button = (children, props = {}) => jsx("button", { type: "button", ...props, children });

  function Preview({ url, type, controls, name }) {
    const [failed, setFailed] = useState(false);
    if (!url || failed) return jsx("span", { className: "ls-character-placeholder", children: failed ? "이 브라우저에서 미리 볼 수 없는 파일입니다." : "사진 또는 동영상" });
    return isVideo(type) ? jsx("video", { src: `${url}#t=0.1`, muted: true, controls, playsInline: true,
      preload: "metadata", "aria-label": controls ? `${name || "캐릭터"} 미리보기` : undefined, onError: () => setFailed(true) })
      : jsx("img", { src: url, alt: "", loading: "lazy", onError: () => setFailed(true) });
  }

  function Editor({ card, selected, disabled, onSelect, onSave, onDelete, onCancel }) {
    const [name, setName] = useState(card?.name ?? "");
    const [file, setFile] = useState(null);
    const [working, setWorking] = useState("");
    const [error, setError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const input = useRef(null);
    const fileUrl = useFileUrl(file?.preview);
    const locked = disabled || Boolean(working);

    function choose(picked) {
      if (!picked) return;
      const extension = picked.name.split(".").at(-1)?.toLowerCase();
      const type = Object.hasOwn(characterTypes, extension) ? characterTypes[extension] : null;
      if (!type || picked.size < 12 || picked.size > characterByteLimit) {
        setError("JPG, PNG, WebP, MP4, MOV, WebM 파일을 16MB 이하로 올려 주세요.");
        return;
      }
      const media = picked.slice(0, picked.size, type);
      setFile({ media, type, preview: type === "video/quicktime" ? picked.slice(0, picked.size, "video/mp4") : media });
      setError("");
    }

    async function submit(event) {
      event.preventDefault();
      if (locked || !name.trim() || (!card && !file)) return;
      setWorking("저장 중…"); setError("");
      try {
        const updated = await onSave(card, name.trim(), file?.media);
        setName(updated.name); setFile(null);
      } catch (failure) { if (failure.name !== "AbortError") setError(failure.message || fallback); }
      finally { setWorking(""); }
    }

    async function remove() {
      setWorking("삭제 중…"); setError("");
      try { await onDelete(card); }
      catch (failure) { if (failure.name !== "AbortError") setError(failure.message || fallback); setWorking(""); }
    }

    const media = jsx(Preview, { url: file ? fileUrl : card?.url, type: file?.type ?? card?.type, name, controls: Boolean(file) }, file ? fileUrl ?? "pending" : card?.url ?? "blank");
    return jsxs("form", { className: "ls-character-card", "data-selected": selected || undefined, "aria-busy": Boolean(working), onSubmit: submit, children: [
      card && !file ? button(media, { className: "ls-character-media", "aria-label": `${card.name}: 1번 입력으로 선택`, "aria-pressed": selected,
        disabled: locked, onClick: () => onSelect(card) }) : jsx("div", { className: "ls-character-media", children: media }),
      jsxs("label", { className: "ls-character-label", children: ["캐릭터 이름", jsx("input", { autoFocus: !card, value: name,
        maxLength: characterNameLimit, required: true, disabled: locked, placeholder: "이름 입력", onChange: event => setName(event.currentTarget.value) })] }),
      jsx("input", { ref: input, type: "file", accept: characterAccept, hidden: true, disabled: locked, onChange: event => {
        choose(event.currentTarget.files[0]); event.currentTarget.value = "";
      } }),
      jsxs("div", { className: "ls-character-actions", children: [
        button(card ? "Replace / Upload" : "Upload", { disabled: locked, onClick: () => input.current?.click() }),
        jsx("button", { type: "submit", className: "ls-character-save", disabled: locked || !name.trim() || (card ? !file && name.trim() === card.name : !file), children: "Save" }),
        card ? button("Delete", { disabled: locked, className: "ls-character-delete", onClick: () => setConfirmDelete(true) }) : button("취소", { disabled: locked, onClick: onCancel }),
      ] }),
      confirmDelete && jsxs("div", { className: "ls-character-confirm", children: [jsx("p", { children: "이 캐릭터를 삭제할까요?" }),
        jsxs("div", { className: "ls-character-actions", children: [button("삭제 확인", { className: "ls-character-delete", disabled: locked, onClick: remove }),
          button("취소", { disabled: locked, onClick: () => setConfirmDelete(false) })] })] }),
      working && jsx("p", { className: "ls-character-status", role: "status", children: working }),
      error && jsx("p", { className: "ls-error", role: "alert", children: error }),
    ] });
  }

  function AccountDialog({ onAction, onClose, initialMessage }) {
    const dialog = useRef(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [pending, setPending] = useState(false);
    const [signup, setSignup] = useState(false);
    const [message, setMessage] = useState(initialMessage);
    const [failed, setFailed] = useState(false);
    useEffect(() => { dialog.current?.showModal(); }, []);

    async function submit(event) {
      event.preventDefault();
      if (pending) return;
      setPending(true); setMessage(""); setFailed(false);
      try {
        const result = await onAction({ action: signup ? "signup" : "login", email: email.trim(), password });
        if (result.created) {
          setMessage(result.confirmed ? "가입됐습니다. 로그인해 주세요." : "가입 확인 이메일을 보냈습니다. 링크를 연 뒤 로그인해 주세요.");
          setSignup(false); setPassword("");
        } else if (!result.member) setMessage("이메일 주소를 확인한 후 로그인해 주세요.");
      } catch (error) { setMessage(error.message || fallback); setFailed(true); }
      finally { setPending(false); }
    }

    return jsx("dialog", { ref: dialog, className: "ls-character-dialog", "aria-labelledby": "ls-character-login-title",
      onCancel: event => { event.preventDefault(); if (!pending) onClose(); }, children: jsxs("form", { className: "ls-character-login", onSubmit: submit, children: [
        jsx("h3", { id: "ls-character-login-title", children: signup ? "캐릭터 계정 만들기" : "로그인해 주세요" }),
        jsx("p", { children: "로그인하면 내 캐릭터를 저장하고 다른 기기에서도 쓸 수 있어요." }),
        jsxs("label", { className: "ls-character-label", children: ["이메일", jsx("input", { type: "email", autoComplete: "email", autoFocus: true,
          required: true, maxLength: 254, disabled: pending, value: email, onChange: event => setEmail(event.currentTarget.value) })] }),
        jsxs("label", { className: "ls-character-label", children: ["비밀번호", jsx("input", { type: "password", autoComplete: signup ? "new-password" : "current-password",
          required: true, minLength: signup ? 8 : undefined, maxLength: 128, disabled: pending, value: password, onChange: event => setPassword(event.currentTarget.value) })] }),
        message && jsx("p", { className: failed ? "ls-error" : "ls-character-status", role: failed ? "alert" : "status", children: message }),
        jsxs("div", { className: "ls-character-actions", children: [
          jsx("button", { type: "submit", className: "ls-character-save", disabled: pending, children: pending ? "처리 중…" : signup ? "가입하기" : "로그인" }),
          button(signup ? "로그인 화면" : "회원가입", { disabled: pending, onClick: () => { setSignup(!signup); setMessage(""); setFailed(false); } }),
          button("닫기", { disabled: pending, onClick: onClose }),
        ] }),
      ] }) });
  }

  return function Characters({ selected, disabled, onSelect, onChange, onMemberChange }) {
    const [state, setState] = useState({ member: null, cards: null });
    const [draft, setDraft] = useState(false);
    const [dialog, setDialog] = useState(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const member = useRef(null);
    const loaded = useRef(false);
    const session = useRef(new AbortController());
    const loadRequest = useRef(null);
    const signingOut = useRef(false);
    const channel = useRef(null);

    function clear(next = null) {
      session.current.abort(); session.current = new AbortController();
      member.current = next;
      loaded.current = false;
      setState({ member: next, cards: next ? null : [] }); setDraft(false);
      onChange(null, null); onMemberChange(Boolean(next));
    }

    async function load({ force = false } = {}) {
      if (signingOut.current) return;
      loadRequest.current?.abort();
      const controller = new AbortController(); loadRequest.current = controller;
      const { signal } = controller;
      if (force) setLoading(true);
      try {
        let account = await request(characterSessionPath, "GET", { signal });
        if (account.refreshed) account = await request(characterSessionPath, "GET", { signal });
        signal.throwIfAborted();
        const next = account.member ?? null;
        const changed = next !== member.current;
        if (changed || !next) clear(next);
        if (next && (!loaded.current || force)) {
          setLoading(true);
          const result = await request(characterPath, "GET", { signal });
          signal.throwIfAborted();
          if (result.member !== next) { clear(); return; }
          loaded.current = true;
          setState({ member: next, cards: result.cards }); setNotice("");
        } else if (!next) setNotice("");
      } catch (error) {
        if (!signal.aborted) { clear(); setNotice(error.message || fallback); }
      } finally { if (!signal.aborted) setLoading(false); }
    }

    async function signout() {
      if (signingOut.current) return;
      signingOut.current = true; loadRequest.current?.abort(); clear(); setDialog(null); setLoading(true);
      try {
        await request(characterSessionPath, "POST", { data: { action: "logout" } });
        channel.current?.postMessage("session"); setNotice("");
      } catch (error) { setNotice(error.message || fallback); }
      finally { signingOut.current = false; setLoading(false); }
    }

    async function authenticate(data) {
      const result = await request(characterSessionPath, "POST", { data });
      if (result.member) {
        setDialog(null); channel.current?.postMessage("session"); await load({ force: true });
      }
      return result;
    }

    useEffect(() => {
      channel.current = typeof BroadcastChannel === "function" ? new BroadcastChannel("lipsync-character-session") : null;
      if (channel.current) channel.current.onmessage = () => { clear(); void load({ force: true }); };
      const visibility = () => { if (!document.hidden) void load(); };
      const refresh = window.setInterval(() => { if (member.current) visibility(); }, 240_000);
      const accountButton = () => { if (member.current) void signout(); else if (!signingOut.current) setDialog({}); };
      const leave = () => { loadRequest.current?.abort(); clear(); };
      const restore = event => { if (event.persisted) void load({ force: true }); };
      document.addEventListener("visibilitychange", visibility);
      window.addEventListener(characterAccountEvent, accountButton);
      window.addEventListener("pagehide", leave);
      window.addEventListener("pageshow", restore);
      const token = new URLSearchParams(location.hash.slice(1)).get("confirmation_token");
      if (token) {
        history.replaceState(history.state, "", `${location.pathname}${location.search}`);
        void request(characterSessionPath, "POST", { data: { action: "confirm", token } })
          .then(() => setDialog({ message: "이메일이 확인됐습니다. 로그인해 주세요." }))
          .catch(error => setDialog({ message: error.message || fallback }));
      }
      void load({ force: true });
      return () => {
        document.removeEventListener("visibilitychange", visibility);
        window.removeEventListener(characterAccountEvent, accountButton);
        window.removeEventListener("pagehide", leave);
        window.removeEventListener("pageshow", restore);
        window.clearInterval(refresh);
        channel.current?.close(); loadRequest.current?.abort(); session.current.abort();
      };
    }, []);

    async function mutate(operation, update) {
      const { signal } = session.current;
      try {
        const result = await operation(signal);
        signal.throwIfAborted();
        update(result);
        return result;
      } catch (error) {
        if (!signal.aborted && error.status === 401) { clear(); setDialog({ message: "로그인이 만료됐습니다. 다시 로그인해 주세요." }); }
        throw error;
      }
    }

    function save(card, name, file) {
      return mutate(signal => saveCard(card, name, file, signal), saved => {
        setState(current => ({ ...current, cards: card ? current.cards.map(item => item.id === card.id ? saved : item) : [...current.cards, saved] }));
        if (card) onChange(card.id, saved); else setDraft(false);
      });
    }

    function remove(card) {
      return mutate(signal => request(`${characterPath}?${new URLSearchParams({ id: card.id })}`, "DELETE", { signal }), () => {
        setState(current => ({ ...current, cards: current.cards.filter(item => item.id !== card.id) })); onChange(card.id, null);
      });
    }

    const cards = state.member ? state.cards ?? [] : [];
    const full = cards.length >= characterLimit;
    return jsxs("section", { className: "ls-characters", "aria-labelledby": "ls-character-title", "aria-busy": loading, children: [
      jsxs("div", { className: "ls-character-heading", children: [jsx("h3", { id: "ls-character-title", children: "내 캐릭터" }),
        state.member && state.cards && jsx("span", { children: `${cards.length} / ${characterLimit}` })] }),
      jsx("p", { className: "ls-character-caption", children: "내 계정에만 보이는 캐릭터를 저장하고, 카드를 눌러 1번 입력에 사용하세요." }),
      loading && !state.cards && jsx("p", { className: "ls-character-status", role: "status", children: "캐릭터 확인 중…" }),
      notice && jsxs("div", { className: "ls-character-notice", children: [jsx("p", { className: "ls-error", role: "alert", children: notice }),
        button("다시 시도", { onClick: () => load({ force: true }) })] }),
      jsxs("div", { className: "ls-character-grid", children: [
        ...cards.map(card => jsx(Editor, { card, selected: selected === card.id, disabled, onSelect, onSave: save, onDelete: remove }, card.id)),
        draft && !full && state.member && jsx(Editor, { disabled, onSave: save, onCancel: () => setDraft(false) }, "new"),
        !draft && !full && button([jsx("span", { "aria-hidden": true, children: "+" }, "plus"), jsx("strong", { children: "캐릭터 추가" }, "label")], {
          className: "ls-character-add", "aria-label": "+ 캐릭터 추가", disabled: disabled || loading, onClick: () => {
            if (!state.member) setDialog({}); else if (state.cards) setDraft(true); else void load({ force: true });
          },
        }),
      ] }),
      full && jsx("p", { className: "ls-character-status", children: "20명까지 저장할 수 있어요. 새 캐릭터를 추가하려면 기존 카드를 삭제해 주세요." }),
      dialog && jsx(AccountDialog, { initialMessage: dialog.message, onAction: authenticate, onClose: () => setDialog(null) }),
    ] });
  };
}
