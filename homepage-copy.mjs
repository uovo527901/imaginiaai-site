const columns = { en: 0, ja: 1, zh: 2, fr: 3 };

const heroTaglineSource = "고마워, 토스트! 나를 깨워 줘서.";
const heroTaglines = {
  en: "Thanks, toast! For waking me up.",
  ja: "ありがとう、toast！起こしてくれて。",
  zh: "谢谢你，toast！谢谢你叫醒我。",
  fr: "Merci, toast ! De m’avoir réveillé.",
  ar: "شكرًا يا toast! لأنك أيقظتني.",
  bg: "Благодаря ти, toast! Че ме събуди.",
  cs: "Díky, toast! Že jsi mě probudil.",
  da: "Tak, toast! Fordi du vækkede mig.",
  de: "Danke, toast! Dass du mich geweckt hast.",
  el: "Ευχαριστώ, toast! Που με ξύπνησες.",
  es: "¡Gracias, toast! Por despertarme.",
  et: "Aitäh, toast! Et mu üles äratasid.",
  fi: "Kiitos, toast! Kun herätit minut.",
  hu: "Köszi, toast! Hogy felébresztettél.",
  id: "Terima kasih, toast! Sudah membangunkanku.",
  it: "Grazie, toast! Per avermi svegliato.",
  lt: "Ačiū, toast! Kad mane pažadinai.",
  lv: "Paldies, toast! Ka pamodināji mani.",
  nb: "Takk, toast! For at du vekket meg.",
  nl: "Bedankt, toast! Dat je me wakker hebt gemaakt.",
  pl: "Dzięki, toast! Za to, że mnie obudziłeś.",
  pt: "Valeu, toast! Por me acordar.",
  ro: "Mulțumesc, toast! Că m-ai trezit.",
  ru: "Спасибо, toast! За то, что разбудил меня.",
  sk: "Vďaka, toast! Že si ma zobudil.",
  sl: "Hvala, toast! Da si me zbudil.",
  sv: "Tack, toast! För att du väckte mig.",
  tr: "Teşekkürler, toast! Beni uyandırdığın için.",
  uk: "Дякую, toast! За те, що розбудив мене.",
  vi: "Cảm ơn, toast! Vì đã đánh thức mình.",
};

const phrases = new Map(`
NEW · 무료|NEW · FREE|NEW · 無料|NEW · 免费|NOUVEAU · GRATUIT
일반 영상만으로 모션 따오기|Capture motion from ordinary video|普通の動画から動きをキャプチャ|从普通视频捕捉动作|Capturez des mouvements à partir d’une vidéo ordinaire
모션캡쳐복 없이, 휴대폰 영상이나 웹캠 영상만으로 사람 움직임을 3D 모션으로 바꿔줘.|Turn phone or webcam footage into 3D motion without a motion capture suit.|モーションキャプチャスーツなしで、スマートフォンやウェブカメラの映像を3Dモーションに変換します。|无需动作捕捉服，只用手机或摄像头视频即可生成3D动作。|Transformez une vidéo de téléphone ou de webcam en mouvement 3D, sans combinaison de capture.
열기 →|Open →|開く →|打开 →|Ouvrir →
영상만 올리면 마네킹에 움직임을 입혀줘.|Upload a video to animate a mannequin.|動画をアップロードしてマネキンを動かします。|上传视频，让模型动起来。|Importez une vidéo pour animer un mannequin.
웹캠으로 찍기|Record with webcam|ウェブカメラで撮影|用摄像头录制|Filmer avec la webcam
휴대폰 영상 올리기|Upload a phone video|スマートフォンの動画をアップロード|上传手机视频|Importer une vidéo du téléphone
계속 → 분석하기|Continue → Analyze|続ける → 分析する|继续 → 分析|Continuer → Analyser
3D Previs에 적용하기|Apply to 3D Previs|3D Previsに適用|应用到3D Previs|Appliquer dans 3D Previs
분석할 영상을 선택해 주세요. (최대 10초)|Choose a video to analyze (up to 10 seconds).|分析する動画を選択してください（最大10秒）。|请选择要分析的视频（最长10秒）。|Choisissez une vidéo à analyser (10 secondes maximum).
스켈레톤 미리보기 영상|Skeleton preview video|スケルトンのプレビュー動画|骨架预览视频|Aperçu vidéo du squelette
영상 분석을 다시 시작할 수 있습니다.|You can restart video analysis.|動画の分析をやり直せます。|可以重新开始视频分析。|Vous pouvez relancer l’analyse de la vidéo.
{filename} · ‘계속 → 분석하기’를 눌러 주세요.|{filename} · Select “Continue → Analyze”.|{filename} · 「続ける → 分析する」を選択してください。|{filename} · 点击“继续 → 分析”。|{filename} · Sélectionnez « Continuer → Analyser ».
영상 정보를 읽는 중…|Reading video details…|動画情報を読み込んでいます…|正在读取视频信息…|Lecture des informations vidéo…
영상 분석 중… {percent}%|Analyzing video… {percent}%|動画を分析中… {percent}%|正在分析视频… {percent}%|Analyse de la vidéo… {percent} %
분석 완료. 영상을 재생하면 스켈레톤을 확인할 수 있습니다.|Analysis complete. Play the video to see the skeleton.|分析が完了しました。動画を再生してスケルトンを確認できます。|分析完成。播放视频即可查看骨架。|Analyse terminée. Lancez la vidéo pour voir le squelette.
영상 분석기를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.|Could not load the video analyzer. Check your connection and try again.|動画分析器を読み込めませんでした。接続を確認して再試行してください。|无法加载视频分析器。请检查连接后重试。|Impossible de charger l’analyseur vidéo. Vérifiez votre connexion et réessayez.
영상을 분석하지 못했습니다. 다시 시도해 주세요.|Could not analyze the video. Try again.|動画を分析できませんでした。もう一度お試しください。|无法分析视频。请重试。|Impossible d’analyser la vidéo. Réessayez.
영상 프레임을 읽는 데 시간이 너무 오래 걸립니다.|Reading the video frames took too long.|動画フレームの読み込みに時間がかかりすぎています。|读取视频帧超时。|La lecture des images de la vidéo a pris trop de temps.
영상 정보를 읽는 데 시간이 너무 오래 걸립니다.|Reading the video details took too long.|動画情報の読み込みに時間がかかりすぎています。|读取视频信息超时。|La lecture des informations vidéo a pris trop de temps.
이 영상 형식을 브라우저에서 재생할 수 없습니다.|This browser cannot play this video format.|このブラウザではこの動画形式を再生できません。|此浏览器无法播放这种视频格式。|Ce navigateur ne peut pas lire ce format vidéo.
영상 길이나 화면 크기를 확인할 수 없습니다. 다른 영상 파일을 선택해 주세요.|Could not read the video duration or dimensions. Choose another video file.|動画の長さまたはサイズを確認できません。別の動画ファイルを選択してください。|无法读取视频时长或尺寸。请选择其他视频文件。|Impossible de lire la durée ou les dimensions de la vidéo. Choisissez un autre fichier vidéo.
10초 이하의 영상을 선택해 주세요.|Choose a video that is 10 seconds or shorter.|10秒以下の動画を選択してください。|请选择不超过10秒的视频。|Choisissez une vidéo de 10 secondes maximum.
10초 이하로 줄여주세요|Trim the video to 10 seconds or less.|動画を10秒以下に短くしてください。|请将视频缩短至 10 秒以内。|Raccourcissez la vidéo à 10 secondes maximum.
자세 추적 모델을 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.|Could not load the pose tracking model. Check your connection and try again.|姿勢追跡モデルを読み込めませんでした。接続を確認して再試行してください。|无法加载姿态跟踪模型。请检查连接后重试。|Impossible de charger le modèle de suivi de posture. Vérifiez votre connexion et réessayez.
자세 추적 준비 시간이 너무 오래 걸립니다. 연결을 확인하고 다시 시도해 주세요.|Pose tracking took too long to start. Check your connection and try again.|姿勢追跡の準備に時間がかかりすぎています。接続を確認して再試行してください。|姿态跟踪启动超时。请检查连接后重试。|Le suivi de posture a mis trop de temps à démarrer. Vérifiez votre connexion et réessayez.
이 브라우저에서 MediaPipe에 필요한 그래픽 기능(WebGL)을 사용할 수 없습니다.|This browser cannot use the WebGL graphics features required by MediaPipe.|このブラウザではMediaPipeに必要なグラフィックス機能（WebGL）を利用できません。|此浏览器无法使用 MediaPipe 所需的 WebGL 图形功能。|Ce navigateur ne peut pas utiliser WebGL, requis par MediaPipe.
MediaPipe가 영상 프레임을 분석하지 못했습니다. 다른 영상이나 브라우저에서 다시 시도해 주세요.|MediaPipe could not analyze the video frames. Try another video or browser.|MediaPipeで動画フレームを分析できませんでした。別の動画やブラウザで再試行してください。|MediaPipe 无法分析视频帧。请尝试其他视频或浏览器。|MediaPipe n’a pas pu analyser les images de la vidéo. Essayez une autre vidéo ou un autre navigateur.
사람의 움직임을 찾지 못했습니다. 전신이 잘 보이는 영상을 선택해 주세요.|No human motion detected. Choose a video that shows the whole body clearly.|人物の動きを検出できませんでした。全身がよく見える動画を選んでください。|未检测到人体动作。请选择能清楚看到全身的视频。|Aucun mouvement humain détecté. Choisissez une vidéo où le corps entier est bien visible.
3D Previs에 움직임을 전달하는 중…|Sending motion to 3D Previs…|3D Previsに動きを送信中…|正在将动作发送到3D Previs…|Envoi du mouvement vers 3D Previs…
3D Previs를 여는 중…|Opening 3D Previs…|3D Previsを開いています…|正在打开3D Previs…|Ouverture de 3D Previs…
열려 있는 3D Previs 탭에서 움직일 마네킹을 선택해 주세요.|In the open 3D Previs tab, select the mannequin to animate.|開いている3D Previsタブで動かすマネキンを選んでください。|在已打开的3D Previs标签页中选择要添加动作的模型。|Dans l’onglet 3D Previs ouvert, sélectionnez le mannequin à animer.
선택된 마네킹에 적용했습니다. 열려 있는 3D Previs 탭에서 확인해 주세요.|Motion applied. Check the selected mannequin in the open 3D Previs tab.|動きを適用しました。開いている3D Previsタブで選択したマネキンを確認してください。|动作已应用。请在已打开的3D Previs标签页中查看选中的模型。|Mouvement appliqué. Vérifiez le mannequin sélectionné dans l’onglet 3D Previs ouvert.
3D Previs에 적용하지 못했습니다. 다시 시도해 주세요.|Could not apply motion in 3D Previs. Try again.|3D Previsで動きを適用できませんでした。もう一度お試しください。|无法在3D Previs中应用动作。请重试。|Impossible d’appliquer le mouvement dans 3D Previs. Réessayez.
3D Previs 탭이 여러 개 열려 있습니다. 적용할 탭만 남기고 다시 눌러 주세요.|Several 3D Previs tabs are open. Close the other tabs and try again.|3D Previsのタブが複数開いています。適用するタブだけを残して再試行してください。|打开了多个3D Previs标签页。请关闭其他标签页后重试。|Plusieurs onglets 3D Previs sont ouverts. Fermez les autres onglets et réessayez.
3D Previs의 선택 또는 작업 상태가 바뀌었습니다. 확인 후 다시 눌러 주세요.|The selection or task in 3D Previs changed. Check it and try again.|3D Previsの選択または作業状態が変わりました。確認してから再試行してください。|3D Previs的选择或任务状态已更改。请确认后重试。|La sélection ou la tâche dans 3D Previs a changé. Vérifiez-la et réessayez.
탭 간에 모션을 전달할 수 없습니다. 브라우저에서 사이트 저장소를 허용한 뒤 다시 시도해 주세요.|Could not transfer motion between tabs. Allow site storage in your browser and try again.|タブ間で動きを転送できませんでした。ブラウザでサイトデータの保存を許可して再試行してください。|无法在标签页之间传输动作。请允许浏览器存储网站数据后重试。|Impossible de transférer le mouvement entre les onglets. Autorisez le stockage du site dans votre navigateur et réessayez.
toastai 체험하기|Try toastai|toastaiを試す|体验 toastai|Essayer toastai
스튜디오로 이동했어요 — 아래에서 내 이미지를 업로드하세요.|You’re in the studio. Upload your image below.|スタジオに移動しました。下から画像をアップロードしてください。|已进入工作室，请在下方上传图片。|Vous êtes dans le studio. Importez votre image ci-dessous.
AI Video Generator · 다크 테마 #060B12|AI Video Generator · Dark theme #060B12|AIビデオジェネレーター · ダークテーマ #060B12|AI 视频生成器 · 深色主题 #060B12|Générateur vidéo IA · Thème sombre #060B12
맨 위로|Back to top|ページ上部へ|返回顶部|Haut de page
스튜디오|Studio|スタジオ|工作室|Studio
스튜디오로 이동|Go to the studio|スタジオへ移動|前往工作室|Aller au studio
모드|Modes|モード|模式|Modes
Modes|Modes|モード|模式|Modes
요금제|Pricing|料金プラン|价格方案|Tarifs
사용법|How it works|使い方|使用方法|Mode d’emploi
로그인됨|Signed in|ログイン済み|已登录|Connecté
오늘 {count}번 남음|{count} left today|本日の残り回数：{count}回|今天还剩 {count} 次|{count} utilisations restantes aujourd’hui
Gallery|Gallery|ギャラリー|画廊|Galerie
Gallery / 전시장|Gallery|ギャラリー|画廊|Galerie
Featured 전시장|Featured works|注目の作品|精选作品|Œuvres à la une
전시장에서 가장 화려한 작품을 크게 전시합니다.|A spotlight on the gallery’s most striking works.|ギャラリーでひときわ目を引く作品を大きく展示します。|重点展示画廊中最亮眼的作品。|Les œuvres les plus marquantes de la galerie sont mises en avant.
다른 사람들이 만든 작품을 구경하고, 내 작품도 전시해보세요|Explore what others have made and exhibit your own work.|ほかの人の作品を見て、自分の作品も展示しましょう。|欣赏他人的作品，也来展示自己的作品吧。|Découvrez les créations des autres et exposez les vôtres.
내 작품 전시하기|Exhibit my work|自分の作品を展示する|展示我的作品|Exposer mon œuvre
내 작품을 갤러리에 전시하세요. 제목·장르·스타일·설명·이미지를 정하면 저장되어 새로고침해도 남아요.|Exhibit your work in the gallery. Your title, genre, style, description, and image selection are saved.|作品をギャラリーに展示しましょう。タイトル、ジャンル、スタイル、説明、画像を設定すると保存され、再読み込み後も残ります。|将作品展示在画廊中。标题、类型、风格、描述和所选图片在刷新后仍会保留。|Exposez votre œuvre dans la galerie. Le titre, le genre, le style, la description et l’image choisie restent enregistrés après actualisation.
이미지나 비디오를 올리고 제목·장르·스타일을 입력하세요. 갤러리 맨 앞에 내 작품으로 추가됩니다.|Upload an image or video and enter a title, genre, and style. Your work will appear first in the gallery.|画像か動画をアップロードし、タイトル、ジャンル、スタイルを入力してください。作品がギャラリーの先頭に追加されます。|上传图片或视频，并填写标题、类型和风格。作品将显示在画廊最前面。|Importez une image ou une vidéo, puis indiquez son titre, son genre et son style. Votre œuvre apparaîtra en tête de la galerie.
업로드 / 내 작품 전시하기|Upload and exhibit my work|アップロードして作品を展示する|上传并展示我的作品|Importer et exposer mon œuvre
MY EXHIBITION · 내 전시|MY EXHIBITION|マイ展示|我的展览|MON EXPOSITION
제목|Title|タイトル|标题|Titre
장르|Genre|ジャンル|类型|Genre
스타일|Style|スタイル|风格|Style
Style|Style|スタイル|风格|Style
설명|Description|説明|描述|Description
작품 설명|About this work|作品の説明|作品描述|À propos de l’œuvre
이미지|Image|画像|图片|Image
preview|Preview|プレビュー|预览|Aperçu
수정|Edit|編集|编辑|Modifier
내리기|Unlist|展示を取り下げる|撤下|Retirer
다시 올리기|Relist|再展示する|重新展示|Réexposer
이 작품을 갤러리에서 내릴까요?|Remove this work from the gallery?|この作品をギャラリーから取り下げますか？|要从画廊撤下这件作品吗？|Retirer cette œuvre de la galerie ?
내린 작품으로 이동해요. 언제든 다시 올릴 수 있어요.|It will be archived. You can relist it at any time.|取り下げた作品に移動します。いつでも再展示できます。|它会移至已撤下作品，随时可以重新展示。|Elle sera archivée et pourra être réexposée à tout moment.
네, 내릴게요|Yes, unlist|はい、取り下げます|是，撤下|Oui, retirer
그대로 둘게요|Keep it listed|そのまま展示する|继续展示|Laisser exposée
내린 작품|Unlisted works|取り下げた作品|已撤下的作品|Œuvres retirées
갤러리에서 내린 작품들이에요. 다시 올리기를 누르면 갤러리에 다시 나타나요.|These works are hidden from the gallery. Relist them to show them again.|ギャラリーから取り下げた作品です。「再展示する」を押すと再び表示されます。|这些作品已从画廊撤下。选择重新展示后即可再次显示。|Ces œuvres sont masquées dans la galerie. Réexposez-les pour les rendre visibles à nouveau.
내린 작품이 아직 없어요.|No unlisted works yet.|取り下げた作品はまだありません。|暂无已撤下的作品。|Aucune œuvre retirée pour l’instant.
저장|Save|保存|保存|Enregistrer
저장 중…|Saving…|保存中…|正在保存…|Enregistrement…
제목을 입력해 주세요.|Enter a title.|タイトルを入力してください。|请输入标题。|Saisissez un titre.
저장됐어요! 갤러리가 업데이트됐고 새로고침해도 그대로 남아요.|Saved. Your gallery changes will still be there after a refresh.|保存しました。ギャラリーの変更は再読み込みしても残ります。|已保存。刷新后，画廊中的更改仍会保留。|Enregistré. Les modifications de la galerie restent après actualisation.
저장하지 못했어요:|Couldn’t save:|保存できませんでした：|保存失败：|Impossible d’enregistrer :
사진 업로드는 아직 지원하지 않아요. 아래 갤러리 이미지 중 하나를 고르면 선택이 저장돼요.|Photo uploads aren’t supported here yet. Choose a gallery image below to save your selection.|写真のアップロードにはまだ対応していません。下のギャラリー画像から選ぶと保存されます。|此处暂不支持上传照片。请从下方选择一张画廊图片，所选图片会保存。|L’importation de photos n’est pas encore disponible ici. Choisissez une image de la galerie ci-dessous pour enregistrer votre sélection.
보낼 곳 / 전시 위치|Exhibition location|展示場所|展示位置|Lieu d’exposition
갤러리 메인|Main gallery|ギャラリーメイン|画廊主页|Galerie principale
Featured 전시 (메인 전시)|Featured exhibition|注目の展示（メイン展示）|精选展览（主展览）|Exposition à la une
장르별 전시 (선택한 장르)|Exhibition by genre (selected genre)|ジャンル別展示（選択したジャンル）|按类型展示（所选类型）|Exposition par genre (genre sélectionné)
보내기 / 전시하기|Publish to gallery|ギャラリーに展示する|发布到画廊|Publier dans la galerie
어디에 전시되는지 확인하세요|Review where your work will appear|展示場所を確認してください|确认作品的展示位置|Vérifiez où votre œuvre apparaîtra
갤러리 메인에 전시됩니다.|Appears in the main gallery.|ギャラリーメインに展示されます。|将展示在画廊主页。|L’œuvre apparaîtra dans la galerie principale.
Featured / 메인 전시에 전시됩니다.|Appears in the featured exhibition.|注目の展示に掲載されます。|将展示在精选展览中。|L’œuvre apparaîtra dans l’exposition à la une.
선택한 장르 전시에 전시됩니다.|Appears in the selected genre’s exhibition.|選択したジャンルの展示に掲載されます。|将展示在所选类型的展览中。|L’œuvre apparaîtra dans l’exposition du genre sélectionné.
폼으로 돌아가기|Back to the form|入力フォームに戻る|返回表单|Retour au formulaire
1단계 · 정보 입력|Step 1 · Enter details|ステップ1 · 情報を入力|第 1 步 · 填写信息|Étape 1 · Saisir les informations
2단계 · 저장 전 미리보기|Step 2 · Preview before saving|ステップ2 · 保存前にプレビュー|第 2 步 · 保存前预览|Étape 2 · Prévisualiser avant d’enregistrer
제목으로 검색…|Search by title…|タイトルで検索…|按标题搜索…|Rechercher par titre…
전체 장르|All genres|すべてのジャンル|所有类型|Tous les genres
전체 스타일|All styles|すべてのスタイル|所有风格|Tous les styles
Genre filter|Genre filter|ジャンルで絞り込む|按类型筛选|Filtrer par genre
Style filter|Style filter|スタイルで絞り込む|按风格筛选|Filtrer par style
최신순|Newest|新着順|最新|Les plus récents
인기순|Most popular|人気順|最受欢迎|Les plus populaires
정렬|Sort by|並べ替え|排序|Trier par
좋아요|Like|いいね|点赞|J’aime
좋아요 완료|Liked|いいね済み|已点赞|Aimé
조회수|views|閲覧|浏览量|vues
이 스타일로 만들기|Create in this style|このスタイルで作成|用此风格创作|Créer dans ce style
해당 작품이 없습니다|No works found|該当する作品がありません|未找到作品|Aucune œuvre trouvée
다른 장르·스타일·검색어를 시도해보세요.|Try another genre, style, or search term.|別のジャンル、スタイル、検索語をお試しください。|请尝试其他类型、风格或关键词。|Essayez un autre genre, un autre style ou un autre mot-clé.
작품|works|作品|件作品|œuvres
내 작품|My work|自分の作品|我的作品|Mon œuvre
전쟁|War|戦争|战争|Guerre
연예|Entertainment|エンターテインメント|娱乐|Divertissement
스포츠|Sports|スポーツ|体育|Sport
SF|Sci-fi|SF|科幻|Science-fiction
판타지|Fantasy|ファンタジー|奇幻|Fantasy
로맨스|Romance|ロマンス|爱情|Romance
모험|Adventure|冒険|冒险|Aventure
시네마틱|Cinematic|シネマティック|电影感|Cinématographique
Cinematic|Cinematic|シネマティック|电影感|Cinématographique
픽사|Pixar|ピクサー|皮克斯|Pixar
Pixar|Pixar|ピクサー|皮克斯|Pixar
지브리|Ghibli|ジブリ|吉卜力|Ghibli
Ghibli|Ghibli|ジブリ|吉卜力|Ghibli
Realistic|Realistic|リアル|写实|Réaliste
Horror|Horror|ホラー|恐怖|Horreur
Action|Action|アクション|动作|Action
Anime|Anime|アニメ|动画|Anime
관리자 모드가 켜졌어요 — 갤러리에서 전시 / 수정 / 내리기가 가능해요.|Admin mode is on. You can exhibit, edit, and unlist works.|管理者モードがオンになりました。作品の展示・編集・取り下げができます。|管理员模式已开启，可以展示、编辑和撤下作品。|Le mode administrateur est activé. Vous pouvez exposer, modifier et retirer des œuvres.
관리자 모드가 꺼졌어요 — 갤러리는 보기만 가능해요.|Admin mode is off. You can still browse the gallery.|管理者モードがオフになりました。ギャラリーは閲覧のみ可能です。|管理员模式已关闭，现在只能浏览画廊。|Le mode administrateur est désactivé. La galerie est en lecture seule.
관리자 모드 켜기|Enable admin mode|管理者モードをオンにする|开启管理员模式|Activer le mode administrateur
관리자 모드 끄기|Disable admin mode|管理者モードをオフにする|关闭管理员模式|Désactiver le mode administrateur
관리자 모드 ON · 올리기 / 수정 / 내리기 가능|Admin mode on · Publish, edit, or unlist works|管理者モード オン · 展示・編集・取り下げが可能|管理员模式已开启 · 可发布、编辑和撤下作品|Mode administrateur activé · Publication, modification et retrait possibles
일반 모드 · 보기만 가능|Standard mode · View only|通常モード · 閲覧のみ|普通模式 · 仅可查看|Mode standard · Lecture seule
회원관리|Manage members|会員管理|会员管理|Gérer les membres
관리자 비밀번호 입력|Enter the admin password|管理者パスワードの入力|输入管理员密码|Saisir le mot de passe administrateur
Admin에 들어가려면 관리자 비밀번호를 입력하세요.|Enter the admin password to continue.|管理者として続行するには、管理者パスワードを入力してください。|请输入管理员密码以继续。|Saisissez le mot de passe administrateur pour continuer.
비밀번호 변경|Change password|パスワードを変更|更改密码|Modifier le mot de passe
현재 비밀번호를 입력하고 새 비밀번호를 입력하세요.|Enter your current password, then your new password.|現在のパスワードと新しいパスワードを入力してください。|请输入当前密码和新密码。|Saisissez votre mot de passe actuel, puis le nouveau.
현재 비밀번호|Current password|現在のパスワード|当前密码|Mot de passe actuel
새 비밀번호|New password|新しいパスワード|新密码|Nouveau mot de passe
새 비밀번호 확인|Confirm new password|新しいパスワードを確認|确认新密码|Confirmer le nouveau mot de passe
관리자 비밀번호|Admin password|管理者パスワード|管理员密码|Mot de passe administrateur
관리자 모드 열기|Open admin mode|管理者モードを開く|进入管理员模式|Ouvrir le mode administrateur
비밀번호를 확인해주세요|Check the password.|パスワードを確認してください。|请检查密码。|Vérifiez le mot de passe.
비밀번호가 틀렸습니다|Incorrect password.|パスワードが正しくありません。|密码不正确。|Mot de passe incorrect.
변경됐어요|Password changed.|パスワードを変更しました。|密码已更改。|Mot de passe modifié.
관리자 모드 나가기 / 잠그기|Exit and lock admin mode|管理者モードを終了してロック|退出并锁定管理员模式|Quitter et verrouiller le mode administrateur
비밀번호는 코드에 적어두지 않고, 해시 형태로 저장돼요.|The password is stored as a hash, not in the code.|パスワードはコードに記載せず、ハッシュ化して保存されます。|密码以哈希形式保存，不会写入代码。|Le mot de passe est stocké sous forme de hachage, et non dans le code.
서버에 연결이 안 돼요. Netlify Functions를 확인해 주세요.|Couldn’t reach the server. Check Netlify Functions.|サーバーに接続できません。Netlify Functionsを確認してください。|无法连接服务器。请检查 Netlify Functions。|Impossible de joindre le serveur. Vérifiez Netlify Functions.
이미지 업로드|Upload an image|画像をアップロード|上传图片|Importer une image
여기에 놓으면 바로 미리보기가 돼요|Drop here to preview|ここにドロップするとプレビューできます|拖到此处预览|Déposez ici pour prévisualiser
JPG · PNG · WebP · 업로드한 이미지는 지금 화면에서 바로 보이고, 제목·장르·스타일·설명은 저장돼 새로고침해도 남아요. 파일 자체는 서버에 저장되지 않아서, 새로고침 뒤에는 선택한 갤러리 이미지가 표지로 보여요.|JPG · PNG · WebP. The upload appears immediately. Your title, genre, style, and description are saved, but the file is not. After a refresh, the selected gallery image is shown as the cover.|JPG · PNG · WebP。アップロードした画像はすぐに表示されます。タイトル、ジャンル、スタイル、説明は保存されますが、画像ファイル自体は保存されません。再読み込み後は選んだギャラリー画像が表紙になります。|JPG · PNG · WebP。上传的图片会立即显示。标题、类型、风格和描述会保存，但文件本身不会保存。刷新后，所选画廊图片会作为封面。|JPG · PNG · WebP. L’image importée s’affiche immédiatement. Le titre, le genre, le style et la description sont enregistrés, mais pas le fichier. Après actualisation, l’image choisie dans la galerie sert de couverture.
업로드 이미지 지우기|Remove uploaded image|アップロードした画像を削除|移除已上传的图片|Retirer l’image importée
이미지를 안 올리면 기존 이미지가 그대로 유지돼요.|If you don’t upload an image, the existing image is kept.|新しい画像をアップロードしなければ、現在の画像がそのまま使われます。|如果不上传新图片，将保留原有图片。|Sans nouvelle image, l’image existante est conservée.
취소|Cancel|キャンセル|取消|Annuler
닫기|Close|閉じる|关闭|Fermer
01 · STUDIO|01 · STUDIO|01 · スタジオ|01 · 工作室|01 · STUDIO
Image to Video AI|Image to Video AI|画像から動画を生成するAI|AI 图生视频|IA de création vidéo à partir d’une image
내 이미지 1장을 업로드하고 프롬프트를 적어 생성하세요. 결과는 아래 라이브러리에 저장됩니다.|Upload one image and write a prompt to generate a video. Results are saved in the library below.|画像を1枚アップロードし、プロンプトを入力して動画を生成しましょう。結果は下のライブラリに保存されます。|上传一张图片并输入提示词来生成视频。结果会保存在下方的资料库中。|Importez une image et écrivez un prompt pour générer une vidéo. Le résultat est enregistré dans la bibliothèque ci-dessous.
평균 2분 · 최대 10초|2 min on average · Up to 10 sec of video|平均2分 · 動画は最長10秒|平均 2 分钟 · 视频最长 10 秒|2 min en moyenne · Vidéo de 10 s maximum
내 이미지 업로드|Upload my image|自分の画像をアップロード|上传我的图片|Importer mon image
파일 선택 또는 드래그앤드롭으로 이미지 1장을 올리세요. 샘플 이미지는 사용하지 않아요.|Select or drag and drop one of your own images. Sample images aren’t used.|ファイルを選ぶかドラッグ＆ドロップして、ご自身の画像を1枚アップロードしてください。サンプル画像は使いません。|选择文件或拖放一张自己的图片，不使用示例图片。|Sélectionnez ou glissez-déposez l’une de vos images. Aucune image d’exemple n’est utilisée.
이미지를 여기로 끌어다 놓으세요|Drag your image here|画像をここにドラッグ＆ドロップ|将图片拖到此处|Glissez votre image ici
여기에 놓으면 바로 업로드돼요|Drop here to upload|ここにドロップするとアップロードされます|拖到此处上传|Déposez ici pour importer
이미지를 읽고 있어요…|Reading the image…|画像を読み込み中…|正在读取图片…|Lecture de l’image…
파일 선택|Choose file|ファイルを選択|选择文件|Choisir un fichier
또는 파일 선택 버튼을 눌러 내 기기에서 이미지 1장을 골라보세요. JPG · PNG · WebP|Or select an image from your device. JPG · PNG · WebP|または「ファイルを選択」から端末の画像を1枚選んでください。JPG · PNG · WebP|也可点击“选择文件”，从设备中选择一张图片。JPG · PNG · WebP|Ou choisissez une image sur votre appareil. JPG · PNG · WebP
업로드된 파일|Uploaded file|アップロード済みのファイル|已上传的文件|Fichier importé
크기|Size|サイズ|大小|Taille
해상도|Resolution|解像度|分辨率|Résolution
교체하기|Replace|置き換える|替换|Remplacer
삭제하기|Delete|削除|删除|Supprimer
이미지 파일만 업로드할 수 있어요. JPG, PNG, WebP 같은 이미지 파일을 선택해 주세요.|Select an image file such as JPG, PNG, or WebP.|JPG、PNG、WebPなどの画像ファイルを選択してください。|请选择 JPG、PNG 或 WebP 等图片文件。|Choisissez un fichier image, par exemple JPG, PNG ou WebP.
이 이미지 파일을 읽을 수 없어요. 다른 이미지 파일을 선택해 주세요.|Couldn’t read this image. Choose another image file.|この画像を読み込めません。別の画像ファイルを選択してください。|无法读取此图片，请选择其他图片文件。|Cette image est illisible. Choisissez un autre fichier image.
파일을 읽는 중 문제가 생겼어요. 다시 선택해 주세요.|Couldn’t read the file. Please select it again.|ファイルを読み込めませんでした。もう一度選択してください。|读取文件时遇到问题，请重新选择。|Impossible de lire le fichier. Sélectionnez-le de nouveau.
프롬프트|Prompt|プロンプト|提示词|Prompt
움직임, 카메라, 빛, 감정을 구체적으로 적을수록 좋아요.|Describe the movement, camera, lighting, and emotion in detail.|動き、カメラ、光、感情を具体的に書いてください。|请具体描述动作、运镜、光线和情绪。|Décrivez en détail les mouvements, la caméra, la lumière et les émotions.
Video prompt|Video prompt|動画のプロンプト|视频提示词|Prompt vidéo
Duration|Duration|長さ|时长|Durée
초|s|秒|秒|s
개|items|件|项|éléments
Generate video|Generate video|動画を生成|生成视频|Générer la vidéo
생성 중…|Generating…|生成中…|正在生成…|Génération…
이미지를 먼저 업로드해 주세요|Upload an image first|まず画像をアップロードしてください|请先上传图片|Importez d’abord une image
업로드한 이미지 자체가 생성의 시작점이 됩니다.|Your uploaded image is the starting point for the video.|アップロードした画像が動画生成の出発点になります。|上传的图片将作为视频生成的起点。|L’image importée sert de point de départ à la vidéo.
해변을 따라 전력 질주하는 장면, 카메라가 옆에서 함께 달리고, 모래가 튀고, 햇빛이 반짝인다.|A sprint along the beach. The camera tracks alongside as sand flies and sunlight glints.|浜辺を全力で駆け抜ける。カメラが横を並走し、砂が舞い、日差しがきらめく。|沿海滩全速奔跑，镜头从侧面跟拍，沙粒飞溅，阳光闪耀。|Une course effrénée sur la plage. La caméra suit de côté, le sable vole et le soleil scintille.
결과 프리뷰|Result preview|生成結果のプレビュー|结果预览|Aperçu du résultat
아직 결과가 없어요|No results yet|まだ結果がありません|暂无结果|Pas encore de résultat
이미지를 업로드하고 프롬프트를 입력한 뒤 Generate를 눌러보세요.|Upload an image, enter a prompt, then select Generate video.|画像をアップロードしてプロンプトを入力し、「動画を生成」を押してください。|上传图片并输入提示词后，点击“生成视频”。|Importez une image, saisissez un prompt, puis cliquez sur Générer la vidéo.
라이브러리에 저장됐어요. 이미지 파일 자체는 저장되지 않고, 생성 정보만 저장돼요.|Saved to the library. Only the generation details are saved, not the image file.|ライブラリに保存しました。画像ファイル自体は保存されず、生成情報のみが残ります。|已保存到资料库。只保存生成信息，不保存图片文件。|Enregistré dans la bibliothèque. Seules les informations de génération sont conservées, pas le fichier image.
테스트 방법: 이미지를 올리고 Generate를 누르면 브라우저에서 실제 5초 영상이 만들어집니다.|To test, upload an image and select Generate video. Your browser creates a five-second video.|テスト方法：画像をアップロードして「動画を生成」を押すと、ブラウザーで5秒の動画を作成します。|测试方法：上传图片并点击“生成视频”，浏览器将生成一段 5 秒的视频。|Pour tester, importez une image puis cliquez sur Générer la vidéo. Le navigateur crée une vidéo de cinq secondes.
실제 영상이 준비됐어요 — 재생을 눌러보세요|Your video is ready. Press play to watch it.|動画ができました。再生ボタンを押してご覧ください。|视频已就绪，点击播放即可观看。|Votre vidéo est prête. Lancez la lecture pour la regarder.
재생|Play|再生|播放|Lire
일시정지|Pause|一時停止|暂停|Pause
다시 보기|Replay|もう一度再生|重播|Relire
.webm 다운로드|Download .webm|.webmをダウンロード|下载 .webm|Télécharger le .webm
이 브라우저에서는 영상 녹화가 지원되지 않아요. 다른 브라우저에서 시도해 주세요.|This browser doesn’t support video recording. Try another browser.|このブラウザーは動画の録画に対応していません。別のブラウザーをお試しください。|此浏览器不支持视频录制，请尝试其他浏览器。|Ce navigateur ne prend pas en charge l’enregistrement vidéo. Essayez-en un autre.
영상 파일|Video file|動画ファイル|视频文件|Fichier vidéo
실제 영상을 녹화하고 있어요…|Recording the video…|動画を録画中…|正在录制视频…|Enregistrement de la vidéo…
다시 생성|Regenerate|再生成|重新生成|Régénérer
결과 삭제|Delete result|結果を削除|删除结果|Supprimer le résultat
프롬프트 지우기|Clear prompt|プロンプトを消去|清空提示词|Effacer le prompt
전체 프롬프트 보기|Show full prompt|プロンプト全文を表示|查看完整提示词|Afficher le prompt complet
접기|Collapse|折りたたむ|收起|Réduire
시작 이미지|Starting image|開始画像|起始图片|Image de départ
저장된 생성 기록|Saved generations|保存した生成履歴|已保存的生成记录|Générations enregistrées
저장된 생성이 아직 없어요. 첫 생성을 만들면 여기에 나타납니다.|No saved generations yet. Your first one will appear here.|保存した生成結果はまだありません。最初の作品を作ると、ここに表示されます。|还没有保存的生成记录。首次生成的作品会显示在这里。|Aucune génération enregistrée. Votre première création apparaîtra ici.
파일|File|ファイル|文件|Fichier
다시 쓰기|Reuse|再利用|再次使用|Réutiliser
선택한 생성을 삭제했어요.|The selected generation was deleted.|選択した生成結果を削除しました。|已删除所选生成记录。|La génération sélectionnée a été supprimée.
이미지를 다시 업로드한 뒤 생성해 주세요.|Upload the image again before generating.|画像をもう一度アップロードしてから生成してください。|重新上传图片后再生成。|Importez de nouveau l’image avant de lancer la génération.
프리뷰는 준비됐지만 저장이 되지 않았어요:|The preview is ready, but couldn’t be saved:|プレビューはできましたが、保存できませんでした：|预览已就绪，但保存失败：|L’aperçu est prêt, mais n’a pas pu être enregistré :
삭제하지 못했어요:|Couldn’t delete:|削除できませんでした：|删除失败：|Impossible de supprimer :
라이브러리를 불러오지 못했어요:|Couldn’t load the library:|ライブラリを読み込めませんでした：|无法加载资料库：|Impossible de charger la bibliothèque :
업로드한 이미지를 분석하고 있어요|Analyzing the uploaded image|アップロードした画像を解析中|正在分析上传的图片|Analyse de l’image importée
카메라 무브를 설계하고 있어요|Planning the camera movement|カメラの動きを設計中|正在规划运镜|Préparation des mouvements de caméra
움직임을 렌더링하고 있어요|Rendering the movement|動きをレンダリング中|正在渲染动作|Rendu des mouvements
마지막 색감과 디테일을 다듬고 있어요|Finishing the colors and details|色合いと細部を最終調整中|正在调整色彩和细节|Derniers réglages des couleurs et des détails
02 · MODES|02 · MODES|02 · モード|02 · 模式|02 · MODES
하나의 스튜디오, 다섯 가지 시작|One studio, five ways to start|ひとつのスタジオ、5つの始め方|一个工作室，五种创作方式|Un studio, cinq façons de commencer
Image to Video|Image to Video|画像から動画|图生视频|Image vers vidéo
Text to Video|Text to Video|テキストから動画|文生视频|Texte vers vidéo
Video to Video|Video to Video|動画から動画|视频转视频|Vidéo vers vidéo
Character Studio|Character Studio|キャラクタースタジオ|角色工作室|Studio de personnages
Story Mode|Story Mode|ストーリーモード|故事模式|Mode histoire
이미지 만들기|Make image|画像を作る|制作图片|Créer une image
업로드한 이미지에서 시작해 카메라 무브와 액션을 입힙니다.|Start with an uploaded image and add camera movement and action.|アップロードした画像にカメラの動きとアクションを加えます。|从上传的图片出发，添加运镜和动作。|Ajoutez des mouvements de caméra et de l’action à une image importée.
문장만으로 장면을 만듭니다. 레퍼런스 없이 처음부터 생성합니다.|Create a scene from words alone, without a reference image.|文章だけで、参考画像なしに場面を一から作成します。|只用文字从头创建场景，无需参考图片。|Créez une scène à partir de texte seul, sans image de référence.
기존 영상의 무드와 스타일을 바꾸어 다시 렌더링합니다.|Change the mood and style of an existing video and render it again.|既存の動画の雰囲気やスタイルを変えて再レンダリングします。|改变现有视频的氛围和风格并重新渲染。|Changez l’ambiance et le style d’une vidéo, puis effectuez un nouveau rendu.
캐릭터의 얼굴, 의상, 표정을 일관되게 유지합니다.|Keep your character’s face, clothing, and expressions consistent.|キャラクターの顔、衣装、表情を一貫して保ちます。|保持角色的脸、服装和表情一致。|Gardez le visage, la tenue et les expressions du personnage cohérents.
여러 컷을 이어 하나의 짧은 이야기 구조로 만듭니다.|Link several shots into one short story.|複数のカットをつなげて、短い物語を作ります。|将多个镜头连成一个简短故事。|Reliez plusieurs plans pour créer une courte histoire.
빠른 시작 팁|Quick-start tip|すぐに始めるコツ|快速入门提示|Conseil pour bien démarrer
움직임은 한 번에 하나씩. “카메라가 천천히 다가가고, 인물이 고개를 돌린다”처럼 순서대로 적어보세요.|Describe one motion at a time, in order: “The camera slowly moves closer, then the person turns their head.”|動きは一度にひとつずつ。「カメラがゆっくり近づき、人物が振り向く」のように順番に書きましょう。|每次描述一个动作，按顺序写，例如“镜头慢慢靠近，人物随后转头”。|Décrivez un mouvement à la fois, dans l’ordre : « La caméra se rapproche lentement, puis le personnage tourne la tête. »
이 모드로 시작|Start with this mode|このモードで始める|使用此模式|Commencer avec ce mode
CHARACTER STUDIO|CHARACTER STUDIO|キャラクタースタジオ|角色工作室|STUDIO DE PERSONNAGES
캐릭터를 끝까지 같은 인물로|Keep the same character from start to finish|最後まで同じキャラクターに|让角色始终保持一致|Gardez le même personnage du début à la fin
얼굴, 의상의 질감, 상처와 빛의 방향을 기억해 다음 컷에서도 이어지게 합니다. 표정만 바꾸고, 인물은 바꾸지 마세요.|Carry facial features, clothing textures, scars, and lighting into the next shot. Change the expression without changing the person.|顔、衣装の質感、傷、光の向きを次のカットにも引き継ぎます。人物はそのままで、表情だけ変えましょう。|让面容、服装质感、伤痕和光线方向延续到下一镜头。只改变表情，不改变人物。|Conservez le visage, les textures des vêtements, les cicatrices et la lumière d’un plan à l’autre. Changez l’expression, pas le personnage.
일관된 얼굴과 의상|Consistent face and clothing|顔と衣装の一貫性|保持面容和服装一致|Visage et tenue cohérents
표정 · 포즈 · 시선 조절|Adjust expression, pose, and gaze|表情・ポーズ・視線を調整|调整表情、姿势和视线|Ajuster l’expression, la pose et le regard
장면별 의상 유지|Keep clothing consistent across scenes|シーンをまたいで衣装を維持|跨场景保持服装一致|Conserver la tenue d’une scène à l’autre
CHARACTER · 캐릭터 일관성|CHARACTER · Visual consistency|キャラクター · 見た目の一貫性|角色 · 外观一致性|PERSONNAGE · Cohérence visuelle
STORY MODE|STORY MODE|ストーリーモード|故事模式|MODE HISTOIRE
컷이 모여 이야기가 되도록|Turn individual shots into a story|カットをつないでひとつの物語に|把多个镜头串成一个故事|Transformez vos plans en une histoire
업로드한 이미지에서 시작해 장소와 감정을 바꾸고, 움직임의 절정을 만든 뒤 따뜻하게 마무리하세요. 네 컷의 리듬이 하나의 짧은 이야기가 됩니다.|Start from your image, change the setting and mood, build to a dramatic moment, then settle into a warm ending. Four shots become one short story.|画像から始めて、場所と感情を変え、動きのクライマックスを作り、温かく締めくくりましょう。4つのカットが短い物語になります。|从图片出发，改变地点和情绪，让动作达到高潮，再温暖收尾。四个镜头组成一个短故事。|Partez de votre image, changez le décor et l’émotion, montez en intensité, puis terminez sur une note chaleureuse. Quatre plans forment une courte histoire.
1. 시작 — 인물을 보여준다|1. Opening — Introduce the character|1. 始まり — 人物を見せる|1. 开场 — 展示人物|1. Début — Présenter le personnage
2. 전환 — 장소와 감정이 바뀐다|2. Turn — Change the setting and mood|2. 転換 — 場所と感情を変える|2. 转折 — 改变地点和情绪|2. Transition — Changer le décor et l’émotion
3. 절정 — 움직임이 폭발한다|3. Climax — Bring the action to its peak|3. クライマックス — 動きが最高潮に達する|3. 高潮 — 动作达到顶点|3. Point culminant — Porter l’action à son maximum
4. 마무리 — 따뜻하게 가라앉는다|4. Ending — Settle into a warm conclusion|4. 結末 — 温かく締めくくる|4. 结尾 — 温暖收尾|4. Fin — Revenir au calme sur une note chaleureuse
시작 → 전환 → 절정 → 마무리|Opening → Turn → Climax → Ending|始まり → 転換 → クライマックス → 結末|开场 → 转折 → 高潮 → 结尾|Début → Transition → Point culminant → Fin
03 · GALLERY|03 · GALLERY|03 · ギャラリー|03 · 画廊|03 · GALERIE
04 · HOW IT WORKS|04 · HOW IT WORKS|04 · 使い方|04 · 使用方法|04 · MODE D’EMPLOI
세 단계면 충분해요|Create in three steps|3ステップで作成|三步即可创作|Créez en trois étapes
이미지를 업로드한다|Upload an image|画像をアップロード|上传图片|Importer une image
파일 선택이나 드래그앤드롭으로 내 이미지 1장을 올립니다.|Select or drag and drop one of your images.|ファイルを選ぶかドラッグ＆ドロップして、自分の画像を1枚アップロードします。|选择文件或拖放一张自己的图片。|Sélectionnez ou glissez-déposez l’une de vos images.
프롬프트를 쓴다|Write a prompt|プロンプトを書く|撰写提示词|Écrire un prompt
움직임과 카메라, 빛을 문장으로 설명합니다.|Describe the movement, camera, and lighting in words.|動き、カメラ、光を文章で説明します。|用文字描述动作、运镜和光线。|Décrivez les mouvements, la caméra et la lumière avec vos mots.
생성하고 저장한다|Generate and save|生成して保存|生成并保存|Générer et enregistrer
프리뷰를 확인하고 라이브러리에 저장해 다시 씁니다.|Check the preview and save it in the library for later.|プレビューを確認し、ライブラリに保存して再利用します。|查看预览并保存到资料库以便再次使用。|Vérifiez l’aperçu et enregistrez-le dans la bibliothèque pour le réutiliser.
05 · PRICING|05 · PRICING|05 · 料金プラン|05 · 价格方案|05 · TARIFS
Pricing|Pricing|料金プラン|价格方案|Tarifs
먼저 만들어보고, 필요할 때 확장하세요.|Start creating and upgrade when you need to.|まず作ってみて、必要に応じてアップグレードしましょう。|先开始创作，需要时再升级。|Commencez à créer, puis changez d’offre selon vos besoins.
선택된 플랜|Selected plan|選択中のプラン|已选方案|Offre sélectionnée
결제는 이 페이지에서 진행되지 않아요.|No payments are taken on this page.|このページでは支払いは行われません。|此页面不会进行付款。|Aucun paiement n’est effectué sur cette page.
선택한 플랜|Selected plan|選択したプラン|所选方案|Offre choisie
이 플랜 선택|Choose this plan|このプランを選ぶ|选择此方案|Choisir cette offre
Starter|Starter|スターター|入门版|Découverte
Creator|Creator|クリエイター|创作者版|Créateur
Studio|Studio|スタジオ|工作室|Studio
Free|Free|無料|免费|Gratuit
$19 / 월|$19 / month|月額19ドル|19 美元/月|19 $ / mois
$49 / 월|$49 / month|月額49ドル|49 美元/月|49 $ / mois
처음 만들어보는 분|For first-time creators|初めて動画を作る方に|适合初次创作|Pour débuter
꾸준히 만드는 분|For regular creators|定期的に制作する方に|适合经常创作|Pour les créateurs réguliers
팀과 시리즈물|For teams and series|チームやシリーズ制作に|适合团队和系列制作|Pour les équipes et les séries
월 5회 생성|5 generations per month|月5回の生成|每月生成 5 次|5 générations par mois
월 60회 생성|60 generations per month|月60回の生成|每月生成 60 次|60 générations par mois
월 200회 생성|200 generations per month|月200回の生成|每月生成 200 次|200 générations par mois
4초 영상|4-second videos|4秒の動画|4 秒视频|Vidéos de 4 secondes
10초 영상 · HD|10-second videos · HD|10秒の動画 · HD|10 秒视频 · 高清|Vidéos de 10 secondes · HD
워터마크 포함|Includes a watermark|透かしあり|带水印|Filigrane inclus
캐릭터 일관성|Character consistency|キャラクターの一貫性|角色一致性|Cohérence des personnages
스토리 모드|Story mode|ストーリーモード|故事模式|Mode histoire
우선 렌더링|Priority rendering|優先レンダリング|优先渲染|Rendu prioritaire
Welcome to toastai|Welcome to toastai|toastaiへようこそ|欢迎使用 toastai|Bienvenue sur toastai
원하는 방법으로 계속하고, 이미지를 영상으로 만들어보세요.|Choose how to continue, then turn your images into videos.|お好きな方法で続けて、画像から動画を作ってみましょう。|选择继续方式，把图片变成视频。|Choisissez comment continuer et transformez vos images en vidéos.
Continue with Google|Continue with Google|Googleで続ける|使用 Google 继续|Continuer avec Google
Continue with Naver|Continue with Naver|Naverで続ける|使用 Naver 继续|Continuer avec Naver
Continue with email|Continue with email|メールで続ける|使用电子邮件继续|Continuer par e-mail
or|or|または|或|ou
다른 방법으로 로그인|Sign in another way|別の方法でログイン|使用其他方式登录|Se connecter autrement
이메일|Email|メールアドレス|电子邮件|Adresse e-mail
비밀번호|Password|パスワード|密码|Mot de passe
비밀번호를 입력해 주세요|Enter your password|パスワードを入力してください|请输入密码|Saisissez votre mot de passe
로그인|Login|ログイン|登录|Connexion
로그인하고 있어요…|Signing in…|ログイン中…|正在登录…|Connexion en cours…
잠시만 기다려 주세요.|Please wait a moment.|少々お待ちください。|请稍候。|Veuillez patienter un instant.
By continuing, you agree to the|By continuing, you agree to the|続行すると、次に同意したことになります：|继续即表示同意：|En continuant, vous acceptez les
Terms and Conditions|Terms and Conditions|利用規約|服务条款|Conditions d’utilisation
&|&|と|和|et la
Privacy Policy|Privacy Policy|プライバシーポリシー|隐私政策|Politique de confidentialité
로그인 닫기|Close login|ログイン画面を閉じる|关闭登录窗口|Fermer la fenêtre de connexion
이메일을 입력해 주세요.|Enter your email address.|メールアドレスを入力してください。|请输入电子邮件地址。|Saisissez votre adresse e-mail.
이메일 형식을 확인해 주세요. 예: name@example.com|Check the email format, for example name@example.com.|メールアドレスの形式を確認してください。例：name@example.com|请检查电子邮件格式，例如 name@example.com。|Vérifiez le format de l’adresse, par exemple name@example.com.
비밀번호를 입력해 주세요.|Enter your password.|パスワードを入力してください。|请输入密码。|Saisissez votre mot de passe.
로그아웃했어요.|You’re signed out.|ログアウトしました。|已退出登录。|Vous êtes déconnecté.
이메일 로그인은 입력한 정보로 바로 계속됩니다.|Email sign-in continues with the details you enter.|メールでのログインは、入力した情報でそのまま続行できます。|电子邮件登录将使用您输入的信息继续。|La connexion par e-mail utilise les informations saisies.
Email|Email|メール|电子邮件|E-mail
{provider} 로 로그인했어요.|Signed in with {provider}.|{provider}でログインしました。|已使用{provider}登录。|Connexion réussie avec {provider}.
해변 달리기|Beach sprint|浜辺を駆ける|海滩奔跑|Course sur la plage
카메라가 옆에서 함께 달리고, 모래가 튀고, 햇빛이 반짝인다.|The camera races alongside as sand flies and the sun glints.|カメラが横を並走し、砂が舞い、日差しがきらめく。|镜头从侧面跟拍，沙粒飞溅，阳光闪耀。|La caméra suit la course de côté, le sable vole et le soleil scintille.
조용한 카페|Quiet café|静かなカフェ|安静的咖啡馆|Café tranquille
김 오르는 커피잔, 창가 빛이 천천히 움직인다.|Steam rises from the coffee as the light by the window slowly shifts.|コーヒーから湯気が立ち、窓辺の光がゆっくり動く。|咖啡冒着热气，窗边的光缓缓移动。|La vapeur s’élève du café et la lumière près de la fenêtre se déplace lentement.
카페 창가에서 커피잔의 김이 천천히 오르고, 오후 빛이 테이블 위를 천천히 움직인다.|By the café window, steam drifts up from a cup of coffee as afternoon light moves across the table.|カフェの窓辺でコーヒーの湯気がゆっくり立ち上り、午後の光がテーブルの上を移ろう。|咖啡馆窗边，咖啡的热气缓缓升起，午后的光在桌上移动。|Près de la fenêtre du café, la vapeur monte de la tasse et la lumière de l’après-midi glisse sur la table.
벚꽃 바람|Cherry blossoms in the wind|桜吹雪|樱花随风|Pétales de cerisier au vent
꽃잎이 바람에 흩날리며 화면을 채운다.|Petals flutter in the wind and fill the frame.|花びらが風に舞い、画面いっぱいに広がる。|花瓣随风飘散，充满整个画面。|Les pétales s’envolent et remplissent le cadre.
벚꽃잎이 바람에 흩날리고, 카메라가 꽃잎 사이를 천천히 통과한다.|Cherry blossoms swirl in the breeze as the camera slowly moves through the petals.|桜の花びらが風に舞い、カメラがその間をゆっくり通り抜ける。|樱花花瓣随风飞舞，镜头缓缓穿过花瓣。|Des pétales de cerisier tourbillonnent dans la brise tandis que la caméra les traverse lentement.
인물 클로즈업|Character close-up|人物のクローズアップ|人物特写|Gros plan du personnage
고개를 천천히 돌리며 미소 짓는 순간.|A slow turn of the head and the start of a smile.|ゆっくり振り向いて微笑む瞬間。|缓缓转头并露出微笑的瞬间。|Le personnage tourne lentement la tête et esquisse un sourire.
인물이 천천히 고개를 돌려 카메라를 바라보며 미소 짓고, 머리카락이 바람에 살짝 흔들린다.|The person slowly turns to the camera and smiles as their hair moves gently in the breeze.|人物がゆっくり振り向いてカメラに微笑み、髪が風にそっと揺れる。|人物缓缓转头，看向镜头微笑，头发在微风中轻轻飘动。|Le personnage tourne lentement la tête vers la caméra et sourit, les cheveux bougeant doucement dans la brise.
RunPod 연동|RunPod integration|RunPod連携|RunPod 集成|Intégration RunPod
RunPod 연결은 서버에서 안전하게 관리 중입니다. 이 페이지에는 키 입력칸이 없습니다.|The server handles the RunPod connection securely. This page has no field for a key.|RunPodへの接続はサーバーが安全に管理します。このページにキー入力欄はありません。|RunPod 连接由服务器安全管理，此页面没有密钥输入框。|La connexion à RunPod est gérée de façon sécurisée par le serveur. Cette page ne comporte aucun champ de saisie de clé.
RunPod 연결은 서버에서 안전하게 관리 중입니다. 영상 미리보기는 브라우저에서 만듭니다.|The server manages RunPod securely. Your browser creates the video preview.|RunPodへの接続はサーバーが安全に管理します。動画プレビューはブラウザーで作成します。|服务器安全管理 RunPod 连接，浏览器生成视频预览。|Le serveur gère RunPod de façon sécurisée. Le navigateur crée l’aperçu vidéo.
RunPod 연결은 서버에서 안전하게 관리 중입니다|The server manages RunPod securely|RunPodへの接続はサーバーが安全に管理します|RunPod 连接由服务器安全管理|Le serveur gère RunPod de façon sécurisée
연결됨 · 서버 관리 중 — 여기에 키를 입력하거나 표시하지 않습니다. 시작/일시정지 요청은 브라우저에서 키를 직접 쓰지 않고 서버를 통해 동작합니다.|Connected · Server-managed. No keys are entered or shown here; start and pause requests go through the server.|接続済み · サーバー管理。ここでキーを入力・表示することはありません。開始や一時停止のリクエストはサーバーを経由します。|已连接 · 由服务器管理。此处不会输入或显示密钥，启动和暂停请求均由服务器处理。|Connecté · Géré par le serveur. Aucune clé n’est saisie ni affichée ici ; le serveur traite les demandes de démarrage et de pause.
API Key는 절대 여기에 입력하지 마세요. 키는 소유자 서버 환경변수에서만 관리합니다.|Never enter an API key here. The owner manages it only in server environment variables.|ここにAPIキーを入力しないでください。キーは所有者がサーバーの環境変数でのみ管理します。|切勿在此输入 API 密钥。密钥仅由所有者通过服务器环境变量管理。|Ne saisissez jamais de clé API ici. Seul le propriétaire la gère dans les variables d’environnement du serveur.
서버를 통해 동작합니다 — 키 입력이 필요 없습니다.|Runs through the server. No key entry is needed.|サーバーを経由するため、キー入力は不要です。|通过服务器运行，无需输入密钥。|Traité par le serveur. Aucune clé à saisir.
모델·영상 길이·모드는 다음 방문을 위해 저장됩니다. 키는 저장하지 않습니다.|Model, duration, and mode are saved for your next visit. Keys are not saved.|モデル、動画の長さ、モードは次回のために保存されます。キーは保存しません。|模型、视频时长和模式会保留到下次访问，不保存密钥。|Le modèle, la durée et le mode sont enregistrés pour votre prochaine visite. Les clés ne le sont pas.
브라우저 빠른 테스트는 선택한 길이를 따릅니다.|The quick browser test uses the selected duration.|ブラウザーのクイックテストには、選択した長さが適用されます。|浏览器快速测试采用所选时长。|Le test rapide dans le navigateur utilise la durée sélectionnée.
사용할 때만 시작 (On-demand)|Start on demand|使うときだけ起動|按需启动|Démarrer à la demande
ON이면 평소에는 Pod가 Paused로 머물고, Generate를 누를 때만 자동으로 깨어납니다.|When enabled, the pod stays paused until you select Generate video.|オンにすると、Podは待機時に一時停止し、「動画を生成」を押したときだけ自動で起動します。|启用后，Pod 平时保持暂停，仅在点击“生成视频”时自动启动。|Une fois l’option activée, le pod reste en pause jusqu’au lancement de la génération.
사용하지 않을 때는 자동으로 일시정지되어 과금이 멈춥니다.|Automatically pauses when idle, so billing stops.|使用していない間は自動で一時停止し、課金も止まります。|闲置时自动暂停并停止计费。|Le pod se met automatiquement en pause lorsqu’il est inactif, ce qui arrête la facturation.
유휴 자동 일시정지 시간|Idle time before automatic pause|自動一時停止までの待機時間|自动暂停前的空闲时间|Délai d’inactivité avant la mise en pause
생성 직후 바로 일시정지|Pause immediately after generation|生成直後に一時停止|生成后立即暂停|Mettre en pause dès la fin de la génération
분|min|分|分钟|min
Pod 상태를 조회해서 Paused / Running인지 표시합니다.|Check whether the pod is paused or running.|Podが一時停止中か実行中か確認します。|检查 Pod 是已暂停还是运行中。|Vérifie si le pod est en pause ou en cours d’exécution.
이미지 없이 문장으로 장면을 묘사하면 영상 모델이 장면을 생성합니다.|Describe a scene in words and the video model generates it without an image.|場面を文章で説明すると、画像なしで動画モデルが場面を生成します。|用文字描述场景，视频模型无需图片即可生成场景。|Décrivez une scène : le modèle vidéo la génère sans image source.
석양 해변을 달리는 소녀, 바람에 꽃잎이 흩날린다…|A girl runs along the beach at sunset, petals swirling in the wind…|夕暮れの浜辺を走る少女、風に舞う花びら…|少女在夕阳下的海滩上奔跑，花瓣随风飞舞……|Une jeune fille court sur la plage au coucher du soleil, les pétales tourbillonnent…
프롬프트를 먼저 적어 주세요.|Write a prompt first.|まずプロンプトを入力してください。|请先输入提示词。|Écrivez d’abord un prompt.
영상을 올리고 바꾸고 싶은 조명, 시간대, 색감 또는 분위기를 적어보세요. 프롬프트가 변환 스타일보다 우선합니다.|Upload a video and describe the lighting, time of day, colors, or mood you want. The prompt takes priority over the style.|動画をアップロードし、変更したい照明、時間帯、色合いや雰囲気を説明してください。スタイルよりプロンプトが優先されます。|上传视频，并描述想要的光线、时段、色彩或氛围。提示词优先于转换风格。|Importez une vidéo et décrivez la lumière, l’heure, les couleurs ou l’ambiance voulues. Le prompt prime sur le style.
비디오 선택|Choose a video|動画を選択|选择视频|Choisir une vidéo
비디오를 먼저 업로드해 주세요.|Upload a video first.|まず動画をアップロードしてください。|请先上传视频。|Importez d’abord une vidéo.
비디오 파일만 사용할 수 있어요. MP4 / WebM 파일을 선택해 주세요.|Only video files are supported. Choose an MP4 or WebM file.|動画ファイルのみ使用できます。MP4またはWebMを選択してください。|仅支持视频文件，请选择 MP4 或 WebM 文件。|Seuls les fichiers vidéo sont pris en charge. Choisissez un fichier MP4 ou WebM.
캐릭터를 업로드하고 얼굴·의상·감정을 컷마다 같은 인물로 유지하세요.|Upload a character and keep their face, outfit, and emotions consistent from shot to shot.|キャラクターをアップロードし、カットごとに顔、衣装、感情がぶれないようにしましょう。|上传角色，在不同镜头中保持面容、服装和情绪一致。|Importez un personnage et conservez son visage, sa tenue et ses émotions d’un plan à l’autre.
캐릭터 이미지 선택|Choose a character image|キャラクター画像を選択|选择角色图片|Choisir une image de personnage
캐릭터 이름|Character name|キャラクター名|角色名称|Nom du personnage
예: 미나|e.g. Mina|例：ミナ|例如：米娜|Par ex. : Mina
캐릭터 이미지를 먼저 업로드해 주세요.|Upload a character image first.|まずキャラクター画像をアップロードしてください。|请先上传角色图片。|Importez d’abord une image de personnage.
네 컷을 다듬고 하나를 골라 생성하세요. 순서는 시작 → 전환 → 절정 → 마무리로 유지됩니다.|Refine your four shots, then choose one to generate. The order stays opening → turn → climax → ending.|4つのカットを整え、そのうちひとつを選んで生成します。順番は始まり → 転換 → クライマックス → 結末のままです。|完善四个镜头并选择一个生成。顺序保持为开场 → 转折 → 高潮 → 结尾。|Affinez les quatre plans, puis choisissez-en un à générer. L’ordre reste : début → transition → point culminant → fin.
씬|Scene|シーン|场景|Scène
이 컷을 설명해 보세요…|Describe this shot…|このカットを説明してください…|描述这个镜头……|Décrivez ce plan…
씬 추가|Add scene|シーンを追加|添加场景|Ajouter une scène
삭제|Delete|削除|删除|Supprimer
이 씬 생성하기|Generate this scene|このシーンを生成|生成此场景|Générer cette scène
업로드한 이미지가 있으면 그 이미지를 쓰고, 없으면 씬 텍스트로 장면을 만듭니다.|Uses your uploaded image if available; otherwise creates the scene from its text.|画像をアップロードしている場合はその画像を使い、なければシーンの文章から作成します。|如果已上传图片，就使用该图片；否则根据场景文本创建。|Utilise l’image importée si elle existe ; sinon, crée la scène à partir de sa description.
지금 이 모드에 있어요. 위 버튼이 주황색으로 유지됩니다.|This is the current mode. Its button stays orange.|現在のモードです。上のボタンはオレンジ色のままです。|这是当前模式，上方对应按钮保持橙色。|C’est le mode en cours. Son bouton reste orange.
전쟁 — 새벽 참호에서 병사가 하늘을 올려다본다. 안개와 먼 빛이 천천히 퍼진다.|War — A soldier looks up from a trench at dawn. Fog and distant light slowly spread.|戦争 — 夜明けの塹壕で兵士が空を見上げる。霧と遠くの光がゆっくり広がる。|战争 — 黎明时，士兵从战壕仰望天空，雾气和远处的光缓缓散开。|Guerre — À l’aube, un soldat lève les yeux depuis une tranchée. Le brouillard et la lumière lointaine se diffusent lentement.
콘서트 — 황금빛 무대에서 가수가 손을 들고, 수만 개의 빛이 리듬에 맞춰 흔들린다.|Concert — A singer raises a hand on a golden stage as thousands of lights sway to the rhythm.|コンサート — 金色に輝くステージで歌手が手を上げ、何万もの光がリズムに合わせて揺れる。|演唱会 — 歌手在金色舞台上举起手，数万束灯光随节奏摇曳。|Concert — Sur une scène dorée, l’artiste lève la main et des milliers de lumières oscillent en rythme.
축구 — 후반 90분, 결승골이 터지고 관중이 일어나 환호한다.|Football — In the 90th minute, the winning goal sends the crowd to its feet.|サッカー — 後半90分に決勝ゴールが決まり、観客が立ち上がって歓声を上げる。|足球 — 第 90 分钟打入制胜球，观众起身欢呼。|Football — À la 90e minute, le but de la victoire fait bondir et exulter le public.
판타지 — 숲속 정령이 빛을 따라 깨어나 바람과 함께 하늘로 날아오른다.|Fantasy — A forest spirit wakes as the light draws near, then rides the wind into the sky.|ファンタジー — 森の精霊が光に導かれて目覚め、風に乗って空へ舞い上がる。|奇幻 — 森林精灵循光苏醒，乘风飞向天空。|Fantasy — Guidé par la lumière, un esprit de la forêt s’éveille et s’élève dans le ciel avec le vent.
웃음 · 카메라를 보며 미소|Smile · Look at the camera and smile|笑顔 · カメラを見て微笑む|微笑 · 看向镜头微笑|Sourire · Sourire à la caméra
달리기 · 바람에 머리카락이 흔들림|Run · Hair blows in the wind|走る · 風に髪が揺れる|奔跑 · 头发随风飘动|Course · Les cheveux flottent au vent
인사 · 손을 흔들며 인사|Greet · Wave hello|あいさつ · 手を振る|问候 · 挥手打招呼|Salutation · Faire signe de la main
전투 · 검을 들고 전투 자세|Fight · Take a stance with a sword|戦い · 剣を持って構える|战斗 · 持剑摆出战斗姿势|Combat · Se mettre en garde avec une épée
Smile · looking at camera|Smile · looking at camera|微笑む · カメラを見る|微笑 · 看着镜头|Sourire · Regarder la caméra
Opening — show the person|Opening — show the person|始まり — 人物を見せる|开场 — 展示人物|Début — Présenter le personnage
Turn — the place and feeling change|Turn — the place and feeling change|転換 — 場所と感情が変わる|转折 — 改变地点和情绪|Transition — Le décor et l’émotion changent
Climax — the movement explodes|Climax — the movement explodes|クライマックス — 動きが最高潮に達する|高潮 — 动作达到顶点|Point culminant — L’action atteint son maximum
Ending — settle warmly|Ending — settle warmly|結末 — 温かく締めくくる|结尾 — 温暖收尾|Fin — Revenir au calme sur une note chaleureuse
TEXT|TEXT|テキスト|文本|TEXTE
VIDEO|VIDEO|動画|视频|VIDÉO
CHARACTER|CHARACTER|キャラクター|角色|PERSONNAGE
Character|Character|キャラクター|角色|Personnage
STORY|STORY|ストーリー|故事|HISTOIRE
Ratio · 비율|Aspect ratio|アスペクト比|宽高比|Format d’image
변환 스타일 ·|Conversion ·|変換 ·|转换 ·|Conversion ·
포즈 · Pose|Pose|ポーズ|姿势|Pose
일관성 유지 · Consistency|Keep appearance consistent|見た目の一貫性を維持|保持外观一致|Conserver la cohérence visuelle
얼굴·의상·표정을 다음 컷에도 유지합니다|Keep the same face, clothing, and expression in the next shot.|次のカットでも顔、衣装、表情を維持します。|在下一镜头中保持面容、服装和表情。|Conserve le visage, la tenue et l’expression au plan suivant.
일관성 유지를 끄면 매 컷 새로 생성합니다|When off, appearance is generated anew for each shot.|オフにすると、カットごとに新しい見た目で生成します。|关闭后，每个镜头会重新生成外观。|Si l’option est désactivée, l’apparence est régénérée à chaque plan.
Consistency|Consistency|一貫性|一致性|Cohérence
캐릭터 미리보기 ·|Character preview ·|キャラクタープレビュー ·|角色预览 ·|Aperçu du personnage ·
일관성 ON|Consistency on|一貫性オン|已开启一致性|Cohérence activée
일관성 OFF|Consistency off|一貫性オフ|已关闭一致性|Cohérence désactivée
전체 스토리 타임라인 · 총|Full story timeline · Total|ストーリー全体のタイムライン · 合計|完整故事时间线 · 共|Chronologie de l’histoire · Total
SERVER-MANAGED|SERVER-MANAGED|サーバー管理|由服务器管理|GÉRÉ PAR LE SERVEUR
1 IMAGE|1 IMAGE|画像1枚|1 张图片|1 IMAGE
세로 · 쇼츠 / 릴스|Portrait · Shorts / Reels|縦長 · ショート / リール|竖屏 · Shorts / Reels|Portrait · Shorts / Reels
정사각 · 피드|Square · Feed|正方形 · フィード|方形 · 动态|Carré · Fil d’actualité
가로 · 시네마 16:9|Landscape · Cinema 16:9|横長 · シネマ 16:9|横屏 · 电影 16:9|Paysage · Cinéma 16:9
로그인해 주세요|Please sign in|ログインしてください|请登录|Veuillez vous connecter
로그인한 사람만 하루 3번까지 영상을 만들 수 있어요.|Sign in to make up to three videos per day.|ログインすると、1日3本まで動画を作成できます。|登录后每天最多可制作三个视频。|Connectez-vous pour créer jusqu’à trois vidéos par jour.
회원가입|Sign up|新規登録|注册|Créer un compte
이메일과 비밀번호를 입력해 주세요.|Enter your email and password.|メールアドレスとパスワードを入力してください。|请输入电子邮件和密码。|Saisissez votre adresse e-mail et votre mot de passe.
로그인 중...|Signing in…|ログイン中…|正在登录…|Connexion en cours…
로그인됐어요! 오늘 {count}번 만들 수 있어요.|You’re signed in. You can make {count} more videos today.|ログインしました。本日はあと{count}本の動画を作成できます。|已登录，今天还可以制作 {count} 个视频。|Vous êtes connecté. Vous pouvez encore créer {count} vidéos aujourd’hui.
로그인 실패. 이메일이나 비밀번호를 확인해 주세요.|Sign-in failed. Check your email and password.|ログインできませんでした。メールアドレスとパスワードを確認してください。|登录失败，请检查电子邮件和密码。|Échec de la connexion. Vérifiez votre adresse e-mail et votre mot de passe.
로그인됐어요! (테스트 모드)|You’re signed in. (Test mode)|ログインしました。（テストモード）|已登录。（测试模式）|Vous êtes connecté. (Mode test)
비밀번호는 4자 이상으로 해 주세요.|Use at least four characters for your password.|パスワードは4文字以上にしてください。|密码至少需要四个字符。|Choisissez un mot de passe d’au moins quatre caractères.
회원가입 중...|Creating your account…|登録中…|正在注册…|Création du compte…
회원가입됐어요! 오늘 3번 만들 수 있어요.|Your account is ready. You can make three videos today.|登録が完了しました。本日は動画を3本作成できます。|注册成功，今天可以制作三个视频。|Votre compte est prêt. Vous pouvez créer trois vidéos aujourd’hui.
회원가입 실패. 이미 있는 이메일일 수 있어요.|Sign-up failed. This email may already be in use.|登録できませんでした。このメールアドレスは使用済みの可能性があります。|注册失败，该电子邮件可能已被使用。|Échec de l’inscription. Cette adresse e-mail est peut-être déjà utilisée.
회원가입됐어요! (테스트 모드)|Your account is ready. (Test mode)|登録が完了しました。（テストモード）|注册成功。（测试模式）|Votre compte est prêt. (Mode test)
로그아웃됐어요.|You’re signed out.|ログアウトしました。|已退出登录。|Vous êtes déconnecté.
오늘은 3번 다 썼어요. 내일 다시 해주세요.|You’ve used all three attempts today. Try again tomorrow.|本日の上限3回に達しました。明日もう一度お試しください。|今天的三次机会已用完，请明天重试。|Vous avez utilisé vos trois essais aujourd’hui. Réessayez demain.
프롬프트를 입력해 주세요.|Enter a prompt.|プロンプトを入力してください。|请输入提示词。|Saisissez un prompt.
사진 준비 중...|Preparing the image…|画像を準備中…|正在准备图片…|Préparation de l’image…
진짜 영상 만드는 중... {step}/{total} - 시작함|Generating video… {step}/{total} · Started|動画を生成中… {step}/{total} · 開始|正在生成视频…… {step}/{total} · 已开始|Génération de la vidéo… {step}/{total} · Démarrée
진짜 영상 만드는 중... {step}/{total} - 확인 중|Generating video… {step}/{total} · Checking progress|動画を生成中… {step}/{total} · 進行状況を確認中|正在生成视频…… {step}/{total} · 正在检查进度|Génération de la vidéo… {step}/{total} · Vérification de la progression
시작 실패. 다시 해주세요.|Couldn’t start. Please try again.|開始できませんでした。もう一度お試しください。|启动失败，请重试。|Le démarrage a échoué. Réessayez.
진짜 완성!|Video ready!|動画が完成しました！|视频已完成！|Vidéo terminée !
실패했어요. 다시 해주세요.|Generation failed. Please try again.|生成できませんでした。もう一度お試しください。|生成失败，请重试。|La génération a échoué. Réessayez.
시간이 오래 걸려요. 조금 더 기다려 주세요.|This is taking longer than expected. Please wait a little longer.|時間がかかっています。もう少しお待ちください。|这比预计时间更长，请稍等片刻。|Cela prend plus de temps que prévu. Patientez encore un peu.
에러가 났어요. 다시 해주세요.|Something went wrong. Please try again.|エラーが発生しました。もう一度お試しください。|发生错误，请重试。|Une erreur s’est produite. Réessayez.
이미지 교체|Replace image|画像を置き換える|替换图片|Remplacer l’image
비밀번호가 틀렸어요.|Incorrect password.|パスワードが正しくありません。|密码不正确。|Mot de passe incorrect.
ADMIN_PASSWORD가 없어요.|The admin password hasn’t been configured.|管理者パスワードが設定されていません。|尚未配置管理员密码。|Le mot de passe administrateur n’a pas été configuré.
관리자 비밀번호는 ADMIN_PASSWORD에서만 변경할 수 있어요.|The admin password can only be changed in the server settings.|管理者パスワードはサーバー設定からのみ変更できます。|只能在服务器设置中更改管理员密码。|Le mot de passe administrateur ne peut être modifié que dans les paramètres du serveur.
서버에서 요청을 처리하지 못했어요.|The server couldn’t process the request.|サーバーでリクエストを処理できませんでした。|服务器无法处理请求。|Le serveur n’a pas pu traiter la demande.
Gallery admin session expired|Gallery admin session expired|ギャラリー管理者セッションの有効期限が切れました|画廊管理员会话已过期|La session d’administration de la galerie a expiré
Invalid gallery data|Invalid gallery data|ギャラリーデータが無効です|画廊数据无效|Données de galerie non valides
Gallery data is too large|Gallery data is too large|ギャラリーデータが大きすぎます|画廊数据过大|Les données de la galerie sont trop volumineuses
Could not access gallery data|Could not access gallery data|ギャラリーデータにアクセスできませんでした|无法访问画廊数据|Impossible d’accéder aux données de la galerie
Method not allowed|Method not allowed|このリクエスト方法は使えません|不允许使用此请求方法|Méthode non autorisée
Expected JSON|JSON required|JSON形式が必要です|需要 JSON 格式|Format JSON requis
Invalid JSON|Invalid JSON|JSONが無効です|JSON 无效|JSON non valide
Unknown action|Unknown action|不明な操作です|未知操作|Action inconnue
POST 요청만 사용할 수 있어요.|Only POST requests are accepted.|POSTリクエストのみ使用できます。|仅接受 POST 请求。|Seules les requêtes POST sont acceptées.
올바른 JSON 요청을 보내 주세요.|Send a valid JSON request.|有効なJSONリクエストを送信してください。|请发送有效的 JSON 请求。|Envoyez une requête JSON valide.
요청 형식을 확인해 주세요.|Check the request format.|リクエストの形式を確認してください。|请检查请求格式。|Vérifiez le format de la requête.
지원하지 않는 요청이에요.|This request isn’t supported.|このリクエストには対応していません。|不支持此请求。|Cette requête n’est pas prise en charge.
Request failed ({status})|Request failed ({status})|リクエストに失敗しました（{status}）|请求失败（{status}）|Échec de la requête ({status})
Failed to fetch|Couldn’t reach the server|サーバーに接続できませんでした|无法连接服务器|Impossible de joindre le serveur
`.trim().split("\n").map((row) => {
  const [source, ...translations] = row.split("|");
  return [source, translations];
}));

export const heroTitles = {
  ko: ["AI Video", " ", "Generator"],
  en: ["AI Video", " ", "Generator"],
  ja: ["AIビデオ", "", "ジェネレーター"],
  zh: ["AI 视频", "", "生成器"],
  fr: ["Générateur", " ", "vidéo IA"],
};

export const homeTranslationSources = () => [...phrases.keys()];

let mobileCopy = null;

export function applySiteLanguage(language, deepLCopy = null) {
  mobileCopy = deepLCopy;
  document.documentElement.lang = language;
  const title = `${deepLCopy ? homeText(language, "AI Video Generator") : heroTitles[language].join("")} · toastai`;
  document.title = title;
  document.querySelectorAll("[data-home-message]").forEach(renderHomeMessage);
}

export function homeText(language, source, values = {}, deepLCopy = mobileCopy) {
  if (typeof source !== "string") return source;
  const key = source.trim();
  if (key === heroTaglineSource) {
    return Object.hasOwn(heroTaglines, language) ? source.replace(key, () => heroTaglines[language]) : source;
  }
  const translated = deepLCopy && Object.hasOwn(deepLCopy, key) ? deepLCopy[key] : phrases.get(key)?.[columns[language]];
  const text = translated === undefined ? source : source.replace(key, () => translated);
  return text.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
}

export function homeMessage(language, message, deepLCopy = null) {
  if (message && typeof message === "object") {
    const values = Object.fromEntries(Object.entries(message.values ?? {}).map(([key, value]) => [key, homeText(language, value, {}, deepLCopy)]));
    return homeText(language, message.source, values, deepLCopy);
  }
  if (typeof message !== "string" || !message) return message;
  const requestStatus = message.match(/^Request failed \((\d+)\)$/);
  if (requestStatus) return homeText(language, "Request failed ({status})", { status: requestStatus[1] }, deepLCopy);
  const direct = homeText(language, message, {}, deepLCopy);
  if (direct !== message || phrases.has(message.trim())) return direct;
  const prefixEnd = message.indexOf(": ");
  if (prefixEnd < 0) return message;
  const prefix = message.slice(0, prefixEnd + 2);
  return homeText(language, prefix, {}, deepLCopy) + homeMessage(language, message.slice(prefixEnd + 2), deepLCopy);
}

export function formatSavedDate(record, language) {
  const label = record.value.createdLabel;
  if (language === "ko" || typeof label !== "string") return label;
  const koreanDate = label.match(/^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(오전|오후)\s*(\d{1,2}):(\d{2}):(\d{2})$/);
  if (!koreanDate) return label;
  const [, year, month, day, period, hour, minute, second] = koreanDate;
  const hours = Number(hour) % 12 + (period === "오후" ? 12 : 0);
  return new Date(Number(year), Number(month) - 1, Number(day), hours, Number(minute), Number(second)).toLocaleString(language);
}

const boundMessages = new WeakMap();

function renderHomeMessage(element) {
  const message = boundMessages.get(element);
  if (!message) return;
  const { source, values, attribute } = message;
  const localized = homeText(document.documentElement.lang, source, values);
  if (attribute) element.setAttribute(attribute, localized);
  else element.textContent = localized;
}

export function bindHomeMessage(element, source, values, attribute) {
  if (!element) return;
  boundMessages.set(element, { source, values, attribute });
  element.setAttribute("data-home-message", "");
  renderHomeMessage(element);
}

export function homeCopy(language, source, deepLCopy = null) {
  if (language === "ko") return source;
  if (Array.isArray(source)) return source.map((item) => homeCopy(language, item, deepLCopy));
  if (source && typeof source === "object") {
    return Object.fromEntries(Object.entries(source).map(([key, value]) => [key, key === "name" ? value : homeCopy(language, value, deepLCopy)]));
  }
  return homeText(language, source, {}, deepLCopy);
}
