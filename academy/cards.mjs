export const quickLinks = [
  { title: '사진 1장으로 영상 만들기', icon: 'image', guide: 'photo-to-video' },
  { title: '영화 같은 영상 만들기', icon: 'clapper', guide: 'cinematic-video' },
  { title: '광고 영상 만들기', icon: 'megaphone', guide: 'ad-video' },
];

export const features = [
  { id: 'feature-character', title: '얼굴 안 바뀌게 만들기', description: '사진 얼굴 그대로 영상 만들기', image: '/academy/media/portrait.webp', position: '50% 34%', label: 'CHARACTER', href: '/academy/lessons/#lesson-7' },
  { id: 'feature-seedance', title: 'Seedance 2.5', description: '30초 영상, 프레임 편집', image: '/academy/media/city.webp', label: 'VIDEO', guide: 'seedance' },
  { id: 'feature-background', title: '배경 바꾸기', description: '영상 배경만 바꾸기', image: '/academy/media/room.webp', position: '50% 56%', label: 'EDITING', guide: 'replace-background' },
];

export const tools = [
  { id: 'tool-smart-shot', title: 'Smart Shot', description: '스토리보드 + 영화 영상', icon: 'clapper', tone: 'lilac', guide: 'smart-shot' },
  { id: 'tool-resize', title: 'Resize Video', description: '영상 비율 바꾸기 (16:9, 세로)', icon: 'resize', tone: 'lime', guide: 'resize-video' },
  { id: 'tool-dub', title: 'Dub Video', description: '24개 언어로 더빙', icon: 'wave', tone: 'peach', guide: 'dub-video' },
  { id: 'tool-background', title: 'Replace Background', description: '배경 바꾸기', icon: 'layers', tone: 'sky', guide: 'replace-background' },
  { id: 'tool-relight', title: 'Relight Video', description: '빛 바꾸기', icon: 'sun', tone: 'gold', guide: 'relight-video' },
  { id: 'tool-lip-sync', title: 'Lip-Sync', description: '입 모양 맞추기', icon: 'lips', tone: 'rose', guide: 'lip-sync' },
];

export const inspirationCategories = [
  {
    id: 'marketing', title: '마케팅 및 광고', pageStarts: [0, 7, 15], cards: [
      { id: 'inspiration-product-ad', title: '제품 하나로 만드는 광고', description: '첫 컷부터 제품에 시선을 모으는 3컷 광고.', image: '/academy/media/sneaker.webp', ratio: '16:9', minutes: 12, guide: 'ad-video' },
      { id: 'inspiration-product-reel', title: '세로형 제품 릴스', description: '가로 영상을 세로 화면에 다시 담아 보세요.', image: '/academy/media/bottle.webp', ratio: '9:16', minutes: 6, guide: 'resize-video' },
      { id: 'inspiration-brand-film', title: '한 장으로 만드는 브랜드 필름', description: '사진에 움직임을 더해 첫 영상 만들기.', image: '/academy/media/coffee.webp', ratio: '16:9', minutes: 8, guide: 'photo-to-video' },
      { id: 'inspiration-product-background', title: '제품 뒤의 공간 바꾸기', description: '제품은 그대로, 배경만 새롭게.', image: '/academy/media/room.webp', ratio: '9:16', minutes: 7, guide: 'replace-background' },
      { id: 'inspiration-lighting', title: '빛으로 분위기 만들기', description: '조명으로 제품의 질감을 살려 보세요.', image: '/academy/media/camera.webp', ratio: '16:9', minutes: 7, guide: 'relight-video' },
      { id: 'inspiration-global-video', title: '해외 고객에게 닿는 영상', description: '현지 언어에 맞는 목소리와 자막 고르기.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 8, guide: 'dub-video' },
      { id: 'inspiration-brand-character', title: '말하는 브랜드 캐릭터', description: '짧은 대사를 입 모양과 맞춰 보세요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 7, guide: 'lip-sync' },
      { id: 'inspiration-coffee-launch', title: '아침을 여는 커피 광고', description: '따뜻한 증기와 잔에 닿는 빛으로 첫 모금을 상상하게 해요.', image: '/academy/media/coffee.webp', ratio: '16:9', minutes: 9, guide: 'ad-video' },
      { id: 'inspiration-sneaker-motion', title: '스니커즈의 첫 발걸음', description: '발의 움직임을 따라가며 신발의 실루엣을 보여 주세요.', image: '/academy/media/sneaker.webp', ratio: '9:16', minutes: 8, guide: 'cinematic-video' },
      { id: 'inspiration-skincare-texture', title: '빛으로 보여 주는 스킨케어', description: '병의 반사광을 바꿔 제품의 질감을 강조해요.', image: '/academy/media/bottle.webp', ratio: '9:16', minutes: 7, guide: 'relight-video' },
      { id: 'inspiration-unboxing', title: '열기 전부터 궁금한 언박싱', description: '겉모습, 개봉, 제품 공개를 세 컷에 담아 보세요.', image: '/academy/media/camera.webp', ratio: '16:9', minutes: 12, guide: 'smart-shot' },
      { id: 'inspiration-cafe-opening', title: '동네 카페 오픈 소식', description: '매장 사진에 움직임을 더해 짧은 초대 영상을 만들어요.', image: '/academy/media/room.webp', ratio: '9:16', minutes: 8, guide: 'photo-to-video' },
      { id: 'inspiration-travel-teaser', title: '한 컷으로 떠나는 여행', description: '풍경에서 여행지의 이름으로 이어지는 티저를 만들어요.', image: '/academy/media/coast.webp', ratio: '16:9', minutes: 10, guide: 'ad-video' },
      { id: 'inspiration-founder-hello', title: '대표의 짧은 첫인사', description: '한 문장의 인사말을 자연스러운 표정과 입 모양에 맞춰요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 7, guide: 'lip-sync' },
      { id: 'inspiration-camera-detail', title: '카메라 디테일 한 바퀴', description: '렌즈와 다이얼을 천천히 훑으며 제품의 특징을 보여 주세요.', image: '/academy/media/camera.webp', ratio: '16:9', minutes: 10, guide: 'cinematic-video' },
      { id: 'inspiration-bottle-color', title: '제품 하나, 배경 세 가지', description: '같은 제품을 세 가지 배경에 놓고 분위기를 비교해요.', image: '/academy/media/bottle.webp', ratio: '16:9', minutes: 7, guide: 'replace-background' },
      { id: 'inspiration-fashion-loop', title: '반복해서 보고 싶은 패션 릴스', description: '첫 발걸음과 마지막 포즈를 연결해 매끄러운 루프를 만들어요.', image: '/academy/media/sneaker.webp', ratio: '9:16', minutes: 9, guide: 'seedance' },
      { id: 'inspiration-interior-daylight', title: '햇빛이 달라지는 공간 광고', description: '같은 공간을 아침과 오후의 빛으로 연출해요.', image: '/academy/media/room.webp', ratio: '16:9', minutes: 8, guide: 'relight-video' },
      { id: 'inspiration-outdoor-gear', title: '숲길에서 보여 주는 아웃도어 제품', description: '풍경, 사용 장면, 제품 클로즈업을 한 흐름으로 묶어요.', image: '/academy/media/forest.webp', ratio: '16:9', minutes: 12, guide: 'ad-video' },
      { id: 'inspiration-store-story', title: '도시 매장의 하루', description: '가게가 열리는 순간부터 저녁 거리까지 짧게 연결해요.', image: '/academy/media/city.webp', ratio: '9:16', minutes: 10, guide: 'smart-shot' },
      { id: 'inspiration-menu-reel', title: '메뉴 하나를 담은 세로 영상', description: '세로 화면 중앙에 음식과 메뉴 이름이 들어오게 구성해요.', image: '/academy/media/coffee.webp', ratio: '9:16', minutes: 6, guide: 'resize-video' },
      { id: 'inspiration-local-voiceover', title: '나라별로 바꾸는 광고 내레이션', description: '같은 편집에 여러 언어의 목소리를 입혀 비교해요.', image: '/academy/media/camera.webp', ratio: '16:9', minutes: 8, guide: 'dub-video' },
      { id: 'inspiration-summer-promo', title: '바닷바람을 담은 여름 캠페인', description: '잔잔한 풍경과 짧은 문구를 조합해 계절감을 살려요.', image: '/academy/media/coast.webp', ratio: '16:9', minutes: 9, guide: 'ad-video' },
    ],
  },
  {
    id: 'film', title: '영화 & 스토리', pageStarts: [0, 8, 15], cards: [
      { id: 'inspiration-night-city', title: '밤의 도시를 영화처럼', description: '구도와 빛으로 장면의 분위기 만들기.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 10, guide: 'cinematic-video' },
      { id: 'inspiration-same-character', title: '장면이 바뀌어도 같은 인물', description: '시점이 달라져도 얼굴을 유지하는 연습.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 15, href: '/academy/lessons/#lesson-7' },
      { id: 'inspiration-storyboard', title: '세 컷으로 들려주는 이야기', description: '시작, 전환, 결말을 스토리보드에 담기.', image: '/academy/media/forest.webp', ratio: '16:9', minutes: 9, guide: 'smart-shot' },
      { id: 'inspiration-highway', title: '고속도로 위의 재난 영화', description: '평온한 장면에서 긴장감을 쌓아 보세요.', image: '/academy/media/hills.webp', ratio: '16:9', minutes: 14, href: '/academy/lessons/#lesson-4' },
      { id: 'inspiration-robot', title: '로봇의 한 장면', description: '동작이 또렷이 보이는 액션 컷 만들기.', image: '/hero-media/robot-battle.webp', videoUrl: '/hero-media/robot-battle.mp4', ratio: '9:16', minutes: 13, href: '/academy/lessons/#lesson-6' },
      { id: 'inspiration-beach', title: '해변에서 시작되는 이야기', description: '짧은 클립을 연결해 30초 장면 구성하기.', image: '/academy/media/coast.webp', ratio: '16:9', minutes: 10, guide: 'seedance' },
      { id: 'inspiration-cherry-blossom', title: '벚꽃 소녀', description: '꽃잎의 움직임과 인물의 시선으로 봄날의 장면을 그려요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 10, guide: 'photo-to-video' },
      { id: 'inspiration-pixar-kids', title: '픽사 아이들', description: '아이들의 표정과 반응을 세 컷에 담아 이야기를 전해요.', image: '/academy/media/room.webp', ratio: '16:9', minutes: 15, guide: 'smart-shot' },
      { id: 'inspiration-forest-mist', title: '안개가 걷히는 숲길', description: '앞뒤 나무의 움직임으로 숲의 깊이를 만들어 보세요.', image: '/academy/media/forest.webp', ratio: '16:9', minutes: 10, guide: 'cinematic-video' },
      { id: 'inspiration-window-goodbye', title: '창가에서 건네는 작별 인사', description: '같은 인물의 시선과 표정으로 말 없는 작별을 표현해요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 15, href: '/academy/lessons/#lesson-7' },
      { id: 'inspiration-room-memory', title: '텅 빈 방에 남은 기억', description: '인물은 그대로 두고 공간만 바꿔 현재와 과거를 오가요.', image: '/academy/media/room.webp', ratio: '16:9', minutes: 9, guide: 'replace-background' },
      { id: 'inspiration-road-trip', title: '아무도 모르는 곳으로', description: '도로, 언덕, 도착 장면으로 짧은 여정의 리듬을 만들어요.', image: '/academy/media/hills.webp', ratio: '16:9', minutes: 12, guide: 'smart-shot' },
      { id: 'inspiration-coastal-figure', title: '파도 앞에 선 사람', description: '세로 구도로 인물과 수평선을 한 화면에 담아 보세요.', image: '/academy/media/coast.webp', ratio: '9:16', minutes: 7, guide: 'resize-video' },
      { id: 'inspiration-last-train', title: '막차가 지나간 뒤', description: '도시의 빛이 하나씩 사라지는 밤 장면을 연출해요.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 8, guide: 'relight-video' },
      { id: 'inspiration-coffee-meeting', title: '두 잔의 커피, 한 번의 만남', description: '소품에서 인물의 반응으로 이어지는 시선의 흐름을 만들어요.', image: '/academy/media/coffee.webp', ratio: '16:9', minutes: 9, guide: 'smart-shot' },
      { id: 'inspiration-lighthouse-letter', title: '바다 끝에서 온 편지', description: '바닷가 풍경에 편지를 읽는 목소리를 더해요.', image: '/academy/media/coast.webp', ratio: '16:9', minutes: 8, guide: 'dub-video' },
      { id: 'inspiration-found-footage', title: '오래된 카메라 속 단서', description: '카메라의 시점과 인물의 반응을 교차해 긴장감을 쌓아요.', image: '/academy/media/camera.webp', ratio: '9:16', minutes: 11, guide: 'cinematic-video' },
      { id: 'inspiration-two-times', title: '같은 얼굴, 다른 시간', description: '배경과 조명이 달라도 인물이 이어져 보이게 만들어요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 14, href: '/academy/lessons/#lesson-7' },
      { id: 'inspiration-hill-sunrise', title: '언덕 위 첫 햇살', description: '그림자가 짧아지며 하루가 시작되는 느낌을 표현해요.', image: '/academy/media/hills.webp', ratio: '16:9', minutes: 8, guide: 'relight-video' },
      { id: 'inspiration-forest-dream', title: '숲속에서 깨어난 꿈', description: '정지된 풍경에 작은 움직임을 더해 꿈의 시작을 만들어요.', image: '/academy/media/forest.webp', ratio: '16:9', minutes: 8, guide: 'photo-to-video' },
      { id: 'inspiration-apartment-call', title: '새벽에 울린 전화', description: '짧은 대사와 인물의 입 모양을 맞춰 통화 장면을 연출해요.', image: '/academy/media/room.webp', ratio: '9:16', minutes: 7, guide: 'lip-sync' },
      { id: 'inspiration-city-ending', title: '도시 위로 올라가는 엔딩', description: '거리에서 하늘로 시선을 옮기며 이야기의 마지막 컷을 잡아요.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 10, guide: 'cinematic-video' },
    ],
  },
];

export const inspirationPages = inspirationCategories[0].pageStarts.map((_, index) =>
  inspirationCategories.flatMap(({ id, cards, pageStarts }) =>
    cards.slice(pageStarts[index], pageStarts[index + 1]).map((card) => ({ ...card, category: id }))));

export const inspirationPageSize = 12;
export const academyCards = [...features, ...tools, ...inspirationPages.flat()];

export function inspirationPageForSlot(slot) {
  return inspirationPages.length + Math.ceil(slot / inspirationPageSize);
}
