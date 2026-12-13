# 아키텍처

## 시스템 구성

```mermaid
flowchart LR
    Browser["브라우저"] -- "HTML, JS" --> Web["tolelog-web<br/>nginx, 미리 렌더링한 HTML"]
    Browser -- "REST /api/v1" --> API["tolelog-api<br/>Go Fiber"]
    API --> DB[("MySQL")]
    API --> Uploads[("업로드 이미지<br/>볼륨")]
    Build["tolelog-web 빌드<br/>vite-react-ssg"] -. "sitemap.xml" .-> API
    Build -. "dist" .-> Web
```

| 저장소 | 역할 |
|---|---|
| tolelog-web(이 저장소) | 웹 프론트엔드, 공개 페이지 미리 렌더링 |
| [tolelog-api](https://github.com/tolelom/tolelog-api) | REST API, 인증, 이미지 업로드, RSS, 사이트맵 |

## 미리 렌더링

공개 페이지는 빌드 시점에 HTML로 만든다(SSG). 빌드가 tolelog-api의 `/sitemap.xml`에서 글(`/post/`), 사용자(`/user/`), 시리즈(`/series/`) 경로를 찾아 정적 라우트와 함께 렌더링한다. 브라우저는 받은 HTML을 React로 하이드레이션한다. 에디터, 설정, 임시저장 목록처럼 로그인이 필요한 화면은 미리 렌더링하지 않는다.

sitemap 주소는 `VITE_SSG_API_URL`, `VITE_API_URL`, https://api.tolelom.xyz 순서로 정한다. sitemap을 받지 못하면 정적 라우트만 만든다.

## 코드 지도

| 경로 | 책임 |
|---|---|
| `src/App.tsx` | 라우트 정의. 공개 라우트는 SSG 대상, 인증 라우트는 `PrivateRoute` |
| `src/privateRoutes.ts` | 로그인이 필요한 라우트 경로 목록. `App.tsx`와 `vite.config.ts`가 함께 쓴다 |
| `src/pages` | 화면 단위 컴포넌트(홈, 글 상세, 에디터, 시리즈, 프로필, 설정 등) |
| `src/components` | 여러 화면이 쓰는 컴포넌트와 앱 틀(내비게이션, 메타 태그, 토스트 등). 화면 하나에서만 쓰는 컴포넌트는 `editor/`, `post/`, `auth/`, `profile/`, `home/` |
| `src/context` | 인증, 테마, 토스트 상태 |
| `src/hooks` | 자동 저장, 목차, 좋아요, 시리즈 내비게이션 등 |
| `src/lib` | 도메인과 무관한 기반 코드: `api/`(API 클라이언트·캐시·서버 입력 한도), 설정 상수, 토스트 알림, 오류 보고, 날짜 형식, 주소 헬퍼 |
| `src/features` | 컴포넌트·훅이 아닌 기능별 로직: `markdown/`(파서·렌더러, highlight.js·KaTeX·DOMPurify, 이미지 줄 문법, 편집 서식 기호), `posts/`(목록·메타·요약·슬러그·태그·입력 검사), `images/`(Canvas 리사이즈·압축·업로드), `auth/`(입력 검사) |
| `src/types` | API 타입(`api.gen.ts` 생성 파일의 별칭) |
| `api-contract/swagger.json` | tolelog-api Swagger 사본(API 계약) |
| `vite.config.ts` | SSG 대상 경로 결정(sitemap 조회, 인증 라우트 제외) |
| `scripts/decode-ssg-filenames.mjs` | 미리 렌더링한 파일 이름의 퍼센트 인코딩을 풀어 한글 경로를 nginx가 찾게 한다 |
| `nginx.conf` | 정적 파일 서빙, gzip, 캐시. 보안 헤더는 운영 프록시(server-config의 Traefik)가 붙인다 |

## 지켜야 할 규칙

- 로그인이 필요한 라우트는 `src/privateRoutes.ts`의 `PRIVATE_ROUTE_PATHS`에 넣는다. `App.tsx`가 이 목록으로 `PrivateRoute` 라우트를 만들고 `vite.config.ts`가 미리 렌더링에서 뺀다. 미리 렌더링하지 않은 경로는 nginx가 홈 HTML로 대신 응답해 하이드레이션이 어긋난다.
- vite-react-ssg 0.9.x는 react-router 6의 `react-router-dom/server.js`를 불러온다. react-router 7에는 이 경로가 없어 `patches/vite-react-ssg+0.9.3.patch`가 `react-router-dom`에서 불러오게 고치고, `npm install` 때 `postinstall`(patch-package)이 적용한다. vite-react-ssg를 올리면 패치가 맞는지 빌드로 확인하고, react-router 7을 지원하면 패치를 지운다.
- `manualChunks`는 SSR 빌드의 external 모듈과 충돌해 쓰지 않는다. katex는 dynamic import로 따로 나뉜다.
- vite-react-ssg는 미리 렌더링한 페이지에서 모든 라우트에 정적 데이터 로더를 붙이는데, 하이드레이션 데이터에는 실제 로더가 있는 라우트만 들어 있다. 그대로 두면 라우터가 정적 데이터 목록을 받아 올 때까지 준비되지 않아, 하이드레이션이 어긋나고 화면이 두 번 그려진다. `src/lib/hydratingRouter.ts`가 첫 주소에 맞는 라우트 가운데 데이터가 없는 것을 `null`로 채워 라우터가 바로 준비되게 한다(`main.tsx`의 `customCreateRouter`).
- 메타 태그는 `PageMeta`(vite-react-ssg의 `Head`)로 넣는다. react-helmet-async를 직접 쓰면 미리 렌더링한 HTML의 `<head>`에 들어가지 않는다.
- `src/types/api.gen.ts`는 생성 파일이라 직접 고치지 않는다. 절차는 `CONTRIBUTING.md` 「API 계약」에 있다.
- `src/features/posts/slug.ts`의 글 경로는 tolelog-api `internal/permalink`와 같은 결과를 내야 한다.
