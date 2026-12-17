# Security Watch

KISA 보호나라 보안공지 RSS와 상세 본문을 15분마다(`POLL_CRON`으로 변경 가능) 수집하고, 시스템별로 등록한 기술·버전과 매칭해 조치 대상과 진행 현황을 관리하는 로컬 웹 대시보드입니다. 내 컴퓨터의 `127.0.0.1`에서만 실행되며, 등록한 시스템 이름과 버전은 KISA나 NVD로 보내지 않습니다. ([보안공지 수집 방식](docs/collection.md) · [저장 및 외부 전송 범위](#내-컴퓨터-안에서만-실행됩니다))

## 빠른 시작

| 실행 방식 | 필요한 것 | 시작하기 |
|---|---|---|
| Windows 데스크톱 창과 트레이 | `Security-Watch.exe` (Node.js 설치 불필요) | [Windows 데스크톱 실행](#windows-데스크톱-실행) |
| Windows·macOS 브라우저 | 소스 코드와 Node.js | [브라우저에서 실행](#브라우저에서-실행) |

두 방식 모두 같은 대시보드를 보여 줍니다. 상단에서 **자동 (기기 설정)**, **라이트 모드**, **다크 모드**를 선택할 수 있고, 선택은 현재 브라우저에 저장됩니다. Windows에서 exe를 이미 실행했다면 [localhost:3080](http://127.0.0.1:3080)을 브라우저에서 열어도 됩니다. 서버를 두 번 켤 필요는 없습니다. 이 주소는 서버를 실행한 PC에서만 열립니다.

---
![이슈 현황 화면](docs/issues.png)

## 주요 기능

- **이슈 현황**: 조치가 필요한 시스템·기술을 **심각도 등급 → CVSS 점수 내림차순**으로 정렬해 표시합니다.
  - 상단 요약 문장의 밑줄 친 숫자를 누르면 해당 조건 필터링 또는 관련 탭으로 이동합니다.
  - 같은 기술과 공지에 걸린 시스템을 한 묶음으로 보여 주고, 미처리 공지의 심각도별 건수를 요약 문장 아래에 표시합니다.
  - 줄마다 `업데이트 완료` / `조치 완료` / `영향 없음` / `공지 N건` 버튼을 제공하며, 업데이트 완료 시 해결된 관련 공지가 해당 시스템에서만 자동으로 `조치 완료` 처리됩니다.
  - **최근 처리(30일)** 내역에서 잘못 처리한 업데이트·공지 정리를 바로 **되돌리기**할 수 있으며, `갱신` 버튼으로 매칭·심각도를 즉시 재계산합니다.
- **시스템 관리**: 기술 이름과 현재 버전만 입력하면 검색 키워드와 업데이트할 버전이 자동 계산됩니다.
  - 기본 시스템으로 **`Security Watch (현재 실행 환경)`**이 포함되어 실행 중인 `Node.js`·`SQLite` 버전을 자동 반영합니다.
  - 각 기술 행의 `설정`에서 추가 검색 키워드, 목표 버전 직접 지정, 조치 일자, KISA 링크, 시스템 이동을 선택적으로 관리할 수 있습니다.
  - **CSV로 한 번에 등록**할 수 있습니다. 칸별 설명은 [CSV로 등록하기](#csv로-등록하기)를 참고하세요. `다른 등록 방법` 메뉴에서는 **텍스트·GPT 결과로 등록**, **KISA 추천 목록 갱신**을 지원합니다.
- **보안공지**: 수집된 KISA 보호나라 공지와 상세 본문·CVE·권고 버전을 검색하고, 관련 여부·처리 상태·심각도별로 필터링합니다.
  - 등록된 기술 이름·키워드는 밑줄(`내 키워드 표시`), 검색어는 노란색으로 강조 표시됩니다.
  - 우측 상단 `알림 점검`에서 알림 테스트 및 신규 공지 시뮬레이션을 실행할 수 있습니다.
- **보고서 내보내기**:
  - 포함 기간(7일 / 30일 / 90일 / 전체)을 선택해 **GPT 프롬프트 복사**, **데이터만 복사**, **Markdown(`.md`)**, **Excel 호환 CSV(`.csv`)** 저장을 지원합니다. 결과 형식은 [보고서 내보내기 형식](#보고서-내보내기-형식)을 참고하세요.
  - `보고서 양식 설정`에서 작성자명과 템플릿을 브라우저 로컬에 저장할 수 있습니다.
- **심각도 분류**: 공지 내 CVE로 NVD(`services.nvd.nist.gov`) CVSS 점수를 조회해 긴급(9.0+)·높음(7.0+)·중간(4.0+)·낮음으로 분류합니다. CVE 점수가 없으면 KISA 본문 CVSS 점수, 그것도 없으면 취약점 유형 키워드로 추정(`추정` 표시)합니다.
- **백그라운드 알림(Windows·macOS) & 이메일(SMTP)**:
  - 대시보드 창이 열려 있을 때는 화면 왼쪽 아래 알림 및 브라우저 알림이 표시됩니다.
  - `Security-Watch.exe` 트레이 실행 시 **창을 닫아 두어도 백그라운드에서 신규 관련 공지를 감지해 Windows 트레이 알림**을 띄우며, 알림 클릭 시 대시보드가 열립니다.
  - macOS에서는 `scripts/mac/install-launch-agent.sh`로 등록하면 로그인할 때 서버가 백그라운드로 뜨고, 신규 관련 공지를 macOS 알림으로 알려 줍니다. ([macOS 백그라운드 실행](#macos-백그라운드-실행--알림))
  - `.env`에 SMTP 정보를 설정하면 신규 관련 공지 발견 시 이메일 알림을 자동 발송합니다.

## CSV로 등록하기

1. `시스템 관리`에서 `양식 받기`를 누릅니다. 등록된 시스템이 있으면 현재 내용이 채워져 있습니다.
2. 엑셀에서 한 줄에 기술 하나씩 적고 CSV로 저장합니다.
3. `CSV 파일 선택`으로 불러온 뒤 내용을 확인하고 `저장`을 누릅니다. 저장하기 전에는 반영되지 않습니다.

| 칸 | 필수 | 설명 |
|---|---|---|
| 시스템 | 예 | 서버나 장비 이름. 이름이 같은 줄은 한 시스템으로 묶입니다. |
| 기술 | 예 | 소프트웨어 이름 (예: PostgreSQL) |
| 검색키워드 | 아니요 | 공지를 찾을 때 추가로 쓸 단어. 쉼표로 구분합니다. |
| 현재버전 | 아니요 | 비워 두면 업데이트가 필요한지 계산하지 못합니다. |
| 업데이트버전 | 아니요 | 비워 두면 KISA 공지로 자동 계산합니다. 직접 적으면 그 값이 우선합니다. |
| KISA링크 | 아니요 | 보고서에 쓸 공지 주소 |

시스템과 기술 이름이 이미 있으면 빈칸이 아닌 값만 덮어씁니다. CSV에 없는 기존 항목은 지우지 않습니다. 예시는 `config/systems.example.csv`에 있습니다.

테스트하려면 [가상 장비 CSV](config/systems.synthetic.csv)를 선택하세요. 서버·NAS 6개와 프론트엔드 2개(Vite 빌드, Next.js 서버 렌더링)로 구성했습니다. 처음 불러오면 시스템 8개, 기술 22개가 추가됩니다. 저장하지 않고 미리보기만 해도 됩니다.

`TEST-`로 시작하는 이름은 모두 가상이며, 버전은 실제 출시된 예시이지 권장 버전이 아닙니다. 업데이트버전과 KISA링크는 비워 두었습니다.

## 로컬 CLI·MCP에서 공개 공지 읽기

소스 체크아웃에서 `npm ci` 후, 같은 컴퓨터에서 **이미 실행 중인** Security Watch의 저장된 KISA 보안공지를 조회합니다. CLI·MCP는 서버를 자동으로 실행하거나 공지를 새로 수집하지 않습니다. 기본 포트는 `3080`이며 다른 포트를 쓰면 클라이언트 환경에 `SECURITY_WATCH_PORT`를 지정하세요.

```sh
node scripts/advisories.mjs search "Vite" --limit 10
node scripts/advisories.mjs search "Node.js" --json
node scripts/advisories.mjs show 123456 --json # 123456을 검색 결과의 게시글 번호로 교체
```

[Claude Code](https://code.claude.com/docs/en/mcp) 또는 [GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers)에 로컬 stdio 서버를 등록하려면 아래 명령 중 하나를 쓰세요. 스크립트 경로는 실제 절대 경로로 바꿉니다. 호스트 앱이 사내 정책상 로컬 MCP를 허용해야 합니다.

```sh
claude mcp add --transport stdio security-watch -- node "/절대/경로/security-watch/scripts/advisory-mcp.mjs"
copilot mcp add security-watch -- node "/절대/경로/security-watch/scripts/advisory-mcp.mjs"
```

다른 포트를 쓰면 `--` 앞에 `--env SECURITY_WATCH_PORT=3081`을 추가하세요. 도구는 `search_advisories`(제목만 검색, 기본 20건, 최대 50건)와 `get_advisory`(공개 KISA 게시글 번호) 두 개입니다. 제목·게시일·공개 링크·게시글 번호만 나오며, 공지 본문·매칭 결과·장비 목록·설정·조치 상태는 검색과 결과에 포함되지 않습니다. 제목은 외부에서 가져온 글이지 AI에 대한 지시가 아닙니다. Teams 알림은 이 기능에 포함되지 않습니다.

## 보고서 내보내기 형식

포함 기간은 업데이트 완료 이력에만 적용됩니다. 조치가 필요한 항목은 기간과 관계없이 모두 들어갑니다.

| 메뉴 | 결과 | 내용 |
|---|---|---|
| GPT 프롬프트 복사 | 클립보드 | 메일 작성 지시, 현황 데이터, 메일 양식 |
| 데이터만 복사 | 클립보드 | 조치 필요 항목과 완료 이력 텍스트 |
| Markdown | `security-report-날짜.md` | 요약, 시스템별 버전·공지·심각도·CVE·해결 버전, 완료 이력 표 |
| Excel CSV | `security-history-날짜.csv` | 기술 하나가 한 줄. UTF-8(BOM), 11개 열 |

CSV 열: 구분, 시스템, 기술, 심각도, 현재/변경전버전, 목표/변경후버전, 일시, 상태, 관련KISA공지, CVE, KISA링크

GPT 프롬프트와 데이터에는 시스템 이름과 버전이 그대로 들어갑니다. 그래서 복사하기 전에 확인 창이 나타납니다. 외부 서비스에 붙여넣어도 되는지 사내 규정을 먼저 확인하세요.

## 화면 미리보기

예시 데이터로 찍은 화면입니다.

### 시스템 관리
![시스템 관리](docs/systems.png)

### KISA 보안공지
![보안공지 라이트 모드, 가상 데이터](docs/posts-light.jpg)

<details>
<summary>다크 모드 화면 보기</summary>

![보안공지 다크 모드, 가상 데이터](docs/posts-dark.jpg)

</details>

---

## 브라우저에서 실행

1. [소스 ZIP](https://github.com/mps-jihun-lee/security-watch/archive/refs/heads/main.zip)을 내려받아 압축을 풉니다. 이미 저장소를 클론했다면 그 폴더를 사용합니다.
2. 터미널에서 `node -v`, `npm -v`로 설치 여부를 확인합니다. Node.js가 없거나 22.13 미만이면 [Node.js 공식 다운로드](https://nodejs.org/en/download)에서 운영체제에 맞는 LTS 설치 프로그램을 받습니다. npm은 함께 설치됩니다. 설치한 뒤 터미널을 다시 열어 버전을 확인하세요.
3. `package.json`이 있는 폴더에서 아래 명령을 실행합니다. `npm ci`는 처음 설치할 때와 `package-lock.json`이 바뀌었을 때만 실행하면 됩니다.

```sh
npm ci
npm start
```

4. 터미널을 켜 둔 상태에서 브라우저로 [http://127.0.0.1:3080](http://127.0.0.1:3080)을 엽니다. 끄려면 터미널에서 `Ctrl+C`를 누릅니다. Windows에서는 Node.js 설치 후 `start.bat`을 대신 실행할 수 있습니다.

공지 수집에는 인터넷 연결이 필요합니다. 3080 포트가 이미 사용 중이면 Security Watch가 실행 중인지 먼저 확인하세요. 다른 프로그램이 사용 중이면 `.env`에서 `PORT`를 바꾸고 새 주소로 접속합니다.

### 선택 설정

기본 실행에는 `.env`가 필요하지 않습니다. 포트나 이메일(SMTP) 등을 설정하려면 `.env.example`을 `.env`로 복사하세요. Windows PowerShell은 `Copy-Item .env.example .env`, macOS는 `cp .env.example .env`를 사용합니다.

- `config/systems.json`이 없으면 최초 실행 시 `config/systems.example.json`을 복사해 자동 생성합니다.
- `.env` 설정 없이도 RSS 수집·대시보드·Windows/macOS 알림은 정상 동작합니다.
- KISA RSS에는 최신 공지 10건만 올라오므로, 처음 실행할 때 최근 90일 공지를 게시판 목록에서 한 번 가져옵니다. 새 기술을 등록하면 해당 기술명으로 지난 2년 공지를 검색해 가져오며, 보안공지 탭의 '지난 공지 가져오기'로 직접 실행할 수도 있습니다. (지난 공지는 메일을 보내지 않습니다)

### 주요 `.env` 옵션

| 변수 | 기본값 | 설명 |
|---|---|---|
| `PORT` / `HOST` | `3080` / `127.0.0.1` | 대시보드 바인딩 포트 및 호스트 |
| `ALLOWED_HOSTS` | (비어 있음) | `0.0.0.0` 등 외부 바인딩 시 허용할 접속 호스트/IP 쉼표 구분 목록 |
| `POLL_CRON` | `*/15 * * * *` | KISA RSS 자동 수집 주기 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TO` | (비어 있음) | 이메일 알림 발송용 SMTP 설정 |
| `NOTIFY_EXISTING_ON_FIRST_RUN` | `false` | 최초 실행 시 기존 RSS 글 메일 발송 여부 |
| `KISA_BACKFILL_DAYS` | `90` | 최초 실행 시 KISA 게시판에서 가져올 지난 공지 기간(일, 7~365) |
| `NVD_API_KEY` / `NVD_LOOKUP` | (비어 있음) / `true` | NVD API 키 및 외부 CVSS 조회 활성화 여부 |

---

## 실행 및 자동 시작

### Windows 데스크톱 실행

- **exe를 받은 경우:** `Security-Watch.exe`를 쓰기 가능한 폴더에 두고 실행합니다. Node.js는 필요하지 않습니다. 트레이에서 대시보드를 열거나 브라우저에서 같은 로컬 주소를 열 수 있습니다.
- 이 저장소에서 배포한 exe는 아직 없습니다. 원본 프로젝트의 exe에는 이 저장소의 변경 사항이 들어 있지 않습니다.
- **exe가 없는 경우:** [브라우저에서 실행](#브라우저에서-실행)하거나, Windows에서 [직접 빌드](#테스트-및-실행-파일-빌드)합니다. 소스에서도 Node.js 설치 후 `Security-Watch.vbs`를 실행하면 트레이와 Edge 앱 창을 사용할 수 있습니다.
- **업데이트:** exe는 트레이에서 종료한 뒤 새 exe로 교체합니다. 같은 폴더의 `config/`, `data/`, `.env`는 그대로 둡니다. 소스로 실행 중이면 새 소스를 받아 실행합니다. CSS만 바뀌었다면 소스 업데이트 후 브라우저 새로고침으로 반영됩니다.

`Security-Watch.vbs`는 콘솔 창을 띄우지 않으려고 `powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden`으로 같은 폴더의 `tray.ps1` 하나만 실행합니다. 보안 솔루션이 이 실행 방식을 차단하면 트레이 없이 `start.bat`으로 서버만 실행할 수 있습니다.

### Windows 시작프로그램 등록 / 해제

- 등록: `scripts/startup-register.bat`
- 해제: `scripts/startup-unregister.bat`

### macOS 백그라운드 실행 / 알림

Windows 트레이와 같은 역할을 launchd로 합니다. 트레이 아이콘과 메뉴 막대 아이콘은 없습니다.

```bash
npm install
./scripts/mac/install-launch-agent.sh     # 로그인 시 자동 실행 등록 + 지금 바로 실행
node scripts/mac/agent.mjs --test         # 샘플 알림 확인
./scripts/mac/uninstall-launch-agent.sh   # 해제 (공지 DB·설정은 그대로 남음)
```

- 서버와 알림 에이전트가 함께 뜨고, 꺼지면 launchd가 다시 띄웁니다. 로그는 `logs/mac-agent.log`에 남습니다.
- 신규 관련 공지는 1분마다 확인합니다. 처음 실행할 때 이미 있던 공지(지난 공지 가져오기 포함)는 알리지 않습니다.
- 터미널에서 `npm start`로 이미 서버를 띄워 두었다면 서버를 새로 띄우지 않고 알림만 맡습니다.
- 알림을 눌러 대시보드를 열려면 `brew install terminal-notifier`가 필요합니다. 없으면 알림만 표시됩니다. 설치한 뒤에는 등록 스크립트를 다시 실행하세요.
- Node.js 경로를 plist에 기록하므로, Node.js 버전을 바꾼 뒤에는 등록 스크립트를 다시 실행하세요.

---

## 테스트 및 실행 파일 빌드

```powershell
npm run check
npm test
npm run build:exe
```

- `npm run build:exe`는 `esbuild` + Node.js SEA + .NET WinForms 트레이 래퍼를 결합해 `dist/Security-Watch.exe` 단일 파일을 생성합니다. (Windows + Node.js 22.13 이상 필요)
- `dist/`, `build/`, `node_modules/`, `.env`, `config/systems.json`, `data/*.sqlite`, `logs/*.log`는 `.gitignore`로 제외됩니다.

---

## 보안 및 유의사항

### 내 컴퓨터 안에서만 실행됩니다

대시보드는 `127.0.0.1`(localhost, 루프백 주소)에서 실행됩니다. 기본 설정에서는 이 프로그램을 켠 컴퓨터에서만 접속할 수 있고, 같은 사내망의 다른 컴퓨터도 접속할 수 없습니다.

등록한 시스템과 버전은 `config/systems.json`에, 수집한 공지와 처리 기록은 `data/`에 저장됩니다. 두 곳 모두 git에 올라가지 않도록 제외되어 있습니다.

![Security Watch 데이터 흐름: 시스템 정보는 내 PC에 저장되고, KISA에는 기술 이름, NVD에는 CVE 번호만 보냅니다](docs/data-flow.svg)

공지를 가져오려면 인터넷에 연결해야 하며, 이때 밖으로 보내는 정보는 다음과 같습니다.

| 받는 곳 | 보내는 정보 | 보내는 때 |
|---|---|---|
| KISA 보호나라 (`www.boho.or.kr`) | 공지 조회 요청, 새로 등록한 **기술 이름**(검색어) | 공지를 수집할 때, 새 기술을 저장할 때 |
| NVD (`services.nvd.nist.gov`) | 수집한 공지의 CVE 번호 (API 키를 설정했다면 키 포함) | 심각도 점수를 조회할 때. `NVD_LOOKUP=false`로 끌 수 있습니다. |
| 직접 설정한 메일 서버 | 공지 제목, 관련 기술의 이름과 버전, 시스템 이름 | `.env`에 SMTP를 설정했을 때만 |

**시스템 이름과 버전은 KISA와 NVD로 보내지 않습니다.** 다만 복사한 보고서를 ChatGPT 같은 외부 서비스에 붙여넣으면 그 내용은 회사 밖으로 나갑니다.

### 직접 확인하는 방법

위 내용은 소스 코드와 명령으로 직접 확인할 수 있습니다. 사용 통계나 오류 정보를 수집해 보내는 코드는 없습니다.

| 확인할 것 | 명령 | 나와야 하는 결과 |
|---|---|---|
| 내 컴퓨터에서만 접속되는지 | macOS: `lsof -nP -iTCP:3080 -sTCP:LISTEN`<br>Windows: `netstat -ano \| findstr :3080` | 주소가 `127.0.0.1:3080` |
| 코드에 적힌 외부 주소 | `git grep -nE "https?://" -- src public` | KISA, NVD, 화면 아래 원작자 GitHub 링크, 그리고 접속하지 않는 주소(SVG 규격, 이 서버 자신의 주소) |
| 설치하는 패키지의 알려진 취약점 | `npm audit` | `found 0 vulnerabilities` (2026-12-16 확인) |

관리자 권한을 요청하는 코드는 없습니다. Windows 시작프로그램에는 `scripts/startup-register.bat`을 직접 실행했을 때만 등록되며, `scripts/startup-unregister.bat`으로 해제할 수 있습니다. macOS도 `scripts/mac/install-launch-agent.sh`를 직접 실행했을 때만 `~/Library/LaunchAgents/com.securitywatch.agent.plist`가 생기며, `scripts/mac/uninstall-launch-agent.sh`로 해제할 수 있습니다.

### 주의할 점

- `HOST`를 `0.0.0.0` 등으로 바꾸면 다른 컴퓨터에서도 접속할 수 있습니다. 로그인 기능이 없으니 필요한 경우가 아니면 기본값을 유지하세요.
- 별도의 인증/HTTPS 구성 없이 외부 네트워크에 공개하지 마세요.
- 서버는 허용 목록(`127.0.0.1`, `localhost`, `ALLOWED_HOSTS`) 외 `Host` 헤더를 차단하고(DNS 리바인딩 방지), 상태 변경 요청(`POST`/`PUT`/`PATCH`)은 동일 출처(`Origin`)만 허용합니다(CSRF 방지).
- KISA 보안공지 키워드 매칭과 자동 버전 계산은 참고용이며, 실제 취약 여부 및 패치 적용 범위는 원문과 제조사 권고사항을 함께 확인해야 합니다.

---

## 라이선스

[MIT License](LICENSE)
