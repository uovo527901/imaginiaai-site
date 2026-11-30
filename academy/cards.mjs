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
    id: 'marketing', title: '마케팅 및 광고', cards: [
      { id: 'inspiration-product-ad', title: '제품 하나로 만드는 광고', description: '첫 컷부터 제품에 시선을 모으는 3컷 광고.', image: '/academy/media/sneaker.webp', ratio: '16:9', minutes: 12, guide: 'ad-video' },
      { id: 'inspiration-product-reel', title: '세로형 제품 릴스', description: '가로 영상을 세로 화면에 다시 담아 보세요.', image: '/academy/media/bottle.webp', ratio: '9:16', minutes: 6, guide: 'resize-video' },
      { id: 'inspiration-brand-film', title: '한 장으로 만드는 브랜드 필름', description: '사진에 움직임을 더해 첫 영상 만들기.', image: '/academy/media/coffee.webp', ratio: '16:9', minutes: 8, guide: 'photo-to-video' },
      { id: 'inspiration-product-background', title: '제품 뒤의 공간 바꾸기', description: '제품은 그대로, 배경만 새롭게.', image: '/academy/media/room.webp', ratio: '9:16', minutes: 7, guide: 'replace-background' },
      { id: 'inspiration-lighting', title: '빛으로 분위기 만들기', description: '조명으로 제품의 질감을 살려 보세요.', image: '/academy/media/camera.webp', ratio: '16:9', minutes: 7, guide: 'relight-video' },
      { id: 'inspiration-global-video', title: '해외 고객에게 닿는 영상', description: '현지 언어에 맞는 목소리와 자막 고르기.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 8, guide: 'dub-video' },
      { id: 'inspiration-brand-character', title: '말하는 브랜드 캐릭터', description: '짧은 대사를 입 모양과 맞춰 보세요.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 7, guide: 'lip-sync' },
    ],
  },
  {
    id: 'film', title: '영화 & 스토리', cards: [
      { id: 'inspiration-night-city', title: '밤의 도시를 영화처럼', description: '구도와 빛으로 장면의 분위기 만들기.', image: '/academy/media/city.webp', ratio: '16:9', minutes: 10, guide: 'cinematic-video' },
      { id: 'inspiration-same-character', title: '장면이 바뀌어도 같은 인물', description: '시점이 달라져도 얼굴을 유지하는 연습.', image: '/academy/media/portrait.webp', ratio: '9:16', minutes: 15, href: '/academy/lessons/#lesson-7' },
      { id: 'inspiration-storyboard', title: '세 컷으로 들려주는 이야기', description: '시작, 전환, 결말을 스토리보드에 담기.', image: '/academy/media/forest.webp', ratio: '16:9', minutes: 9, guide: 'smart-shot' },
      { id: 'inspiration-highway', title: '고속도로 위의 재난 영화', description: '평온한 장면에서 긴장감을 쌓아 보세요.', image: '/academy/media/hills.webp', ratio: '16:9', minutes: 14, href: '/academy/lessons/#lesson-4' },
      { id: 'inspiration-robot', title: '로봇의 한 장면', description: '동작이 또렷이 보이는 액션 컷 만들기.', image: '/hero-media/robot-battle.webp', ratio: '9:16', minutes: 13, href: '/academy/lessons/#lesson-6' },
      { id: 'inspiration-beach', title: '해변에서 시작되는 이야기', description: '짧은 클립을 연결해 30초 장면 구성하기.', image: '/academy/media/coast.webp', ratio: '16:9', minutes: 10, guide: 'seedance' },
      { id: 'inspiration-cherry-blossom', title: '벚꽃 소녀', minutes: 10, uploadOnly: true },
      { id: 'inspiration-pixar-kids', title: '픽사 아이들', minutes: 15, uploadOnly: true },
    ],
  },
];
