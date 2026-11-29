import { copyCatalog } from "../site-language.mjs";

export const studioText = copyCatalog(`
Create video and still images with Kling in ImaginiaAI Studio.|ImaginiaAI 스튜디오에서 Kling으로 영상과 이미지를 만들어 보세요.|ImaginiaAIスタジオでKlingを使って動画や静止画を作成できます。|在 ImaginiaAI 工作室使用 Kling 制作视频和静态图片。|Créez des vidéos et des images fixes avec Kling dans ImaginiaAI Studio.
Return to original studio|기존 스튜디오로 돌아가기|元のスタジオに戻る|返回原工作室|Retour au studio d’origine
ImaginiaAI / Creation tools|ImaginiaAI / 제작 도구|ImaginiaAI / 制作ツール|ImaginiaAI / 创作工具|ImaginiaAI / Outils de création
Make a film from a prompt or keyframes, edit a source clip, or create a high-resolution still.|프롬프트나 키프레임으로 영상을 만들거나, 원본 영상 편집과 고해상도 이미지 제작을 해 보세요.|プロンプトやキーフレームから動画を作成したり、元の動画を編集したり、高解像度の静止画を作成したりできます。|通过提示词或关键帧制作视频，也可编辑原始片段或创建高分辨率静态图。|Créez un film à partir d’un prompt ou d’images clés, montez un clip source ou créez une image fixe en haute résolution.
Checking studio connection…|스튜디오 연결 확인 중…|スタジオの接続を確認中…|正在检查工作室连接……|Vérification de la connexion au studio…
Open admin sign-in ↗|관리자 로그인 열기 ↗|管理者ログインを開く ↗|打开管理员登录 ↗|Ouvrir la connexion administrateur ↗
Choose a model|모델 선택|モデルを選ぶ|选择模型|Choisir un modèle
Direct the result|제작 설정|制作設定|设置创作参数|Paramétrer le résultat
Prompt|프롬프트|プロンプト|提示词|Prompt
Resolution|해상도|解像度|分辨率|Résolution
Aspect ratio|화면 비율|アスペクト比|宽高比|Format d’image
Duration (seconds)|길이(초)|長さ（秒）|时长（秒）|Durée (secondes)
10-bit HDR|10비트 HDR|10ビットHDR|10 位 HDR|HDR 10 bits
Native audio|기본 오디오|ネイティブ音声|原生音频|Audio natif
Multi-shot|멀티 쇼트|マルチショット|多镜头|Plans multiples
Input media|입력 미디어|入力メディア|输入媒体|Médias d’entrée
Optional|선택 사항|任意|可选|Facultatif
First frame|첫 프레임|最初のフレーム|首帧|Première image
Middle frames|중간 프레임|中間フレーム|中间帧|Images intermédiaires
Last frame|마지막 프레임|最後のフレーム|尾帧|Dernière image
Reference images|참고 이미지|参考画像|参考图片|Images de référence
Kling Element IDs|Kling 요소 ID|Kling要素ID|Kling 元素 ID|Identifiants d’éléments Kling
Comma-separated IDs from Kling|Kling ID를 쉼표로 구분해 입력하세요|KlingのIDをカンマで区切って入力|输入以逗号分隔的 Kling ID|Identifiants Kling séparés par des virgules
Source video URL|원본 영상 URL|元動画のURL|源视频 URL|URL de la vidéo source
Use a publicly accessible HTTPS MP4 or MOV, 3–20 seconds. By default, edits follow the source framing and duration.|공개 HTTPS 주소의 3~20초 MP4 또는 MOV를 사용하세요. 기본적으로 원본 구도와 길이를 유지합니다.|公開HTTPS URLの3〜20秒のMP4またはMOVを使用します。既定では元の構図と長さを維持します。|请使用可公开访问的 HTTPS MP4 或 MOV 文件，时长 3–20 秒。默认保留原视频的构图和时长。|Utilisez un MP4 ou MOV public en HTTPS, de 3 à 20 secondes. Le montage suit par défaut le cadrage et la durée de la source.
JPEG or PNG, 2 MB combined. Use images at least 300 px on each side.|JPEG 또는 PNG를 총 2MB까지 올릴 수 있어요. 가로·세로 모두 300px 이상이어야 합니다.|JPEGまたはPNG、合計2MBまで。縦横ともに300ピクセル以上の画像を使用します。|支持 JPEG 或 PNG，总大小不超过 2 MB。图片长宽均至少 300 像素。|JPEG ou PNG, 2 Mo au total. Utilisez des images d’au moins 300 px de chaque côté.
Checking availability…|사용 가능 여부 확인 중…|利用可否を確認中…|正在检查可用性……|Vérification de la disponibilité…
03 / Output|03 / 출력|03 / 出力|03 / 输出|03 / Sortie
Result|결과|結果|结果|Résultat
Your task status and output appear here.|작업 상태와 결과가 여기에 표시됩니다.|タスクの状態と結果がここに表示されます。|任务状态和输出会显示在这里。|L’état de la tâche et son résultat apparaissent ici.
Check status again|상태 다시 확인|状態を再確認|再次检查状态|Vérifier à nouveau l’état
True-to-life video with up to 30 seconds per clip, 10-bit HDR, and precise control over first, middle, and last keyframes.|클립당 최대 30초의 사실적인 영상, 10비트 HDR, 처음·중간·마지막 키프레임을 정밀하게 제어할 수 있어요.|1クリップ最長30秒のリアルな動画、10ビットHDR、最初・中間・最後のキーフレームの精密な制御に対応します。|每个片段最长 30 秒，支持 10 位 HDR，并可精确控制首帧、中间关键帧和尾帧。|Vidéo réaliste jusqu’à 30 secondes par clip, HDR 10 bits et contrôle précis des images clés initiales, intermédiaires et finales.
Generate more while spending less. Use Omni Reference or edit a source clip, with multilingual output for faster iteration.|비용을 줄이면서 더 많이 생성하세요. Omni Reference나 원본 영상 편집, 다국어 결과로 빠르게 작업할 수 있어요.|低コストでより多く生成できます。Omni Reference、元動画の編集、多言語出力で試作をすばやく進められます。|以更低成本生成更多内容。支持 Omni Reference、源片段编辑和多语言输出，加快迭代。|Générez davantage à moindre coût. Utilisez Omni Reference, modifiez un clip source et profitez d’une sortie multilingue pour itérer plus vite.
Synchronized audio and video with multi-shot storytelling and an optional starting image.|영상과 음성을 동기화하고, 여러 장면을 잇거나 시작 이미지를 선택할 수 있어요.|映像と音声を同期し、マルチショットの構成や開始画像の指定に対応します。|同步音视频，支持多镜头叙事和可选首图。|Son et vidéo synchronisés, narration en plusieurs plans et image de départ facultative.
Use reference images and Kling Elements to keep subjects consistent across shots, with synchronized audio and precise prompt following.|참고 이미지와 Kling 요소로 컷마다 피사체를 유지하고, 음성 동기화와 정확한 프롬프트 적용을 지원해요.|参考画像とKling要素でカット間の被写体を維持し、音声同期と正確なプロンプト反映に対応します。|使用参考图片和 Kling 元素保持跨镜头主体一致，同步音频并准确遵循提示词。|Utilisez des images de référence et des éléments Kling pour garder les sujets cohérents d’un plan à l’autre, avec un son synchronisé et un suivi précis du prompt.
Create detailed stills with improved realism, text rendering, and consistency, up to native 8K Ultra HD.|더 사실적인 묘사, 선명한 글자, 일관된 표현으로 최대 네이티브 8K Ultra HD 이미지를 제작할 수 있어요.|リアリティ、文字描画、一貫性が向上した精細な静止画を、最大ネイティブ8K Ultra HDで作成できます。|制作更逼真、文字渲染更清晰且一致性更高的静态图，最高原生 8K 超高清。|Créez des images fixes détaillées et plus réalistes, avec un meilleur rendu du texte et une cohérence accrue, jusqu’à la 8K Ultra HD native.
30 sec · 4K HDR|30초 · 4K HDR|30秒 · 4K HDR|30 秒 · 4K HDR|30 s · 4K HDR
Fast iteration|빠른 반복 작업|すばやい試作|快速迭代|Itération rapide
Element reference|요소 참조|要素参照|元素参考|Références d’éléments
8K stills|8K 이미지|8K静止画|8K 静态图|Images fixes 8K
For a storyboard, try “shot 1, 2, Wide establishing shot; shot 2, 3, Close-up of the subject;” Match the total to the duration.|스토리보드는 “shot 1, 2, 넓은 도입 화면; shot 2, 3, 피사체 클로즈업;”처럼 적으세요. 전체 길이를 영상 길이와 맞춰 주세요.|絵コンテは「shot 1, 2, 広い導入ショット; shot 2, 3, 被写体のクローズアップ;」のように書き、合計を動画の長さと合わせてください。|分镜可写成“shot 1, 2, 广角开场镜头; shot 2, 3, 主体特写;”。各镜头时长之和应等于视频总时长。|Pour un storyboard, essayez « shot 1, 2, Plan d’ensemble; shot 2, 3, Gros plan du sujet; ». Faites coïncider le total avec la durée.
Describe the result you want. For references or edits, name the inputs using the @ labels below.|원하는 결과를 설명하세요. 참고 자료나 편집에 사용할 입력은 아래의 @ 이름으로 지정하세요.|希望する結果を説明してください。参考素材や編集対象は下の@ラベルで指定します。|描述你想要的结果。使用下方的 @ 标签指定参考或编辑素材。|Décrivez le résultat souhaité. Pour les références ou le montage, désignez les médias avec les libellés @ ci-dessous.
A museum poster with the title ‘Night Garden’…|‘밤의 정원’이라는 제목의 미술관 포스터…|「夜の庭」という題名の美術館ポスター…|标题为“夜之花园”的博物馆海报……|Une affiche de musée intitulée « Jardin nocturne »…
A slow tracking shot through a rain-soaked garden…|비에 젖은 정원을 천천히 따라가는 카메라…|雨に濡れた庭をゆっくり移動するトラッキングショット…|一个穿过雨后花园的缓慢跟拍镜头……|Un lent travelling dans un jardin détrempé par la pluie…
Auto|자동|自動|自动|Automatique
Demo mode · {reason} Preview settings only.|데모 모드 · {reason} 설정 미리보기만 가능해요.|デモモード · {reason} 設定のプレビューのみ可能です。|演示模式 · {reason} 仅可预览设置。|Mode démo · {reason} Seul l’aperçu des réglages est disponible.
FAL_KEY is empty.|fal.ai 연결이 설정되지 않았어요.|fal.aiへの接続が設定されていません。|fal.ai 连接尚未配置。|La connexion à fal.ai n’est pas configurée.
Live mode · Generation uses your fal.ai credits.|실시간 모드 · 생성 시 fal.ai 크레딧이 사용됩니다.|ライブモード · 生成にはfal.aiのクレジットを使用します。|实时模式 · 生成会使用你的 fal.ai 积分。|Mode réel · La génération utilise vos crédits fal.ai.
Live generation requires an ImaginiaAI admin session.|실시간 생성에는 ImaginiaAI 관리자 로그인이 필요합니다.|ライブ生成にはImaginiaAIの管理者ログインが必要です。|实时生成需要 ImaginiaAI 管理员登录。|La génération réelle nécessite une session administrateur ImaginiaAI.
Preview request|요청 미리보기|リクエストをプレビュー|预览请求|Prévisualiser la demande
Generate with Kling|Kling으로 생성|Klingで生成|使用 Kling 生成|Générer avec Kling
Studio connection unavailable. Refresh to retry.|스튜디오에 연결할 수 없어요. 새로고침해 다시 시도하세요.|スタジオに接続できません。再読み込みしてお試しください。|无法连接工作室，请刷新后重试。|Connexion au studio indisponible. Actualisez pour réessayer.
Studio unavailable|스튜디오 사용 불가|スタジオを利用できません|工作室不可用|Studio indisponible
The studio could not be reached. Try again later.|스튜디오에 연결할 수 없어요. 잠시 후 다시 시도하세요.|スタジオに接続できませんでした。時間をおいてお試しください。|无法连接工作室，请稍后重试。|Impossible de joindre le studio. Réessayez plus tard.
An image could not be read. Select it again.|이미지를 읽을 수 없어요. 다시 선택하세요.|画像を読み込めませんでした。選び直してください。|无法读取图片，请重新选择。|Impossible de lire une image. Sélectionnez-la à nouveau.
Image inputs must total 2 MB or less.|입력 이미지의 총 크기는 2MB 이하여야 해요.|入力画像は合計2MB以下にしてください。|输入图片总大小不能超过 2 MB。|Les images d’entrée ne doivent pas dépasser 2 Mo au total.
Use up to {count} middle frames, reference images, or Kling Elements per field.|각 입력란에 중간 프레임, 참고 이미지, Kling 요소를 {count}개까지 사용하세요.|各項目の中間フレーム、参考画像、Kling要素は最大{count}個です。|每个字段最多使用 {count} 个中间帧、参考图片或 Kling 元素。|Utilisez au plus {count} images intermédiaires, images de référence ou éléments Kling par champ.
Add a first frame before adding middle or last frames.|중간 또는 마지막 프레임을 추가하기 전에 첫 프레임을 넣어 주세요.|中間や最後のフレームを追加する前に、最初のフレームを設定してください。|添加中间帧或尾帧前，请先添加首帧。|Ajoutez une première image avant les images intermédiaires ou la dernière image.
{count} sec|{count}초|{count}秒|{count} 秒|{count} s
{count} media input|입력 미디어 {count}개|入力メディア{count}件|{count} 个输入媒体|{count} média d’entrée
{count} media inputs|입력 미디어 {count}개|入力メディア{count}件|{count} 个输入媒体|{count} médias d’entrée
Demo request validated. No image or video was generated.|데모 요청을 확인했어요. 영상이나 이미지는 생성하지 않았습니다.|デモリクエストを確認しました。画像や動画は生成されていません。|演示请求已验证，未生成图片或视频。|Demande de démonstration validée. Aucune image ni vidéo n’a été générée.
Kling-generated still|Kling에서 생성한 이미지|Klingで生成した静止画|Kling 生成的静态图|Image fixe générée par Kling
Open video ↗|영상 열기 ↗|動画を開く ↗|打开视频 ↗|Ouvrir la vidéo ↗
Open image ↗|이미지 열기 ↗|画像を開く ↗|打开图片 ↗|Ouvrir l’image ↗
Generation complete. Open the result to save a copy.|생성이 완료됐어요. 결과를 열어 복사본을 저장하세요.|生成が完了しました。結果を開いてコピーを保存できます。|生成完成，请打开结果以保存副本。|Génération terminée. Ouvrez le résultat pour en enregistrer une copie.
Kling completed the job but did not return a media preview.|Kling이 작업을 완료했지만 미디어 미리보기를 반환하지 않았어요.|Klingは処理を完了しましたが、メディアのプレビューを返しませんでした。|Kling 已完成任务，但未返回媒体预览。|Kling a terminé la tâche sans renvoyer d’aperçu du média.
Kling could not generate this result. Review the prompt or inputs and try again.|Kling이 결과를 생성하지 못했어요. 프롬프트나 입력을 확인한 뒤 다시 시도하세요.|Klingで生成できませんでした。プロンプトや入力を確認して再試行してください。|Kling 无法生成结果，请检查提示词或输入后重试。|Kling n’a pas pu générer le résultat. Vérifiez le prompt et les entrées, puis réessayez.
Queued with Kling…|Kling에서 대기 중…|Klingのキューで待機中…|正在 Kling 中排队……|En attente chez Kling…
Kling is generating your result…|Kling에서 결과를 생성 중…|Klingで生成中…|Kling 正在生成结果……|Kling génère votre résultat…
Still waiting on Kling. You can check this task again without starting a new one.|아직 Kling을 기다리고 있어요. 새로 시작하지 않고 현재 작업 상태를 다시 확인할 수 있습니다.|Klingの応答を待っています。新規作成せずにこのタスクの状態を再確認できます。|仍在等待 Kling。无需启动新任务即可重新检查此任务。|Toujours en attente de Kling. Vous pouvez revérifier cette tâche sans en lancer une autre.
Validating demo settings…|데모 설정 확인 중…|デモ設定を確認中…|正在验证演示设置……|Validation des réglages de démonstration…
Submitting your request to Kling…|Kling에 요청을 보내는 중…|Klingにリクエストを送信中…|正在向 Kling 提交请求……|Envoi de la demande à Kling…
Queued with Kling. Keep this tab open to see the result.|Kling에 요청을 등록했어요. 결과를 보려면 이 탭을 열어 두세요.|Klingのキューに登録しました。結果を見るにはこのタブを開いたままにしてください。|已在 Kling 中排队，请保持此标签页打开以查看结果。|La demande est en attente chez Kling. Laissez cet onglet ouvert pour voir le résultat.
Select a supported Kling model.|지원되는 Kling 모델을 선택하세요.|対応するKlingモデルを選んでください。|请选择受支持的 Kling 模型。|Sélectionnez un modèle Kling compatible.
Enter a prompt of 1–2,500 characters.|프롬프트를 1~2,500자로 입력하세요.|プロンプトを1〜2,500文字で入力してください。|请输入 1–2,500 字符的提示词。|Saisissez un prompt de 1 à 2 500 caractères.
Select a resolution and aspect ratio supported by the model.|모델이 지원하는 해상도와 화면 비율을 선택하세요.|モデルが対応する解像度とアスペクト比を選んでください。|请选择模型支持的分辨率和宽高比。|Choisissez une résolution et un format compatibles avec le modèle.
Check that the selected model supports these inputs. Source video links must use HTTPS.|선택한 모델이 이 입력을 지원하는지 확인하세요. 원본 영상 링크는 HTTPS여야 합니다.|選択したモデルがこれらの入力に対応しているか確認してください。動画リンクにはHTTPSが必要です。|请确认所选模型支持这些输入。源视频链接必须使用 HTTPS。|Vérifiez que le modèle accepte ces entrées. Les liens vidéo source doivent utiliser HTTPS.
Choose a duration from 3 to {count} seconds.|3~{count}초 사이의 길이를 선택하세요.|長さは3〜{count}秒から選んでください。|请选择 3 到 {count} 秒的时长。|Choisissez une durée de 3 à {count} secondes.
HDR requires Kling 4.0 at 1080p or 4K.|HDR은 Kling 4.0의 1080p 또는 4K에서 지원돼요.|HDRにはKling 4.0の1080pまたは4Kが必要です。|HDR 需要使用 1080p 或 4K 的 Kling 4.0。|Le HDR nécessite Kling 4.0 en 1080p ou en 4K.
Use JPEG or PNG files for image inputs.|이미지는 JPEG 또는 PNG를 사용하세요.|入力画像にはJPEGまたはPNGを使ってください。|请使用 JPEG 或 PNG 图片。|Utilisez des images au format JPEG ou PNG.
Enter valid Kling Element IDs.|올바른 Kling 요소 ID를 입력하세요.|有効なKling要素IDを入力してください。|请输入有效的 Kling 元素 ID。|Saisissez des identifiants d’éléments Kling valides.
fal.ai does not accept Kling Element IDs. Upload reference images instead.|fal.ai에서는 Kling 요소 ID를 사용할 수 없어요. 참고 이미지를 업로드하세요.|fal.aiはKling要素IDに対応していません。代わりに参考画像をアップロードしてください。|fal.ai 不接受 Kling 元素 ID，请改为上传参考图片。|fal.ai n’accepte pas les identifiants d’éléments Kling. Importez des images de référence à la place.
Use sequential shot numbers and a duration and description for each shot.|컷 번호를 순서대로 매기고 각 컷의 길이와 설명을 적어 주세요.|ショット番号を順番に付け、それぞれに長さと説明を入力してください。|请按顺序为镜头编号，并为每个镜头填写时长和描述。|Numérotez les plans dans l’ordre et indiquez leur durée et leur description.
Use up to six shots and match their total duration to the video duration.|컷은 최대 6개까지 사용하고, 합계 길이를 영상 길이와 맞춰 주세요.|ショットは最大6つです。合計の長さを動画の長さと合わせてください。|最多使用六个镜头，并确保总时长与视频时长一致。|Utilisez au plus six plans et faites coïncider leur durée totale avec celle de la vidéo.
Unlock Admin on the homepage to use live Kling generation.|Kling 실시간 생성을 사용하려면 홈페이지에서 관리자 모드를 여세요.|Klingのライブ生成を使うには、ホームページで管理者モードを解除してください。|要使用 Kling 实时生成，请在首页解锁管理员模式。|Déverrouillez le mode administrateur sur la page d’accueil pour utiliser Kling en direct.
Live generation is now available. Refresh to continue.|이제 실시간 생성이 가능해요. 계속하려면 새로고침하세요.|ライブ生成が利用可能になりました。続けるには再読み込みしてください。|实时生成现已可用，请刷新后继续。|La génération réelle est maintenant disponible. Actualisez pour continuer.
fal.ai could not be reached. Try again later.|fal.ai에 연결할 수 없어요. 잠시 후 다시 시도하세요.|fal.aiに接続できませんでした。しばらくしてからお試しください。|无法连接 fal.ai，请稍后重试。|Impossible de joindre fal.ai. Réessayez plus tard.
fal.ai could not complete this request. Try again later.|fal.ai가 요청을 완료하지 못했어요. 잠시 후 다시 시도하세요.|fal.aiがリクエストを完了できませんでした。しばらくしてからお試しください。|fal.ai 无法完成请求，请稍后重试。|fal.ai n’a pas pu traiter cette demande. Réessayez plus tard.
Enter a valid live task ID.|올바른 실시간 작업 ID를 입력하세요.|有効なライブタスクIDを入力してください。|请输入有效的实时任务 ID。|Saisissez un identifiant de tâche réelle valide.
fal.ai returned an unknown task status.|fal.ai가 알 수 없는 작업 상태를 반환했어요.|fal.aiから不明なタスク状態が返されました。|fal.ai 返回未知的任务状态。|fal.ai a renvoyé un état de tâche inconnu.
fal.ai did not return a task ID.|fal.ai가 작업 ID를 반환하지 않았어요.|fal.aiからタスクIDが返されませんでした。|fal.ai 未返回任务 ID。|fal.ai n’a pas renvoyé d’identifiant de tâche.
Method not allowed.|이 요청 방식은 사용할 수 없어요.|このリクエスト方法は使えません。|不允许使用此请求方法。|Méthode non autorisée.
Send a JSON request.|JSON 요청을 보내 주세요.|JSONリクエストを送信してください。|请发送 JSON 请求。|Envoyez une requête JSON.
Send a valid JSON request.|올바른 JSON 요청을 보내 주세요.|有効なJSONリクエストを送信してください。|请发送有效的 JSON 请求。|Envoyez une requête JSON valide.
`, "en");
