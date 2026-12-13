import { homeText } from "./homepage-copy.mjs";
import { copyCatalog } from "./site-language.mjs";

export const adminText = copyCatalog(`
관리자 - 가입한 사람|Admin · Registered users|管理者 · 登録ユーザー|管理员 · 已注册用户|Administration · Utilisateurs inscrits
관리자 로그인|Admin sign-in|管理者ログイン|管理员登录|Connexion administrateur
관리자 비밀번호를 입력해 주세요.|Enter the admin password.|管理者パスワードを入力してください。|请输入管理员密码。|Saisissez le mot de passe administrateur.
비밀번호를 입력해 주세요.|Enter the password.|パスワードを入力してください。|请输入密码。|Saisissez le mot de passe.
들어가기|Sign in|ログイン|登录|Se connecter
로그아웃|Log out|ログアウト|退出登录|Se déconnecter
관리자 비밀번호 해시가 설정되어 있지 않아요.|The admin password hash is not configured.|管理者パスワードのハッシュが設定されていません。|未配置管理员密码哈希。|Le hachage du mot de passe administrateur n’est pas configuré.
관리자 비밀번호 해시 형식이 올바르지 않아요.|The admin password hash has an invalid format.|管理者パスワードのハッシュ形式が正しくありません。|管理员密码哈希格式不正确。|Le format du hachage du mot de passe administrateur est incorrect.
가입한 사람 목록|Registered users|登録ユーザー一覧|已注册用户列表|Utilisateurs inscrits
불러오는 중...|Loading…|読み込み中…|正在加载……|Chargement…
새로고침|Refresh|再読み込み|刷新|Actualiser
사이트로 돌아가기|Back to the site|サイトに戻る|返回网站|Retour au site
서버에 연결이 안 돼요.|Couldn’t connect to the server.|サーバーに接続できません。|无法连接服务器。|Impossible de joindre le serveur.
서버 응답을 확인할 수 없어요.|Couldn’t verify the server response.|サーバーの応答を確認できません。|无法验证服务器响应。|Impossible de vérifier la réponse du serveur.
관리자 로그인이 필요해요.|An admin sign-in is required.|管理者ログインが必要です。|需要管理员登录。|Une connexion administrateur est nécessaire.
총 {count}명 가입했어요|Registered users: {count}|登録ユーザー：{count}人|已注册用户：{count} 人|Utilisateurs inscrits : {count}
가입: {date}|Registered: {date}|登録日：{date}|注册日期：{date}|Inscription : {date}
오늘 만든 횟수: {today}번 · 전체: {total}번|Generations today: {today} · All-time: {total}|本日の生成回数：{today}回 · 累計：{total}回|今日生成：{today} 次 · 累计：{total} 次|Générations aujourd’hui : {today} · Total : {total}
아직 가입한 사람이 없어요.|No registered users yet.|登録ユーザーはまだいません。|暂时没有已注册用户。|Aucun utilisateur inscrit pour le moment.
불러오기 실패. 다시 해주세요.|Couldn’t load the users. Try again.|ユーザーを読み込めませんでした。もう一度お試しください。|无法加载用户，请重试。|Impossible de charger les utilisateurs. Réessayez.
`, "ko", homeText);
