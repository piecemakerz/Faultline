# 가설과 검증 기록

## X31 Track B 최종 `Faultline` 영상·YouTube 공개 검증·Devpost 업데이트 및 회고 재동결 — 2026-12-09

- **연결:** D31.
- **검증 대상 및 결과:**
  - **1:57 1080p 내레이션 MP4:** `faultline-demo-v0.3.0-narrated-1080p.mp4` (`117.37s`, `15,042,422 B`, SHA-256 `82199095e40c2d85602fb4634cdddbc026f42107ad36c5eaed09802db79c16b8`), FFmpeg 전체 디코딩 오류 0건, 6장면 음성-영상 싱크 `±0.01–0.06s`(초기 자막 겹침 및 Scene 2 VFR `4.7s` 드리프트 발견·수정 후 재검증), 6장면 프레임 시각 검수 통과.
  - **YouTube 무인증 검증 (`https://youtu.be/s-_SV8etbrU`):** oEmbed HTTP `200`, 페이지 HTTP `200`, `playabilityStatus: "OK"`, `isUnlisted: false`, `117s`, 커스텀 썸네일(`faultline-youtube-thumbnail-16x9.png`) 시각 확인, 설명란 3개 링크 확인.
  - **3-OS CI (`piecemakerz/Faultline`):** 최신 커밋 `9cf43b0` 기준 [Verify #48285992093](https://github.com/piecemakerz/Faultline/actions/runs/48285992093) 3-OS 전부 `passed` (`npm run ci:status` exit 0).
  - **Devpost 자동 감사 경계 (솔직 기록):** `https://devpost.com/software/ripple-hdcfi9` 자동 브라우저 접근이 Cloudflare 보안 확인(`Ray ID: a673c4e79ef2beb8`)에 차단되어 우회 없이 중단함. 참가자 직접 저장·URL 확인 기반이며 자동 DOM 감사 통과로 집계하지 않는다.
  - **문서 정합 및 재동결:** `README.md`, `docs/AI_DISCLOSURE.md`, `docs/HACKATHON_SUBMISSION.md`, `docs/learning/RETROSPECTIVE.md` 갱신 완료.
- **상태:** 완료 (2026-12-09; 심사 결과·피드백 미확인, 독립 인간 사용자 관찰 0명 유지).

## X30 GitHub 저장소 Rename (`piecemakerz/Faultline`) 및 `/Faultline/` Pages 라이브 검증 — 2026-12-09

- **연결:** D30 (사용자 명시 승인).
- **검증 대상 및 성공 기준:**
  1. `piecemakerz/Ripple` → `piecemakerz/Faultline` Rename 완료, `homepage` = `https://piecemakerz.github.io/Faultline/`, 구 `https://github.com/piecemakerz/Ripple` HTTP 301 리다이렉트, `v0.3.0-hackathon` 릴리스 접근 가능.
  2. 활성 코드/문서 URL 갱신 후 `npm run verify`(111/111) 통과 및 `main` 푸시 → 3-OS GitHub Actions + `Deploy Live WASM Workbench` 성공 + `npm run ci:status` `piecemakerz/Faultline` `passed`.
  3. 비로그인 실제 Chrome CDP로 `https://piecemakerz.github.io/Faultline/`에서 콘솔/예외/HTTP 오류 0건으로 Relate WASM 1.6.0 부팅, OpenTelemetry 80문서, Live Cypher 콘솔(읽기 + 쓰기 차단), 라이브 Apply 동작 확인.
  4. 데모 영상 클로징 카드 및 자막 URL 갱신·재렌더링 후 FFmpeg 0오류 및 프레임 시각 확인.
- **상태:** 완료 (2026-12-09; `macos-latest` 러너 대기 중).

### X30 관측 결과 — 2026-12-09

- **저장소 Rename 및 호환 확인:** `piecemakerz/Faultline` 전환 완료, 3개 토픽(`relate`, `relate-hackathon`, `relate-neo4j-hackathon`) 보존, `homepage` = `https://piecemakerz.github.io/Faultline/`, 구 `https://github.com/piecemakerz/Ripple` HTTP 301 → `Faultline`, `v0.3.0-hackathon` 릴리스 URL 정상 응답.
- **빌드·CI·Pages:** `npm run verify`(111/111) 통과 후 `28ba847015d122ee809bebc80dda29ff8ea3f289` 푸시. [Deploy #48285221135](https://github.com/piecemakerz/Faultline/actions/runs/48285221135) `build`+`deploy` 성공. [Verify #48285221119](https://github.com/piecemakerz/Faultline/actions/runs/48285221119) `ubuntu-latest`·`windows-latest` 성공(`macos-latest` 확인 시점 `queued`, `npm run ci:status`가 `piecemakerz/Faultline` 정상 인식).
- **실제 공개 브라우저 검증 (`https://piecemakerz.github.io/Faultline/`):** 비로그인 Chrome `1280×900`에서 콘솔·예외·HTTP 4xx/5xx 오류 0건, OpenTelemetry 80문서, `Relate WASM 1.6.0 · 1.1 ms · 25 rows`, `CREATE` 쓰기 차단, SemVer 라이브 Apply 확인.
- **데모 영상 갱신:** 클로징 카드 및 Scene 6 자막을 `piecemakerz.github.io/Faultline` · `github.com/piecemakerz/Faultline`으로 갱신해 `faultline-demo-v0.3.0-silent-preview-1080p.mp4`(`99.9s`, `decodeErrors: 0`) 재조립 및 `check_s6_b.png` 시각 확인 완료.

## X29 Track A 공개 반영 검증 계획: 3-OS CI·라이브 WASM GitHub Pages·v0.3.0-hackathon 릴리스 — 2026-12-09

- **연결:** D29 (사용자 명시 승인).
- **검증 대상 및 성공 기준:**
  1. **커밋·푸시 청결성:** 비밀·활성 DB·빌드 산출물(`dist/`, `dist-pages/`, `.runtime/`) 없이 `main`에 커밋·푸시되고 `npm run format:check` 및 `git diff --check`를 통과할 것.
  2. **3-OS GitHub Actions (`Verify`):** `ubuntu-latest`, `macos-latest`, `windows-latest` 3개 OS 모두에서 `npm ci`, `npm run verify`(111/111), `npm run doctor`, `npm run evaluate`, `npm run mcp:smoke`, `npm run mcp:compare`가 초록색 통과할 것.
  3. **라이브 GitHub Pages (`https://piecemakerz.github.io/Ripple/`):** `.github/workflows/pages.yml` 배포 성공 후 실제 비로그인 브라우저에서 콘솔 오류 0건·HTTP 4xx/5xx 0건으로 `relate_bg-*.wasm`·`wasm-worker-*.js`·`cases-bundle.json`이 로드되고, `Faultline` 브랜드·OpenTelemetry 80문서 맵·Live Cypher 콘솔(읽기 + 쓰기 차단)·라이브 Apply/Save·한국어 전환이 동작할 것.
  4. **`v0.3.0-hackathon` 릴리스 & 무인증 다운로드:** 3-OS 통과 클린 커밋 기준으로 저장소 외부에 생성한 `.rl` 2종 + 심사용 번들 ZIP(`judge:inspect` 통과) + `SHA256SUMS.txt`를 첨부해 발행하고, 기존 `v0.2.0-hackathon` 불변과 4종 첨부의 비인증 HTTP 200·SHA-256 일치를 확인할 것.
- **한계 구분:** 공개 배포·3-OS CI·라이브 WASM 접속·무인증 다운로드 통과는 재현성 증거이며, 신규 데모 영상·Devpost 수정·독립 인간 사용자 효용(0명)·수상 결과를 대체하지 않는다.
- **상태:** 완료 (2026-12-09).

### X29 관측 결과 — 2026-12-09

- **커밋·푸시 및 3-OS CI:** `0c0d195f21cc8b144ec8ce0334816f374c9fc642`를 `origin/main`에 푸시했고 [Verify Ripple #48235910369](https://github.com/piecemakerz/Ripple/actions/runs/48235910369)에서 `ubuntu-latest`, `macos-latest`, `windows-latest` 3개 OS 모두 `npm ci`, `verify`(111/111), `doctor`, `evaluate`, `mcp:smoke`, `mcp:compare` 통과. `npm run ci:status`도 `workingTreeDirty: false`, `state: "passed"`를 확인했다.
- **라이브 WASM GitHub Pages 검증:** [Deploy Live WASM Workbench #48235910196](https://github.com/piecemakerz/Ripple/actions/runs/48235910196) 성공 후 실제 비로그인 Chrome(`1280×900`)으로 https://piecemakerz.github.io/Ripple/ 에 접속해 콘솔 오류 0건, 예외 0건, HTTP 4xx/5xx 0건, Faultline UI/SVG 마크, OpenTelemetry 80문서 18영향 맵, Live Cypher 콘솔(`Relate WASM 1.6.0 · 1.1 ms · 25 rows`) 및 `CREATE` 쓰기 차단, SemVer 라이브 `Apply & start review` 동작을 시각 캡처로 검증했다.
- **`v0.3.0-hackathon` 릴리스 & 무인증 다운로드:** 클린 `0c0d195` 기준 `faultline-otel-spec-corpus.rl`(7,385,088 B), `faultline-ripple-review-contract.rl`(135,168 B), `faultline-judge-bundle-v0.3.0-hackathon.zip`(21,597,862 B, 572 POSIX entries, `judge:inspect` 통과), `SHA256SUMS.txt`(308 B)를 [v0.3.0-hackathon](https://github.com/piecemakerz/Ripple/releases/tag/v0.3.0-hackathon)에 첨부해 4개 전부 무인증 HTTP 200 및 SHA-256 일치, 기존 `v0.2.0-hackathon` 불변을 확인했다.
- **남은 항목:** Track B(신규 `Faultline` 데모 영상, Devpost `ripple-hdcfi9` 업데이트, `RETROSPECTIVE.md` 재동결) 및 독립 인간 사용자 관찰(0명, 미실행).

## X27 D-3 경쟁력 보강 검증 계획: 브라우저 Relate WASM·대규모 공개 ADR 코퍼스·MCP 세션 비교 — 2026-12-09

- **연결:** D27. 구현 전 사전 검증 계획이며 관측 결과는 완료 후 하단에 추가한다. 독립 인간 사용자 참가자는 0명(미실행 유지)이다.
- **검증 대상 및 성공 기준:**
  1. **`@relate/relate-wasm` 스파이크 & 브라우저 인터랙티브 워크벤치:** pin된 `@relate/relate-wasm`이 Node/브라우저 Web Worker에서 `RippleStore`의 전체 스키마·파라미터화 Cypher(`IMPACT_QUERY`, `WHAT_IF_IMPACT_QUERY`, `UPSTREAM_QUERY`, `History`, `Changes`, `Insights`)와 명시적 `BEGIN`/`COMMIT`/`ROLLBACK` 트랜잭션을 통과할 것. `npm run build:pages`로 생성된 `dist-pages/`를 실제 브라우저(데스크톱 1280×900 및 모바일 390×844)에서 열어 **0 콘솔 오류 / 0 HTTP 4xx·5xx**, 사례 전환, `Apply & start review`, `Keep/Revise/Defer` 저장, `What-If` 토글, `Documents` 초안 스캔, 그리고 **Live Read-Only Cypher 콘솔 실행(쓰기 쿼리 거부 포함)**이 실제로 동작할 것.
  2. **폴더 일괄 ADR 임포터 & 대규모 공개 ADR 코퍼스:** 라이선스·출처가 명시된 공개 오픈소스 ADR 문서군(30개 이상 실제 문서)을 결정적 규칙 파서로 자동 추출해 **50개 이상 항목·3-hop 이상 파급 체인**과 검증된 UTF-16 원문 오프셋을 포함한 사례와 read-only `.rl` 파일을 생성할 것. `npm run evaluate`에서 이 대규모 사례를 포함한 전체 기준선 비교(Relate 확정 경로 vs 키워드/동일 담당자)가 재현 가능하게 통과하고, `.rl` 파일이 별도 프로세스 `{ readOnly: true }`에서 SHA-256 불변성 검증을 통과할 것.
  3. **재현 가능한 MCP 세션 비교 & 게이트:** `npm run mcp:smoke` 및 신규 MCP 비교 시나리오 검증이 통과하고, 전체 게이트(`npm run verify`, `npm run doctor`, `npm run evaluate`, `npm run build:pages`)가 신규 테스트 포함 0실패로 통과하며, 기존 105개 테스트 및 모든 핵심 불변 조건·EN/KO 번역 일치가 유지될 것.
- **한계 구분:** 기술·자동화·대규모 공개 코퍼스·브라우저 WASM 검증은 제품 완성도와 재현성 증거이며, 독립 인간 사용자 관찰(X05–X09)·수동 준비 시간 절감 실측·심사 점수나 수상 보장을 대체하지 않는다.
- **상태:** 로컬 구현·자동 검증·실제 브라우저 QA 완료 (2026-12-09; 원격 푸시·3-OS CI·Pages WASM 배포·릴리스·영상 재제작·Devpost 수정은 승인 대기).

### X27 관측 결과 — 2026-12-09

- **전체 자동·실제 DB 게이트:** `npm run verify` **111/111 통과**(0 실패/스킵; 신규 `tests/wasm-and-corpus.test.ts` 5개 포함 — 실 `@relate/relate-wasm@1.6.0` 워크벤치·OTel 80문서·충돌 방지·엔진 읽기 전용 Cypher·`examples/otel-spec-corpus.rl` SHA-256 불변성·Express `POST /api/cypher/query` 차단 검증), Prettier, strict TypeScript, `ai:doctor`, `relate:context`, Vite 빌드 통과. `npm run doctor`, `npm run evaluate`, `npm run mcp:smoke`(`0.405 ms`), `npm run mcp:compare`, `npm run build:pages`(`cases-bundle.json` 533,261 B, `relate_bg-*.wasm` 3.51 MB gzip) 전부 통과.
- **대규모 80문서 OpenTelemetry 코퍼스 & 기준선 비교:** `evaluation/otel-spec-corpus.json` 및 `examples/otel-spec-corpus.rl`(7,389,184 B, SHA-256 `8d46b37725f8c45aa5e25ecec47ea5504c80c215b04de185be6593a2f48962ce`)이 `CONFIGURATION_COMMON`에서 6개 SIG에 걸친 **18개 영향 대상(37경로, 5-hop)**을 정확히 탐색하고 61개 비영향 스펙을 제외했다(`10–13 ms`; What-If 미확정 포함 시 `35`개, `~60–68 ms`). 5사례 마이크로 평균: Relate 확정 경로 **1.00 P / 1.00 R (F1 1.00, 0 FN, 0 FP)** vs 키워드 검색 **0.31 P / 0.57 R (F1 0.40, 15 FN, 44 FP)** vs 동일 담당자 **0.65 P / 0.49 R (F1 0.56, 18 FN, 9 FP)** (OpenTelemetry 단독: Relate 1.00/1.00 vs 키워드 0.21/0.56 [8 FN, 38 FP] vs 동일 담당자 0.60/0.17 [15 cross-SIG FN, 2 FP]).
- **실제 stdio MCP 비교 (`docs/MCP_COMPARISON.md`):** `examples/ripple-review-contract.rl`(`0.326 ms`, 4개 영향, 저장된 `defer` 1건 반환) 및 `examples/otel-spec-corpus.rl`(`13.375 ms`, 18개 영향·5-hop·6 SIG, 저장된 `revise` 1건 반환)에서 평면 키워드 검색(인간 검토 사유 0건) 대비 구조적 우위를 실측 기록.
- **실제 Chrome CDP 브라우저 QA (격리 `/Ripple/` WASM 서버 + 격리 로컬 Express 4391):** 데스크톱(`1280×900`) 및 모바일(`390×844`, `390/390` 가로 넘침 0건), EN/KO 양쪽에서 **콘솔 오류 0건 · 예외 0건 · HTTP 4xx/5xx 0건**. OTel 80문서 맵, What-If 토글(`18 → 35`), Live Cypher 콘솔 읽기 프리셋(`Relate WASM 1.6.0 · 1.3 ms · 25 rows`, 로컬 네이티브 `Relate 1.0.1 · 0.587 ms · 4 rows`) 및 `CREATE` 쓰기 차단, UTF-16 원문 모달, 라이브 `Apply & start review` + `Save & continue`(`1/5 recorded`) + `Reset session`, Storage owner 구버전 원문 배지, Graph insights(`109` 항목, `29.9 ms`)를 확인했다. 시각 검수 중 (1) OTel 65개 항목 요약에 Hugo 프론트매터/`<details>` 목차가 섞인 결함과 (2) 390px 모바일에서 Cypher 콘솔 우측이 CSS Grid 암묵 트랙으로 잘린 결함을 포착해 `shared/corpus-importer.ts`와 `src/insights.css`에서 수정·재빌드 후 재캡처로 해소했다.
- **정직한 미완료·한계:** 원격 푸시·3-OS CI·Pages WASM 배포·`v0.3.0-hackathon` 릴리스·신규 데모 영상·Devpost 수정은 미실행이며, 독립 인간 사용자 테스트(X05–X09)는 **0명(미수집)**으로 남아 있다.

## X26 Track B 데모 영상·YouTube 공개 재생·Devpost 제출 페이지 감사 — 2026-12-05

- **연결:** D26 · Track B 외부 제출 완료 검증.
- **검증 대상 및 성공 기준:**
  1. **렌더링 무결성:** 7.6초 인트로 훅 + 6장면 라이브 1080p MP4가 공식 1–2분 규격 이내이고 FFmpeg 전체 디코딩 오류 0건, 오프닝·전환 프레임에서 자막 겹침·여백·잘림이 없을 것.
  2. **YouTube 공개 접근:** 업로드된 `https://youtu.be/CcgasE5jW00`이 비로그인 oEmbed HTTP 200과 실제 브라우저 공개 재생을 통과할 것.
  3. **Devpost 제출 페이지 감사:** `https://devpost.com/software/ripple-hdcfi9`에서 `Submitted to: Relate by Neo4j Hackathon`, 3:2 커버·갤러리 3슬라이드, 마크다운 깨짐 0건, Built With 10개 태그, Try it out 3개 링크 HTTP 200, 그리고 AI/TTS/SemVer CC BY 3.0 고지가 빠짐없이 표시될 것.
  4. **저장소 문서 정합:** `README.md`의 `## How it uses Relate`가 Devpost `Additional info`(`Directory` + `examples/ripple-review-contract.rl`)와 일치하고, `npm run format:check` 및 로컬 링크가 깨지지 않을 것.
- **한계 구분:** 공개 제출·재생·고지 확인은 제출 접근성 증거이며, 심사 점수·수상 여부·독립 인간 사용자의 제품 이해도/시간 절감과는 별개다.
- **상태:** 완료 (2026-12-05).

### X26 관측 결과 — 2026-12-05

- **영상·썸네일 검증:** `ripple-demo-v0.2.0-narrated-1080p.mp4`(1:51 / `111.160s`, `17,341,322 B`, SHA-256 `8cb103c55a8680d7dbc077da9ef80324e7013c9d2687e1b620f6c00f68434c5a`) FFmpeg 전체 디코딩 오류 0건 및 `intro_2_5s.png`·`intro_6_0s.png`·`intro_8_2s.png`·`scene1_map.png` 시각 확인 통과. 16:9 YouTube(`1920×1080`, `1,082,219 B`) 및 3:2 Devpost(`1500×1000`, `812,618 B`) 대표 썸네일도 시각 확인(초기 SVG 둥근 상단 클립·화살표 크기·3:2 배지 줄바꿈 4건 수정 후 재확인) 통과.
- **YouTube 공개 검증:** `https://youtu.be/CcgasE5jW00` 무인증 oEmbed HTTP 200(`Ripple — Local Change-Impact Workbench & MCP Server (Relate by Neo4j Hackathon)`) 및 브라우저 직접 열람 공개 재생 통과.
- **Devpost 1차·2차 브라우저 감사:** 1차 감사에서 `Submitted to: Relate by Neo4j Hackathon`, 3:2 대표 썸네일, 3슬라이드 갤러리, 7개 마크다운 섹션, Built With 10개, Try it out 3개 링크(전부 HTTP 200)를 확인했으나 **`AI & Third-Party Disclosures` 섹션 누락**을 발견했다. 참가자 수정 후 2차 감사에서 `<h2>AI & Third-Party Disclosures</h2>` 및 Codex/Antigravity, `Gemini 3.8 Flash TTS`, MIT/SemVer 2.0.0 CC BY 3.0, 외부 사용자 미측정 고지가 깨짐 없이 렌더링됨을 확인했다.
- **남은 항목:** 공식 결과 발표 후 `RETROSPECTIVE.md` 2–6절 작성 및 별도 독립 인간 사용자 관찰(X05–X09).

## X25 Track A 공개 배포·3-OS CI·Pages·v0.2.0-hackathon 릴리스 검증 계획 — 2026-12-05

- **연결:** D25 · [HANDOFF_2026-12-04.md](../HANDOFF_2026-12-04.md) Track A (사용자 명시 승인).
- **검증 대상 및 성공 기준:**
  1. **커밋·푸시 무결성:** 불필요 파일/비밀/활성 DB/빌드 산출물 없이 `main`에 커밋·푸시되고 `git diff --check`와 `npm run format:check`가 통과할 것.
  2. **3-OS GitHub Actions (`Verify Ripple`):** `ubuntu-latest`, `macos-latest`, `windows-latest` 3개 OS 모두에서 `npm ci`, `npm run verify`, `npm run doctor`, `npm run evaluate`, `npm run mcp:smoke`가 초록색 통과할 것.
  3. **GitHub Pages & 저장소 `homepage`:** `.github/workflows/pages.yml`이 성공하고 `https://piecemakerz.github.io/Ripple/`이 저장소 `homepage`로 설정되며, 실제 비로그인 브라우저에서 HTTP 200·콘솔 오류 0건·사례 전환·What-If·UTF-16 원문 하이라이트가 정상 동작할 것.
  4. **`v0.2.0-hackathon` 릴리스 & 비인증 다운로드:** 3-OS 통과 커밋 기준으로 저장소 외부에 생성한 `.rl` 파일들 + 심사용 번들 ZIP(`judge:prepare:ripple` + `judge:inspect` 통과) + SHA-256 체크섬을 첨부하고, 로그아웃/무인증 HTTP 200 다운로드와 SHA-256 일치를 확인할 것.
- **한계 구분:** 공개 배포·CI·무인증 다운로드 통과는 재현성 증거이며, YouTube 영상 업로드, Devpost 최종 접수, 독립 인간 사용자 효용이나 수상 결과를 대체하지 않는다.
- **상태:** 완료 (2026-12-05).

### X25 관측 결과 — 2026-12-05

- **커밋·푸시 및 3-OS CI:** `c4f82259b1cea8bcf8712a63ffec9e7d2af3dac7`을 `origin/main`에 푸시했고, [Verify Ripple #47466169139](https://github.com/piecemakerz/Ripple/actions/runs/47466169139)에서 `ubuntu-latest`, `macos-latest`, `windows-latest` 3개 OS 전부 `npm ci`, `verify`(105/105), `doctor`, `evaluate`, `mcp:smoke` 통과. `npm run ci:status`도 `workingTreeDirty: false`, `state: "passed"`를 반환했다.
- **GitHub Pages & 공개 브라우저 검증:** 최초 실행(#47466169259)은 `has_pages: false`로 `actions/configure-pages@v5`에서 실패(솔직히 기록). 저장소 Pages(`build_type: workflow`)를 활성화하고 재실행한 [#47466303471](https://github.com/piecemakerz/Ripple/actions/runs/47466303471)이 성공했으며, 저장소 `homepage`를 https://piecemakerz.github.io/Ripple/ 로 설정했다. 실제 비로그인 브라우저(`1280×900`)에서 콘솔 오류 0건, HTTP 4xx/5xx 0건, 4개 사례 전환, SemVer What-If(`IN ['confirmed', 'proposed']`), Storage owner 구버전 원문 배지·UTF-16 하이라이트 모달, 한국어 UI를 확인했다.
- **`v0.2.0-hackathon` 릴리스 & 무인증 다운로드:** 클린 `c4f8225` 기준 `.rl` 2종(`ripple-ripple-review-contract.rl` 135,168 B, `ripple-semver-deprecation.rl` 163,840 B), `ripple-judge-bundle-v0.2.0-hackathon.zip`(17,558,959 B, `judge:inspect` 통과), `SHA256SUMS.txt`(301 B)를 첨부해 [v0.2.0-hackathon](https://github.com/piecemakerz/Ripple/releases/tag/v0.2.0-hackathon)을 발행했고, 4개 모두 무인증 HTTP 200 다운로드 및 SHA-256 일치를 확인했다.
- **남은 항목:** Track B(95초 내레이션 영상 녹화·업로드, 3:2 썸네일, Devpost 제출, `RETROSPECTIVE.md` 동결) 및 독립 인간 사용자 관찰(X05–X09).

## X24 Track C 확정 4건 사전 검증 계획 — 2026-12-04

- **연결:** D24 · [HANDOFF_2026-12-04.md](../HANDOFF_2026-12-04.md) Track C. 구현 전 사전 검증 계획이며 신규 세션에서 실행 후 결과를 하단에 추가한다.
- **검증 대상 및 성공 기준:**
  1. **C-1 (기준선 대조):** `npm run evaluate`가 3개 큐레이션 사례(+ 기본 재고 사례)에서 키워드·동일 담당자 기준선과 Relate 확정 경로의 정밀도·재현율·미탐·오탐을 재현 가능하게 출력하고 회귀 테스트가 통과할 것. 큐레이션 사례 범위와 독립 사용자 성과를 혼동하지 않을 것.
  2. **C-2 (정적 `.rl` 동봉):** `examples/ripple-review-contract.rl`이 별도 프로세스 `{ readOnly: true }`로 열려 4개 영향 대상·`BUNDLE>WORKER>API`·`defer` 판단을 복원하고 읽기 후 SHA-256이 불변일 것. `reproduce`/`judge:prepare` 복사 목록과 일치할 것.
  3. **C-3 (경로 구버전 원문 배지 & What-If 토글):** 기본 `impact(id)`와 `applyChange`는 `proposed` 간선을 절대 포함하지 않으며, What-If 미리보기 모드에서만 미확정 후보 경로가 점선/경고로 표시되고 순환이 종료될 것. 구버전 원문(v1→v2) 인용 간선 배지가 표시되고 EN/KO 카탈로그 및 390px 레이아웃을 통과할 것.
  4. **C-4 (GitHub Pages 무설치 읽기 전용 프리뷰):** 기존 `npm run verify`·`doctor`·`mcp:smoke` 회귀 없이 정적 프리뷰가 로컬 및 GitHub Pages에서 비로그인 접속·사례 전환·원문 UTF-16 하이라이트·Relate Cypher 표시·390px 리플로를 통과할 것.
- **상태:** 로컬 구현·자동 검증·로컬 브라우저 검증 완료 (원격 GitHub Pages 배포 및 비로그인 접속 확인은 Track A 푸시 후 진행).

### X24 관측 결과 — 2026-12-05

- **C-1 관측:** `npm run evaluate`에 4개 사례(`inventory-sample`, `async-owner`, `semver-deprecation`, `ripple-review-contract`) 기준선 대조와 Markdown 표를 추가했고 회귀 테스트(`tests/evaluation.test.ts`)가 통과했다. 실측 마이크로 평균: Relate 확정 경로 **P 1.00 / R 1.00 (0 FN, 0 FP, 4/4 정확)** vs 키워드 검색 **P 0.63 / R 0.59 (7 FN: `BUNDLE`·`RECOVERY`·`PATCH_RESET`·`CORE_RESET` 등, 6 FP: `T3`·`LANGUAGE`·`METADATA` 등)** vs 동일 담당자 **P 0.67 / R 0.82 (3 FN, 7 FP)**. 합성/큐레이션 사례 범위임을 문서에 명시했다.
- **C-2 관측:** `examples/ripple-review-contract.rl`(135,168 bytes, SHA-256 `b08cfd9d892e388b4878025adabe29dde6a2f11849b712debdcd115ed33ffe9f`)과 `examples/README.md`를 추가했고, `tests/insights.test.ts`에서 `Database.open(..., { readOnly: true })`로 4개 영향 대상·`BUNDLE>WORKER>API`·`LANGUAGE` 제외·`defer` 판단·쓰기 거부·읽기 전후 SHA-256 불변을 확인했다. `reproduce.ts`와 `judge-bundle.ts`에도 `examples`를 포함했다.
- **C-3 관측:** `tests/insights.test.ts`에서 기본 `impact(id)` 및 `applyChange`의 확정 간선 전용 불변, What-If 토글(`?includeProposed=true`)의 SemVer `PROPOSED` 도달·순환 종료·`REJECTED`/`METADATA` 제외, 라이브 및 저장 스냅샷의 구버전 원문(v1→v2) 감지를 검증했다. `tests/i18n.test.ts` EN/KO 100% 일치를 통과했다.
- **C-4 및 실제 브라우저 관측:** `npm run build:pages`로 `dist-pages/`(705 KB `static-demo.json`, 로컬 경로 0건, 상대 폰트/파비콘 경로)를 생성하고 `tests/static-preview.test.ts`를 통과했다. 전체 게이트 `npm run verify` **105/105**, `doctor`, `evaluate`, `mcp:smoke` 통과. 실제 브라우저 검증(라이브 4373 + `/Ripple/` 정적 4374, 콘솔 오류 0건, HTTP 4xx/5xx 0건)에서 데스크톱(`1280×900`) 및 모바일(`390×844`, 가로 넘침 0건)의 What-If 토글·구버전 원문 배지·UTF-16 원문 하이라이트·Relate Cypher·Defer 새로고침 복원·4사례 전환을 확인했다. 초기 390px 한국어 캡처에서 `구버전 원문` 배지 노드의 제목 하단 잘림을 발견해 `src/graph-layout.ts` 및 `src/insights.css`를 수정·재빌드한 뒤 재캡처로 해소를 확인했다.
- **미완료·한계:** 원격 `git push`, 3-OS GitHub Actions 실행, GitHub Pages 활성화 및 비로그인 공개 접속 확인, `v0.2.0-hackathon` 릴리스, 데모 영상, Devpost 제출, 독립 인간 사용자 관찰(X05–X09)은 아직 미실행 상태다.

## X23 수상 경쟁력 보강 검증 계획 — 2026-12-04

- **연결:** D23. 실행 전 사전 계획이며 실제 관측 결과를 완료 후 아래에 덧붙인다.
- **검증 대상:**
  1. Relate 그래프 분석(`GET /api/insights`), 상위 의존 탐색(`GET /api/items/:id/upstream`), `ImpactResult` 실시간 엔진 텔레메트리(`elapsedMs`, Cypher), 단일 `.rl` 내보내기 및 별도 프로세스 read-only 재열기.
  2. 로컬 MCP 서버(`server/mcp.ts`): read-only `.rl`/디렉터리 모드와 라이브 HTTP API 모드에서 JSON-RPC 2.0 `initialize` → `tools/list` → `tools/call` 7개 도구 동작 및 단일 쓰기 소유자 경계 준수(`npm run mcp:smoke` + 통합 테스트).
  3. 입력 마찰 해소: 원문 선택→1클릭 UTF-16 인용 캡처, 결정적 Markdown/ADR 스캐너의 정확한 UTF-16 오프셋·`proposed` 격리 저장, 앱 내 큐레이션 사례(Ripple API/SemVer) 멱등 로드.
  4. 문서·CI·UI: EN/KO 번역 완전성(`tests/i18n.test.ts`), 전체 `npm run verify`, `npm run doctor`, `npm run evaluate`, 3-OS CI 워크플로 구문, 실제 로컬 서버에서 데스크톱/390px 렌더링 확인.
- **성공 기준:** 기존 91개 테스트와 신규 테스트 전부 통과, `format:check`/`typecheck`/`ai:doctor`/`relate:context`/`build`/`doctor`/`evaluate`/`mcp:smoke` 전부 통과, 새 npm 의존성 0개, 라이브 DB 미접근.
- **한계 구분:** 개발 자동 검증과 로컬 렌더링 확인만으로 독립 인간 사용자 효용, 실제 macOS/Linux 원격 CI 통과(push 전), 공개 영상 업로드 및 Devpost 접수 완료를 주장하지 않는다.

### X23 관측 결과 — 2026-12-04

- **자동·실제 DB 검증:** `npm run verify` **100/100 통과**(재검토 후 추가된 `loadCuratedCase` 용량 preflight·MCP 분할 헤더 청크 테스트 포함), `npm run doctor` 통과, `npm run evaluate` 3개 사례 통과, `npm run mcp:smoke` 통과(135,168 bytes `.rl`, 7개 도구). 로컬 Markdown 링크 618건 오류 0건.
- **로컬 환경 실패 기록:** `npm run reproduce`는 Windows 호스트의 `npm-cache/_cacache` 파일 열기 오류(`UNKNOWN -4094`)로 1회 실패해 미통과로 기록하며, push 후 3-OS GitHub Actions `npm ci`로 깨끗한 설치를 검증한다. 상세 인수인계는 [HANDOFF_2026-12-04.md](../HANDOFF_2026-12-04.md)에 정리했다.
- **실제 브라우저 검증:** 임시 `.rl` 단일 소유자 프로덕션 서버(포트 4371)에서 실제 Chrome CDP로 데스크톱(1280×900) 및 390×844(`clientWidth 390 / scrollWidth 390`, 가로 넘침 없음, 콘솔 오류/경고 0건) 확인. `Graph insights` → Ripple API 사례 원클릭 로드 → `Relate live query`(0.42 ms · 5 nodes · 4 links, openCypher, 상위 전제 조건) → Apply/Defer 저장/새로고침 복원 → `Documents` 빠른 초안 스캔 → 한국어 전환을 확인했다. 최초 캡처에서 발견한 스캐너 체크박스 세로 정렬 오류를 `src/insights.css`에서 수정 후 재캡처해 해소했다.
- **미완료·한계:** 로컬 작업 트리 상태이며 아직 push 전이므로 3-OS 원격 CI(macOS/Linux) 실행, YouTube/Vimeo 영상 공개 재생, 최종 GitHub Release, Devpost 접수 및 독립 인간 사용자 효용 검증은 별도 남아 있다.

## X22 검증 후보 main 병합 — 2026-12-04 (사후 실행 기록)

- **확인 범위:** 사용자 요청 후 공개 PR #1의 head/base, 병합 가능 상태와 exact-head CI를 확인하고 expected head SHA를 지정해 병합했다.
- **관측 결과:** `d47c539`의 Windows CI 성공 뒤 PR이 merge commit `019d87db73528370904fecee3d51c371ff51be69`으로 닫혔다. GitHub `main`이 merge SHA와 일치한다. [해당 SHA의 Windows CI](https://github.com/piecemakerz/Ripple/actions/runs/47347712106)에서 `npm ci`, `npm run verify`, `npm run doctor`가 성공했다. release tag는 여전히 `b577290613ad72f31cac1f16974065c17e773625`을 가리킨다.
- **한계:** 검증은 빌드·테스트·별도 프로세스 doctor 및 GitHub 상태를 확인한다. 독립 사용자 효용, Devpost 접수, 영상의 Devpost 호스팅 재생은 관측하지 않았다. 브랜치 보호 상세 endpoint는 연결 도구에서 403으로 읽을 수 없었지만 GitHub의 병합은 성공했고 merge commit CI도 통과했다.

## X21 공개 전달 검증 — 2026-11-26

- D21과 사용자 명시 승인. 승인된 ZIP/영상 및 source manifest를 다시 hash 검사한 뒤 공개한다. 새 브랜치의 runtime/test/fixture는 검증본과 같아야 하며, 문서 갱신과 Git의 선언된 줄바꿈 정규화는 구분한다.
- 새 커밋에서 Verify Ripple 성공을 기다린다. PR은 draft로 유지하고 main을 병합하지 않는다. 릴리스는 공개 prerelease이며 승인된 ZIP/영상 및 해시·설명을 첨부한다.
- 인증 없는 릴리스/파일 접근, 다운로드 hash, 실제 영상 응답을 확인한다. 상태 문서·공개 URL·커밋과 릴리스 대상 대응을 기록하되 Devpost 접수나 독립 인간 검증으로 세지 않는다.

### X21 관측 결과 — 2026-11-26

- **자동/개발 관측:** 후보 커밋 `b577290`의 [Verify Ripple 성공](https://github.com/piecemakerz/Ripple/actions/runs/45768805050), PR #1 draft/open, 공개 prerelease와 올바른 tag/commit 확인. GitHub 업로드 digest/size 및 첨부 5개 전체의 비인증 HTTP 200/SHA-256 일치. 로그아웃 브라우저에서 공개 제목·Pre-release·커밋 표시를 읽었다.
- **대응:** 승인된 513 source files와 tagged `git archive`를 비교해 502개 동일, 5개 줄바꿈만 변경, 6개 공개 문서 갱신, 새 공개 기록 1개. 예기치 않은 변경 0개. ZIP/영상은 승인 시 바이트 유지. [상세 증거와 해시](../PUBLICATION_2026-11-26.md), [QA](../QA.md).
- **한계·실패:** 브라우저는 로그아웃 상태였고 plugin은 release upload를 지원하지 않아 기존 인증의 공식 REST 경로로 게시했다. 원본 upstream 라이선스 공백은 보존했다. MP4 응답/해시는 확인했지만 hosted 브라우저 재생이나 Devpost 접수는 확인하지 않았다. 독립 인간 피드백 0명; 이 관측을 효용 측정으로 세지 않는다.

## X20 저장 안전성·원문 갱신·Ripple 자체 사례 — 2026-11-26

- **계획:** D20. 같은 revision을 읽은 두 클라이언트 중 오래된 저장은 409여야 하며 현재 결정·이력은 보존돼야 한다. 동일 request 재시도는 중복 이력을 만들지 않고, 수정된 요청 재사용은 거절해야 한다. 중간 실패·재시작·기존 저장소도 검사한다.
- **UI:** 실패/충돌에서 초안 유지, 최신 판단 확인 후 명시적 재저장, 변경 적용/원문/검토/다운로드/390px을 관찰한다. 원문 v2는 v1 인용과 snapshot을 바꾸지 않고 재검토 신호만 표시해야 한다.
- **사례·영상:** 변경 전 실제 코드·hash를 동결해 API→실행기→전달물 경로와 제외 작업을 설명한다. 준비 요청 수·자동 준비 시간과 수동 작성 범위를 기록한다. 영상 첫 결과는 30초 이내, 잘리지 않은 실제 화면과 다음 행동을 포함한다. 독립 인간 관찰이나 시간 절감으로 표현하지 않는다.
- **전달:** 전체 verify/doctor와 새 묶음 재현·hash 확인, 실제 공개 상태를 구분한다. 이전 후보는 덮어쓰지 않는다. 관측 결과는 실행 후 추가한다.

## X19 개선 후 수상 경쟁력 반증 검사 — 2026-11-26

- **연결:** D19. 이번 작업의 사전 계획이며 결과를 아래에 추가한다.
- **방법:** 공식 규정과 유사 제출물의 공개 설명/소스를 확인한다. 현재 화면에서 진입→영향/원문→판단→개인 문서 준비를 캡처하고 입력 부담·결과 의미·후속 행동을 조사한다. 현행 코드와 고정 SemVer 사례에서 그래프 탐색 정답과 업무적 필요성의 차이를 검토한다. 필요하면 임시 DB로 재현하며 live DB를 별도 프로세스로 열지 않는다.
- **판정:** 자격/접근, 작동성, 효용, 차별화, 데모 전달을 따로 평가한다. 확인 사실·추론·미검증과 실제 경쟁작 설명을 구분한 보고서를 만든다. 기존 84/84는 역사적 증거로 재사용하며 변경 없는 전체 회귀 실행을 새 검증으로 부풀리지 않는다.

### X19 관측 결과 — 2026-11-26

- **새 관측:** 현재 브라우저 8개 화면과 실제 8,275-byte brief 다운로드, 390px 리플로를 확인했다. 실제 영상의 첫 프레임을 새로 추출해 그래프 잘림을 확인했다. 독립 참가자는 여전히 0명이다.
- **반증 진단:** native in-memory API에서 표현만 바꾼 변경과 일정 변경이 동일한 5개 항목/7개 경로를 만들었다. 완전한 no-op는 거부됐다. 두 client가 같은 pending을 읽은 뒤 순차 저장하자 오래된 client의 판단이 최신 상태를 덮어썼고 이력 2개는 남았다. source v2 이후 v1 관계 근거와 경고 없는 영향 결과가 유지됐다. 실제 두 탭·사람 이해도 검사는 아니다.
- **기존 증거 재사용:** ZIP/영상 SHA 일치, runtime/검사/fixture/빌드 입력 108파일 일치. 같은 코드의 이전 84/84를 유지했고 전체 gate는 재실행하지 않았다. 실패한 최초 크기·로딩 캡처는 교체했고 cp949 helper 오류는 UTF-8로 재확인했다.
- **판정:** 기술적 재현성은 지지되지만 수상 충분성은 입증되지 않았다. 공개 전달, 입력 준비 대비 효용, 유사 출품작 대비 업무 가치, 데모 전달, 오래된 저장 보호가 남는다. [보고서](../HACKATHON_CRITICAL_REVIEW_2026-11-26.md)와 [QA](../QA.md)에 주장과 근거를 연결했다. 코드·후보 ZIP·영상·공개 저장소는 바꾸지 않았다.

## X18 최신 심사 요건·재현 패키지·실제 데모 — 2026-11-26

- **연결:** D18. 계획: URL로 SemVer 사례에 직접 진입, 적용 후 같은 검토 복원, 잘못된 링크의 명시적 실패, 다른 사례로 이동, 원문/검토 저장/모바일 회귀를 확인한다.
- **저장소 증거:** 사용자 DB를 열지 않고 별도 fixture 작성 프로세스가 종료한 뒤 복사본을 읽기 전용으로 연다. 경로·원문·저장된 결정과 파일 해시를 검사한다. 준비한 묶음에서 깨끗한 설치·전체 gate·별도 프로세스 복원을 실행한다.
- **산출물:** 최신 공식 요건과 배점 평가, 실제 화면 기반 로컬 데모, 버전과 상태를 명시한 제출 안내. 로컬 생성·공개·접수·인간 검증은 각각 별개로 기록한다.
- **관측:** 실행 전 계획이다. 결과는 아래에 추가하며 과거 81-test 통과를 이번 검증으로 재사용하지 않는다.

### X18 관측 결과 — 2026-11-26

- **실행:** 직접 링크·복원, 고정 native DB 검사·소스 묶음·분리된 쓰기 복사본 실행을 구현했다. full gate 84/84와 실제 묶음의 새 설치·doctor·읽기 전용 검사가 통과했다. 실제 브라우저에서 SemVer 5/5, 두 경로, 원문, 실패/재시도, 별도 서버 프로세스 재시작과 선택/이유 복원을 확인했다. 샘플 링크가 화면 선택과 어긋나는 문제를 발견해 수정하고 T2 재진입을 확인했다.
- **산출물:** [종합 평가](../HACKATHON_READINESS_2026-11-26.md), 현재 소스/고정 DB/해시 묶음, 실제 화면의 110초 자막형 영상과 출처 설명. 영상은 편집된 정지화면이며 연속 녹화가 아니다. 고정 fixture의 한 결정과 데모의 다섯 결정은 별도 DB임을 밝혔다.
- **실패와 범위:** 중간 타입 오류는 수정 후 다시 통과했다. 모바일 최초 355px를 390px 증거로 쓰지 않았고 보정 후 다시 측정했다. 다운로드 대기 시간 초과는 미검증으로 남겼다. 영상 자막 겹침은 재렌더링 후 확인했다. 전체 로그·캡처·포함하지 않는 주장은 [QA](../QA.md), [STATUS](../STATUS.md)에 연결했다.
- **판정:** 로컬 구현·재현 기준을 충족했다. 공개 최신 소스/영상 접근·실제 접수는 미완료이며, 독립 사람 0명, 준비 시간·누락 감소·수상 성과는 미측정이다. 공개 전달을 완료하고 X05–X09의 실제 관찰을 다음으로 유지한다. 개발자가 사례를 성공한 결과를 인간 효용으로 일반화하지 않는다.

## X17 실제 200%·내레이터·첫 사용 후속 검증 — 2026-11-25

- 사전 계획: Chrome 기본 배율을 기록하고 실제 메뉴의 200%를 확인한다. 첫 설명→샘플 영향→원문 대화상자→적용→명시적 결정/이유/저장→개인 문서 준비→이력의 화면·키보드·읽기 흐름을 관찰한다.
- 성공 기준: 필수 정보/동작이 잘리거나 가려지지 않으며, 이름·역할·선택 상태와 저장/실패 메시지를 내레이터 음성 기록으로 확인한다. 대화상자 닫기 후 포커스가 돌아오고 실제 저장/재시작 결과가 유지된다.
- 방법 구분: 개발자 관찰과 실제 보조기술 출력, DOM 검사, 자동 회귀 검증을 따로 기록한다. 독립 사용자 수는 여전히 0명이다. 초심자 이해도는 가설로 남긴다.
- 이전 시도: 연결/URL 안전 검사로 실제 확대·음성 검증을 완료하지 못했다. 이번 재시도는 연결된 Chrome과 별도 창/임시 저장소에서 시작한다.

### X17 관측 결과와 종료 — 2026-11-25

- 실제 Chrome UI의 200%와 DPR 2를 확인했다. 별도 좁은 화면은 실제 CSS 390×844로 맞춰 확인했다. 이전 640px 리플로를 실제 확대 증거로 바꾸지 않았다.
- 실제 내레이터 음성 요약에서 제목/동작, 원문 문장, 라디오 역할/선택/순서/설명, 입력 필수 상태, 저장 성공과 연결 오류 안내를 관찰했다. 발음 청취·다른 스크린리더·전체 WCAG 검사와 구분한다.
- 네 문제를 수정했다. 닫기 순서만 변경한 포커스 수정은 실패했고, 비동기 요청 전 호출 버튼 보존 후 영어/한국어 첫 화면 복귀를 확인했다. 상세 내역과 제외한 캡처는 [보고서](../ACCESSIBILITY_FOLLOWUP.md)에 있다.
- 최종 자동 게이트 81/81. 샘플 4/4, 두 버전의 개인 배송 문서→두 항목→확정 관계→한 영향→판단, 서버 중단/입력 유지/재시작/재저장, 새로고침 후 8개 이력을 확인했다. 실사용 DB는 건드리지 않았다.
- 사용자가 현재 스크린리더 범위를 충분하다고 수락하고 모두 완료 처리하겠다고 명시했다. 추가 검증은 종료했다. 마지막 수정 뒤 모든 이력/문서/안내 진입점의 포커스를 전부 다시 실행한 것은 아니다. 독립 사용자 0명이며 X06/X07의 학습·가치 가설을 이 개발 검증으로 확정하지 않는다.

## X16 첫 사용 개선의 구현·회귀 검증

- **계획일·실행자:** 2026-11-25, AI 개발 에이전트, D16/F01–F11 구현. 독립 참가자 0명.
- **계획:** 초안 dirty/저장 기준, 미선택 판단, 번역 제목 검색의 의미를 자동 검사한다. 격리 native DB에서 영어/한국어 시작, 상세 안내, 개인 문서 두 버전·두 항목·관계·영향·저장, 실패/재시도, 이력과 좁은 화면/키보드/확대를 실제 브라우저로 확인한다. `npm run verify`를 완료 게이트로 사용한다.
- **판정:** F01–F11별 구현과 현재 실행의 증거 또는 남은 한계를 기록한다. 예제와 개인 작업의 저장 의미·원문은 보존해야 한다. 보호 경고를 취소하면 초안이 남고, 정상 저장 후에는 해당 초안 경고가 해제돼야 한다.
- **가설·한계:** 한 번에 해야 할 과업을 줄이면 이해·진행이 쉬워질 것으로 예상한다. 자동 검증을 사람의 이해도나 시간 절감으로 해석하지 않는다. 독립 X06/X07은 별도다.
- **계획 시 상태:** 진행 중. 관찰 결과는 후속 기록으로 추가한다.

### X16 관측 결과 — 2026-11-25

- **실행 범위:** AI 개발 에이전트가 기존 dirty 작업 트리와 두 개의 격리 native store에서 확인했다. 독립 참가자 0명. F01–F11 구현 결과와 수락한 23개 캡처는 [개선 보고서](../FIRST_USE_IMPROVEMENTS.md)에 있으며 상세 도구 실패는 [QA](../QA.md)에 있다.
- **자동 확인:** 최종 `npm run verify` 79/79, 타입·포맷·공식 설치 문맥·실제 DB·프로덕션 빌드 통과. 문서 초안 그룹/성공 저장 기준, 명시적 판단, 연속 입력 병합, 적용 후 선택 보존, 번역 제목 검색 의미를 회귀 검사했다. 원격 CI 성공은 이전 커밋만 대상으로 이번 미커밋 변경의 증거로 쓰지 않는다.
- **행동 확인:** 샘플 4/4와 세 판단, 실패 입력 보존/재시도, 개인 한국어 문서 두 버전·두 항목·확정 관계·한 영향·판단 저장, reload/새 탭 복원, 정확한/부분 번역 제목 검색, 상세 안내 재생과 개인 문서 연결을 확인했다. 문서 및 관계 초안의 실제 beforeunload와 이동 취소 후 보존, 저장 후 경고 해제를 관측했다.
- **수정·제외:** 검증 과정에서 근거 선택의 불필요한 항목 양식, 접힌 상세 완료 안내, 연속 판단 입력의 상태 병합 위험을 보완했다. 실패한 캡처/잘못된 탭 크기/빠른 비동기 클릭은 통과로 세지 않았고, 정확한 화면을 다시 확인했다. 390/640px 리플로는 확인했지만 실제 200% 확대·스크린리더·물리 기기는 미검증이다.
- **판정·다음:** 구현과 명시적 저장 계약은 확인했다. 경고가 영구 초안 복원을 뜻하지 않으며, AI의 성공 경로를 사람의 무도움 성공률로 해석하지 않는다. 이해·학습·미적 수용 가설은 보류하고 X06/X07을 유지한다. 실제 시간·향상 수치·외부 비용은 계측하지 않았다.

## X15 사전 지식 없는 사용자의 과업별 전문가 감사

- **계획일·실행자:** 2026-11-25, AI 개발 에이전트. 독립 사람 참가자 없음. D15에 따른 현행 구현 감사.
- **계획:** 별도 native store에서 영어/한국어 첫 진입 → 영향 선택/원문 → 적용/판단/복원 → 개인 문서/관계/첫 변경 → 이력을 관찰한다. 좁은 화면·키보드·오류 복구를 확인하고 현재 실행의 캡처를 보존한다.
- **판정:** 각 주요 단계에 관찰 근거 또는 미검증 사유가 있고, 중대한 발견에 구체적인 개선안·수용 기준이 있어야 감사 완료다. 실행 가능한 UI와 처음 쓰는 사람의 이해도를 동일시하지 않는다. X06/X07의 독립 사람 관찰은 별도로 남긴다.
- **계획 시 상태:** 진행 중. 결과는 후속 기록으로 추가한다.

### X15 관측 결과 — 2026-11-25

- **완료 범위:** 두 격리 native store에서 8개 과업 단계를 관찰하고 21개 현행 캡처, 11개 발견, 구현 위치·수용 기준·사람 관찰 프로토콜을 [종합 보고서](../NOVICE_UX_AUDIT.md)에 저장했다. 세 부적합 캡처는 보고서 근거에서 제외했다. 감사 완료 기준은 충족했으며 앱 수정은 수행하지 않았다.
- **자동/행동 확인:** production build 성공. 샘플 4/4, 저장 실패 후 이유 유지/재시도, 이미 저장된 샘플의 7단계 재생, 새 한국어 문서의 두 버전·두 항목·확정 관계·1개 영향·판단 저장 및 새 탭 복원을 관찰했다. 전체 verify와 원격 CI는 새로 실행하지 않았다. 상세 조건과 미실행 항목은 [QA](../QA.md), [STATUS](../STATUS.md)에 있다.
- **재현된 문제:** 미저장 문서 제목/본문은 실제 새로고침 후 사라졌다. 검토 이유의 화면 이동 보존 및 별도 이탈 방지 코드와 구분한다. 안내의 영어 대상 이름, 다른 단계 번호, 기본 ‘수정’ 선택, 보이는 한국어 샘플 제목 검색 0건도 관찰했다.
- **가설·미확인:** 이런 설계가 처음 쓰는 사람의 혼동·이탈을 일으킬 가능성은 전문가 해석이다. 독립 사람 0명, 이해도/시간/성공률/만족도 측정 없음. X06/X07은 여전히 미실행이며, 이번 프로토콜은 기존 가설의 실제 관찰 방법을 구체화한 제안이다.
- **후속:** F01/F03/F05/F06부터 수정하고 첫 화면·개인 준비·샘플 완료 경로를 연결한 다음, 낯선 참가자의 첫 실패 지점과 수동 준비 비용을 관찰한다. 실제 결과가 예상과 다르면 이전 예측을 보존한 채 수정한다.

기록일: 2026-11-15 KST. 과거 결과는 [근거 목록](EVIDENCE.md)의 문서에 보고된 결과다. 이번 기록 작업에서 제품 실험을 새로 수행했다고 해석하지 않는다. X05–X10은 앞으로 실행할 **설계안**이며 참가자·측정값·성과는 아직 없다.

## 이미 남아 있는 관측

| ID  | 확인하려던 내용                                         | 기록된 결과와 근거                                                                                                                                                | 이 결과가 말하지 않는 것                                              |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| X01 | 실제 그래프·원문·변경·검토가 정해진 계약대로 동작하는가 | 언어 선택 단계 STATUS는 verify 66/66과 타입·빌드·native 검사 통과를 보고한다. 이전 별도 프로세스 복원 기록은 ARCHITECTURE와 STATUS에 있다. [E07·E09](EVIDENCE.md) | 이 작업에서의 재실행 결과, 사용자 효용, 모든 운영체제와 규모의 안정성 |
| X02 | 두 고정 사례의 경로와 제외 항목을 재현하는가            | ownership과 SemVer native 평가 통과, 39개 의미 항목 AI 수용. 두 관계는 추론으로 공개하며 인간 검증은 아니다. [E04](EVIDENCE.md)                                   | 독립 정답, 자동 추출 정확도, 실제 고객 사례의 완전성                  |
| X03 | 샘플 안내와 개인 문서 흐름을 수행·복원할 수 있는가      | 자동화된 실제 브라우저에서 안내·Apply·저장·History·모바일 확인. 사람의 이해도는 미확인. [E06·E07](EVIDENCE.md)                                                    | 처음 쓰는 사람의 무도움 성공률과 설명 능력                            |
| X04 | 저장 실패·화면 전환에서도 입력을 보존하고 복구하는가    | 의도적으로 실패시킨 요청에서 초안 유지·재시도·저장 복원을 확인. 새로고침 시 미저장 초안은 사라지는 한계가 남음. [E05·E07](EVIDENCE.md)                            | 모든 네트워크 장애, 물리 기기·모든 엔진, 사람의 신뢰도 향상           |

## 앞으로 검증할 제품 가설

아래 기준은 학습을 위한 소규모 제안이다. 실제 실행 전 대상·조건·판정 기준을 확정하고 변경 이유를 기록한다. 적은 참가자의 관찰을 모집단 성공률이나 통계적 개선으로 일반화하지 않는다. 실행·모집·메시지 발송은 이번 기록 작업의 범위가 아니다.

### X05 문제 자체가 실제로 중요한가

- 관련 결정: D01. 상태: 미실행.
- 방법: 대상 역할 3명을 우선 관찰·인터뷰한다. 제품을 설명하기 전에 최근 요구사항 변경 사례, 놓친 후속 작업, 현재 해결 방식, 발생 빈도와 비용을 묻는다. 최근 사례의 시점도 남긴다.
- 제안 기준: 3명 중 2명 이상에게서 구체적인 최근 사례와 현재 방식의 불편을 확인하면 다음 실험으로 진행한다. 그렇지 않으면 대상 역할·문제를 다시 좁힌다. 호의적인 반응만으로 통과시키지 않는다.
- 원자료: 익명 ID, 모집 경로·사전 친분, 실제 발언과 관찰, 반례, 반복 사용 의향의 이유. 시간·금액은 응답자의 추정인지 직접 측정인지 구분한다.

### X06 샘플을 마치고 이유를 설명할 수 있는가

- 관련 결정: D06·D07·D09. 상태: 미실행.
- 방법: 처음 보는 사람 3명에게 선호 언어로 샘플을 제공하고 도움 없이 시작하도록 한다. 첫 행동, 멈춘 지점, 필요한 도움, 완료 시각을 기록한다. 완료 후 직접·간접 영향 한 개씩의 근거, T3 제외 이유, Defer와 구현 완료의 차이를 설명하게 한다.
- 제안 기준: 2명 이상이 개입 없이 완료하고 위 개념을 설명할 수 있어야 다음 흐름으로 진행한다. 버튼을 누른 횟수와 원문을 연 사실만으로 이해를 판정하지 않는다.
- 실패 시: 가장 먼저 반복해서 막힌 개념·화면 한 곳부터 수정하고 새 참가자로 확인한다. 같은 사람의 재시도는 학습 효과가 포함된다고 기록한다.

### X07 개인 문서로 첫 검토까지 갈 수 있는가

- 관련 결정: D03·D08·D09. 상태: 미실행.
- 방법: 공개 가능한 익숙한 문서 또는 동의받은 비식별 자료로 원문 → 항목 2개 → 관계 → 변경 → 첫 검토를 수행한다. 샘플 경험 유무와 문서 친숙도를 기록한다.
- 제안 기준: 준비 비용과 막힌 이유를 모두 기록하고, 도움 없이 첫 저장에 도달하며 사용자가 관계 방향·인용 근거를 설명할 수 있어야 한다. 첫 관찰에서 시간 분포를 얻기 전 임의의 시간 절감 목표를 만들지 않는다.
- 실패 시: 입력 노동, 개념 난이도, 탐색 문제를 분리한다. 수동 준비가 주된 병목일 때만 입력 단순화·후보 생성 실험을 우선한다.

### X08 준비 비용을 포함해 현재 방식보다 나은가

- 관련 결정: D01·D03·D04·D06. 상태: 미실행.
- 방법: [기존 비교 프로토콜](../SEMANTIC_REVIEW.md)의 정답 의미 검토·순서 교차·동일 정보 조건을 따른다. 원문 검색 방식과 Ripple을 비교하고, 이미 답을 본 사람은 독립 참가자로 취급하지 않는다.
- 지표: 놓친 항목·잘못 추가한 항목·근거 오류·완료 시간. 문서 입력·관계 확인·교육·갱신 비용을 따로 남긴다. `총비용 = 준비 + 교육 + 변경별 검토 + 관계 유지`로 정의하고 실제 관측된 변경 횟수만 사용한다.
- 제안 기준: 더 적은 누락·잘못된 경고 또는 더 빠른 근거 있는 검토가 관찰되더라도 준비 비용을 함께 보고한다. 결과가 엇갈리면 보류한다. 두 사례만으로 보편적인 우위를 주장하지 않는다.
- 실패 시: 추출·관계 품질, 준비 부담, 검토 UI, 과제 난이도를 구분해 다음 실험 하나를 선택한다. 효과 크기·손익분기점은 데이터 없이 채우지 않는다.

### X09 짧은 데모가 문제와 차이를 전달하는가

- 관련 결정: D04·D06. 상태: 미실행.
- 방법: 완성된 2분 이내 영상 또는 실제 리허설을 처음 보는 3명에게 보여주고 제품 설명을 다시 말하게 한다. 문제·Relate의 역할·근거가 있는 영향·저장된 결정의 의미·기존 방식과의 차이를 확인한다.
- 제안 기준: 2명 이상이 핵심을 설명하고, AI 자동 추출이나 구현 자동 완료로 오인하지 않아야 한다. 실행 가능성은 별도로 로그인 없는 재생과 깨끗한 환경의 실행으로 확인한다.
- 실패 시: 기능 추가에 앞서 사례·화면 순서·내레이션을 수정한다. 관찰은 심사 점수 예측으로 바꾸지 않는다.

### X10 제출과 규정의 불확실성을 해소했는가

- 관련 결정: D02·D05. 상태: 최신 확인 미실행.
- 방법: 최종 공식 규정·배점·필수 제출물의 원문과 확인일을 보존하고 상충 항목은 미해결로 표시한다. 참가·제출 사실은 실제 영수증/접수 상태로 확인한다.
- 제안 기준: 최종 코드·데이터·영상·설명이 일치하고, 심사자가 제공된 링크와 절차에 접근할 수 있으며, 접수 증거가 있어야 제출 완료로 기록한다. 로컬 초안·녹화 대본·과거 CI만으로 대체하지 않는다.
- 제한: 외부 문의·계정 동의·최종 제출은 해당 작업에서 권한을 확인한다. 이번 문서 생성은 그런 행동을 수행한 것이 아니다.

## 실행 결과 추가 양식

### X11 상호작용으로 시작하는 첫 경험

- 관련 결정: D11. 설계일: 2026-11-15. 상태: 개발 자동화 검증 완료, 독립 사람 검증 미실행. 실행자는 AI 개발 에이전트이며 독립 사람 참가자는 없다.
- 가설: 작업 화면을 단계적으로 드러내면 첫 행동·실제 영향·근거·판단 저장의 연결이 명확해진다. 반대 가설: 새 진입 화면도 설명용 장벽이 되거나 핵심 도구를 찾기 어렵게 한다.
- 자동화 판정 기준: 네 실제 영향과 제외 항목이 native 결과와 일치하고, 원문을 열 수 있으며, 버튼 전에는 쓰기가 없고, Apply/Save 실패에서 진행하지 않고, 저장·언어·기존 안내 상태와 초안이 보존되어야 한다. 1440/390px에서 버튼과 근거가 가려지지 않아야 한다.
- 사람 검증: X06은 여전히 미실행. 동작 검증만으로 이해도·사용성 개선을 확정하지 않는다. 실제 관측은 STATUS/QA에 연결한다.

2026-11-15 결과: 미커밋 작업 트리에서 최종 verify 71/71, 두 격리된 native 스토어의 실제 브라우저 흐름을 검증했다. 영향 선택·원문·명시적 적용·4건 판단·복원·실패 재시도·모바일 초점 이동·개인 문서 초안 왕복을 확인했다. 상세 원자료와 실패한 검사 시도는 [QA](../QA.md)의 첫 절에 있다. 예상한 기능 동작은 확인했으나 핵심 가설인 무도움 이해 개선은 판정 보류다. 사용자 모집·측정된 완료 시간·정량 개선 수치는 없다. 기존 X06/X07을 다음 실험으로 유지한다.

## 실행 결과 추가 양식

`기록일 / X ID / 실행자·참가자 유형과 수 / 사전 기준 버전 / 환경·자료 버전 / 실제 관측·원자료 / 실패·도움·제외 데이터 / 판정 / 반례·한계 / 연결할 다음 D ID`

### X12 첫 화면과 검토 화면의 세 시안 비교

- 관련 결정: D12. 날짜: 2026-11-15. 상태: 정적 시안 생성·AI 시각 검토 완료, 사용자 선택·무도움 검증 미실행.
- 사전 비교 축: 첫 행동의 명확성, 근거와 판단의 연결, 직접·간접 영향 이해, 반복 작업 밀도. 색채 선호와 이해도는 별도로 판정한다.
- 실제 관측: 첫 화면·검토 화면을 각각 포함한 세 이미지가 생성되었다. 1안은 큰 행동 버튼과 따뜻한 집중형 배치, 2안은 목록·근거·판단 동시 비교, 3안은 선택 경로와 근거 연결을 강조한다. 실제 두 캡처를 세 생성 모두에 첨부했다. 생성된 1안의 유지 설명은 제품 의미와 달라 교정 대상으로 남겼다.
- 판정·한계: 신규 사용자를 위한 1안 추천은 설계 의견이다. 실행 가능한 프로토타입이나 사람 실험이 아니며 이미지 속 저장 버튼·원문 공개·언어 선택의 작동을 검증하지 않았다. 세 시안의 실제 표시 순서와 상세 비교는 [DESIGN_CONCEPTS](../DESIGN_CONCEPTS.md)에 있다.
- 다음: 사용자가 시각 방향을 선택하면 그 방향으로 구현한 뒤 실제 native 흐름과 좁은 화면을 검사한다. X06/X07의 독립 관찰은 별도로 유지한다.

### X13 선택된 Ripple Map의 실제 데이터 동작

- 관련 결정: D13. 설계일: 2026-11-15. 상태: 개발 검증 완료, 사람의 이해도·심사 결과 미확인. 아래 가설과 사전 기준은 구현 전 기록을 보존한다.
- 가설: 실제 영향 지도에서 항목을 선택하고 원문 근거와 판단을 나란히 보면 연결 맥락을 짧은 시연으로 전달할 수 있다. 사람의 이해도와 심사 결과는 이번 개발 검증으로 판정하지 않는다.
- 사전 개발 기준: 네 영향과 T3 제외, 저장된 관계의 방향 보존, 직접/간접 경로와 근거 일치, 미리보기 중 무쓰기, 명시적 Apply/Save, 실패 시 초안 보존, 세 결정과 reload/history, 언어 전환, 데스크톱/390px의 읽을 수 있는 그래프·선택·근거·저장.
- 시각 기준: 선택된 3안과 렌더링을 같은 화면 상태에서 비교해 forest/teal 헤더·지도 중심 첫 화면·지도/근거와 판단의 분리·타이포그래피·여백을 확인한다. 실제 데이터/접근성 때문에 달라지는 부분은 QA에 명시한다.
- 다음: verify와 실제 브라우저 결과를 STATUS/QA에 연결하고 독립 사용자 검증과 구분한다.

2026-11-15 실행 결과: AI 개발 에이전트가 미커밋 작업 트리와 두 격리된 native 스토어에서 검증했다. 독립 사람 참가자는 없다. 최종 verify 72/72 및 1440×1024/390×844의 영향 선택·원문·명시적 적용·세 판단·실패/재시도·4/4 복원·영어/한국어 초안 보존·T1의 두 판단 이력을 확인했다. 실제 근거는 [QA](../QA.md)와 [시각 비교](../../design-qa.md)에 연결했다. 첫 시각 검사는 안내/정렬/초점 문제로 보류됐고, 모바일 CTA와 고정 도구 모음 문제까지 수정한 뒤 비교를 통과했다. 추가 1024px 캡처는 일관되지 않아 제외했고 태블릿 통과로 세지 않았다. 개발 동작 기준은 확인했지만 짧은 시연의 이해도 가설은 판정 보류다. 실제 시간·비용·사용자 만족도·심사 점수는 계측하지 않았다. 다음은 X06/X07의 무도움 관찰과 X09 데모 전달력 확인이다.

### X14 사용자가 거절한 시각 표현 정돈

- 관련 결정 D14. 2026-11-15 사전 기록. 상태: 개발 확인 완료, 새 디자인의 사용자 수용 미확인.
- 가설: 색 면적·테두리·강조의 수를 줄이고 한글 글꼴을 통일하면 연결 경로와 원문에 집중하기 쉬워진다. 기능 검사 통과와 미적 수용은 분리한다.
- 개발 기준: 전후 첫 화면/D1 검토 캡처 비교, 데스크톱/390px에서 CTA·근거·판단 가독성, 언어 전환과 원문 보존, 명시적 Apply/Save·실패 재시도·reload, 기존 verify 통과.
- 사람 기준: 사용자의 후속 미적 평가와 X06/X07의 무도움 관찰은 미확인으로 둔다. 캡처를 보기 좋게 만드는 것만으로 만족을 선언하지 않는다.

2026-11-15 결과: AI 개발 에이전트가 현재 실행의 첫 화면/검토 화면 전후 캡처와 1440/1024/390px를 확인했다. verify 72/72, native 적용·실패 저장/재시도·세 판단·4/4 복원, 영어/한국어 초안 보존을 확인했다. [상세 관측](../VISUAL_REFINEMENT.md), [실패한 도구 시도와 한계](../QA.md). 새로운 독립 참가자는 없고, 미적 수용 가설은 보류다. D13의 검증 통과를 사용자 만족의 대리 지표로 사용할 수 없다는 점을 이번 피드백으로 확인했다.

## 시간과 기회비용

| 기간·작업           | 예상 시간 | 실제 시간·비용 | 미룬 작업                           | 근거                                    |
| ------------------- | --------- | -------------- | ----------------------------------- | --------------------------------------- |
| 학습 기록 이전 개발 | 미기록    | 미기록         | 결정별로 미기록                     | 커밋 시각은 노동 시간으로 환산하지 않음 |
| 이번 기록 체계 작성 | 미계측    | 미계측         | 다른 개발 작업의 일정 영향은 미확인 | D10                                     |

다음 중요한 작업부터 예상·실제 시간과 미룬 작업을 추가한다. UI 반복 작업이 가치 검증을 지연시켰다는 가설을 조사할 수 있지만, 현재 기록만으로 투입 비중이나 인과관계를 계산할 수는 없다.

### X20 관측 결과 — 2026-11-26

- 개발 기준: verify 91/91, doctor와 새 사례의 native write/reopen, stale/ABA/중복 ID/rollback/legacy 데이터 검사 통과. 실제 두 탭에서 오래된 저장을 막고 최신 이유/초안을 비교한 뒤 양쪽 해결 경로를 확인했다. 네트워크 실패 후 초안과 재시도, v2 저장 뒤 v1 인용 불변, 세 판단과 4/4·실제 다운로드·동일 저장소 프로세스 재시작을 확인했다.
- 화면·영상 기준: desktop/390px 확인. 최종 증거 07–12; 초기 DPI/locator/스타일 시도는 진단으로 분리했다. 새 110초 영상에서 첫 지도가 잘리지 않고 약 15.6초에 판단 저장, 16초 프레임에서 표시된다. 10개 장면 각각과 전체 decode를 확인했다. 8.19초 실시간 조작과 나머지 편집을 명시했다.
- 효용 기준: 원문 6/항목 6/관계 4, 준비 21 writes와 자동 160ms를 관측했다. 준비 전 수동 읽기·작성·학습 비용은 미계측이다. 실제 API 호출자와 bundle 재생성을 보여주지만 독립 참가자는 0명이며 새 누락 발견·시간 절감·시청자 이해도를 입증하지 않는다.
- 전달 기준: matching source/native store의 읽기 전용 검사와 최신 로컬 영상 준비 완료. 새 설치·ZIP 무결성의 최종 결과는 [STATUS](../STATUS.md), [QA](../QA.md)를 따른다. 공개 저장소는 e7d28a7이며 기존 CI가 dirty 변경을 검증하지 않는다. 공개 업로드·참가자 접수는 미실행이다.
- 판정: 저장/원문/실제 사례/첫 결과 전달의 개발 기준은 지지된다. 사용자 효과와 공개 전달은 분리된 미완료 과제다. 이전 후보와 사전 기대를 보존하고 수상 확률을 계산하지 않는다.
