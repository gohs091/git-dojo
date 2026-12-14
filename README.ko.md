# Git 도장

[English](README.md) | **한국어**

협업하다 겪는 git 사고(push 거절, merge conflict, 날아간 커밋 등)를 **실제 git**으로 재현하고,
터미널처럼 생긴 화면에서 직접 해결해 보는 모의 훈련장입니다. 터미널 시리즈(git → docker → kubernetes → aws)의 1탄입니다.

화면과 시나리오는 **영어와 한국어**를 지원하며, 오른쪽 위 언어 선택에서 언제든 바꿀 수 있습니다. git 자체의 출력은 검색하기 쉽도록 항상 영어로 나옵니다.

## 실행

Node.js 22 이상과 git이 있다면 한 줄이면 됩니다. 브라우저가 http://localhost:4174 로 열립니다.

```bash
npx git-dojo          # 옵션: --port <번호>, --no-open, --help
```

Docker만 있다면 (git 포함 이미지):

```bash
docker run --rm -p 127.0.0.1:4174:4174 ghcr.io/gohs091/git-dojo
```

`127.0.0.1:` 을 꼭 붙여 주세요. 내 PC에서만 접속되도록 포트를 여는 설정입니다. 그냥 `-p 4174:4174` 로 열면 같은 네트워크의 다른 기기에서도 접속할 수 있게 됩니다.

### 소스에서 실행 (개발)

Node.js 24 이상과 git이 설치되어 있어야 합니다.

```bash
npm install
npm run dev      # 개발: http://localhost:5173
```

```bash
npm run build && npm start   # 빌드된 화면을 서버 하나로 실행: http://localhost:4174
```

## 구조

- `bin/git-dojo.js` `npx git-dojo` 실행 명령.
- `server/` 로컬 Node 서버 (`app.ts` 서버 본체, `index.ts` 개발용 실행). 시나리오마다 임시 폴더에 샌드박스를 만들고 유저가 입력한 git 명령을 그 안에서 실행합니다.
  - `sandbox.ts` 샌드박스 생성. 가짜 원격(bare 저장소), 동료의 clone, 내 clone을 만들고 전용 gitconfig로 실제 git 설정과 분리합니다.
  - `session.ts` 명령 실행(git + `ls`, `cat`, `cd` 등 기본 명령), 에디터용 파일 접근, 화면 상태(목표 달성 여부, 그래프) 계산.
  - `messages.ts` 터미널/서버 메시지 (언어별).
  - `scenarios/` 시나리오 정의. 파일 하나가 시나리오 하나이고, 동작(셋업, 검사, 해설 명령)과 언어별 텍스트가 함께 들어 있습니다.
  - `test.ts` 모든 시나리오 자동 검증.
- `src/` React 화면 (가이드, 터미널, 에디터, 목표/그래프 패널). 화면 문구는 `src/i18n.tsx`.
- `shared/types.ts` 서버와 화면이 함께 쓰는 타입, `shared/i18n.ts` 지원 언어 목록.

## 시나리오 추가하기

`server/scenarios/` 에 파일을 만들고 `index.ts` 의 목록에 추가합니다. 시나리오는 네 부분입니다. 자세한 형식은 [CONTRIBUTING.md](CONTRIBUTING.md#writing-a-scenario)를 참고하세요.

- `setup(sb)`: 기본 프로젝트 위에 문제 상황을 만드는 스크립트. `sb.me`(나), `sb.mate`(동료)로 커밋과 push를 합니다. 날짜가 고정되어 있어 매번 같은 히스토리가 만들어집니다.
- `checks`: 목표 달성 여부를 저장소 상태로 판정하는 함수들. 특정 명령을 쳤는지가 아니라 **결과 상태**를 보므로 다른 방법으로 풀어도 통과합니다.
- `solution`: 해설 명령. `npm test` 가 그대로 실행해 봅니다.
- `text.en`, `text.ko`: 상황 설명, 개념, 힌트, 해설 단계별 설명(`steps`), 목표 문구(`checks`), 정리. 영어(`en`)는 필수이고, 번역이 없는 언어는 영어로 표시됩니다. `steps`/`checks` 는 `solution`/`checks` 와 순서대로 짝이 맞아야 합니다.

`npm test` 는 각 시나리오를 실제로 만들어서 (1) 처음에는 미해결인지, (2) `solution` 을 그대로 실행하면 모든 목표가 달성되는지,
(3) 에러가 나야 하는 단계에서 실제로 에러가 나는지, (4) 언어별 텍스트의 개수가 맞는지 확인합니다. 시나리오를 추가하거나 고치면 반드시 돌려 주세요. `npm test -- merge-conflict` 처럼 특정 시나리오만 돌릴 수도 있습니다.

## 알아둘 점

- 서버는 `127.0.0.1` 에만 열리고 로컬 브라우저의 요청만 받습니다. 유저 입력을 실제로 실행하는 구조이므로 외부에 공개된 서버로 띄우면 안 됩니다.
- 에디터 창을 띄울 수 없어서 `GIT_EDITOR=true` 로 실행합니다. merge/revert의 기본 메시지는 그대로 받아들여지고, `git commit` 은 `-m` 이 필요합니다.
- 원격 주소는 `https://git.example.com/team/shop-api.git` 로 보이지만 `insteadOf` 설정으로 로컬 bare 저장소에 연결됩니다. 네트워크를 쓰지 않습니다.

## 라이선스

[MIT](LICENSE)
