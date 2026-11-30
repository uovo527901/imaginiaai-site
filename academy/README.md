# 아카데미 카드 바꾸기

아카데미의 카드 목록은 `cards.mjs`에 있습니다. `title`은 제목, `description`은 짧은 설명, `image`는 썸네일 파일의 주소입니다. 썸네일은 `academy/media/`에 넣고 주소를 `/academy/media/파일명.webp`처럼 적으면 됩니다. 필요하면 `position`으로 이미지에서 보여 줄 부분을 조정할 수 있습니다.

영감 카드는 `inspirationCategories`에서 원하는 카테고리의 `cards`에 추가하세요. 기존 카드 한 줄을 복사한 뒤 `ratio`는 가로 `'16:9'` 또는 세로 `'9:16'`, `minutes`는 예상 학습 시간(분)으로 지정하면 됩니다. 배열에 적힌 순서대로 표시되며, 줄은 자동으로 늘어납니다.

카드의 `guide`는 `guides.mjs`에 있는 강의 이름(예: `'ad-video'`)입니다. 기존 강의로 보내려면 `guide` 대신 `href: '/academy/lessons/#lesson-1'`처럼 적으세요. 새 가이드를 만들려면 `guides.mjs`에 해당 항목을 추가하고, 제목은 `quickLinks`, `features`, `tools` 또는 해당 영감 카드에서 지정합니다. 한국어 외의 카드 문구는 `academy-copy.mjs`에 원문과 번역을 추가할 수 있습니다.

기본 예시 사진은 Unsplash에서 가져온 이미지를 로컬 WebP 파일로 최적화했습니다.
