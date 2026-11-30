# Rium Download MCP

유튜브 및 일반 사이트의 영상·음원·사진과 Instagram 일괄 기능을 지원합니다.

확장과 도우미가 설치된 브라우저에서 MCP 연결을 자동으로 시작합니다. 브라우저가 실행 중일 때 기존 다운로드 대기열을 AI 도구에서 사용할 수 있습니다. 트레이나 OS 상시 서비스는 설치하지 않으며 브라우저 종료 또는 명시적인 연결 종료 시 요청을 받지 않습니다. 한 설치 폴더에서는 한 브라우저만 연결할 수 있습니다.

## Codex

팝업에 표시되는 `command`와 `args`를 Codex의 MCP 서버 설정에 등록합니다. Codex CLI에서는 다음 형태를 사용합니다. 경로는 팝업이 표시한 실제 값으로 바꾸세요.

```text
codex mcp add rium-download -- <command> <args...>
```

또는 Codex 설정의 TOML 형식으로 등록합니다. 아래 경로는 예시입니다.

```toml
[mcp_servers.rium-download]
command = '/path/to/rium-download-host'
args = ['--mcp', '/path/to/connection.json']
```

Windows 경로는 TOML 작은따옴표 문자열을 사용하면 역슬래시를 그대로 쓸 수 있습니다. 개발 설치는 `command`가 Python이고 `args`에 `host.py`도 포함됩니다. 팝업의 설정을 그대로 옮기세요. 표준 패키지에서는 Python을 따로 설치하지 않습니다.

## Aside

stdio MCP 클라이언트가 있으면 팝업의 동일한 설정을 사용할 수 있습니다. 현재 확인한 Aside CLI에는 외부 MCP 서버를 등록하는 명령이 없으므로, Aside의 외부 MCP 클라이언트 등록까지 검증되었다고 보장하지 않습니다.

Aside 에이전트가 로컬 명령을 실행할 수 있는 경우 동일한 연결과 도구를 아래 진입점으로 사용할 수 있습니다. 이 진입점은 MCP stdio 자체가 아니라 같은 브라우저 연결에 요청을 전달하는 CLI입니다.

```text
<host> --mcp-call <connection.json> instagram_tabs "{}"
<host> --mcp-call <connection.json> download_status "{}"
```

개발 설치라면 `<host>` 대신 팝업의 Python 실행파일과 `host.py` 경로를 함께 사용합니다. 인수는 사용 중인 셸의 JSON 인용 규칙에 맞춰 전달하세요. 로그인 쿠키·비밀번호를 명령에 넣지 않습니다.

## 일괄 다운로드 순서

1. 사용할 로그인 계정으로 Instagram에 로그인하고 대상 계정의 프로필 또는 릴스 탭을 엽니다. MCP는 계정을 전환하거나 로그인 정보를 내보내지 않습니다.
2. `instagram_tabs`로 대상 탭 ID와 계정 이름을 확인합니다.
3. `instagram_collect`에 `tabId`, `username`, `limit`을 전달합니다. 기본/최대 100개이며 선택한 탭을 스크롤합니다. 한 번의 수집은 최대 25회 화면 확인, 약 45초입니다.
4. 반환된 링크 목록과 `collectionId`를 검토한 뒤, 사용자의 요청 범위에 맞게 `instagram_download`를 호출합니다. `mode`는 `video`, `audio`, `photo`, `all`입니다. 혼합 캐러셀은 `mode: all`, `carousel: true`를 사용합니다.
5. `download_status`에서 항목별 결과를 확인합니다. `download_cancel` 또는 팝업의 **일괄 다운로드 중지**로 해당 일괄 작업만 취소할 수 있습니다.

기존 음원 추출, 항목별 진행률과 취소를 사용합니다. 확장 팝업에서 사용자가 폴더를 선택했다면 `destination: selected`로 그 폴더를 사용할 수 있습니다. 기본값은 브라우저 다운로드 폴더이며 수동 저장 설정은 변경하지 않습니다. `instagram_story_download`는 열린 스토리·하이라이트 탭과 계정 이름을 받습니다. `instagram_retry`는 종료된 작업의 실패 항목을 재시도합니다. 새 항목은 대기목록 위에 표시하지만 실제 처리 순서는 먼저 접수한 순서입니다. 일괄 작업은 게시물 한 개를 준비하고 다운로드가 끝난 다음 다음 게시물로 이동하므로 서명된 미디어 주소를 장시간 쌓아두지 않습니다. 탐색용 비활성 탭 하나를 만들고 작업 후 그 탭만 닫습니다.

## 범위와 제한

- 게시물·릴스 링크를 수집합니다. 프로필의 모든 영상을 빠짐없이 가져온다고 보장하지 않습니다. 반환값의 `complete`는 항상 `false`이며 중단 이유를 별도로 제공합니다. 더 필요하면 현재 스크롤 위치에서 다시 수집할 수 있습니다.
- 한 수집 안의 같은 게시물 링크는 중복 제거합니다. 정리 폴더 사용 시 선택한 폴더의 파일 또는 브라우저의 완료 이력을 확인합니다. 브라우저 완료 이력에 없는 파일은 중복으로 식별하지 못할 수 있지만 덮어쓰지는 않습니다.
- 캐러셀 및 스토리·하이라이트는 화면에 표시된 항목을 순서대로 확인합니다. 항목 전환이나 마지막 항목을 확인할 수 없으면 미완료로 보고합니다. 스토리 자동 전환, 사이트 구조 변경, 접근 제한과 재생 형식에 따라 일부 항목이 누락될 수 있습니다.
- 수집 목록은 브라우저 메모리에 최대 10개, 1시간 동안 유효합니다. 확장을 재시작하면 목록과 일괄 작업 정보가 사라집니다. 기존 다운로드 큐는 기존 복구 정책을 따릅니다.
- 로그인·CAPTCHA·활동 제한 화면이 감지되면 자동 재시도하거나 우회하지 않고 중단합니다. 모든 형태의 제한 화면을 감지한다고 보장하지 않습니다.
- 개별 영상 취소는 그 항목만 취소합니다. 뒤의 게시물까지 중지하려면 일괄 작업 중지를 사용하세요.
- MCP 연결 해제는 일괄 작업을 중지합니다. 그 외 수동 다운로드는 유지됩니다. 업데이트는 수집/일괄 작업 중 차단합니다.
- 실제 Instagram 계정 및 Mac 브라우저 전체 동작 검증은 별도 필요합니다.

## 연결 보안

MCP는 [표준 stdio 전송](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)을 사용합니다. 내부 브라우저 연결은 127.0.0.1 임의 포트와 세션 토큰을 사용하며, 웹 Origin이 있는 요청·잘못된 Host·인증 없는 요청을 거부합니다. 토큰은 설치 폴더의 `tmp/mcp` 안에 두고 팝업이나 로그에는 출력하지 않습니다. macOS 파일 권한은 사용자 전용이며 Windows는 사용자 설치 폴더의 접근 권한을 상속합니다. 같은 OS 사용자 권한으로 실행되는 프로그램은 연결할 수 있으므로 신뢰하는 클라이언트에만 등록하세요.


## 유튜브와 열린 플레이어 CLI

설치된 `rium-download youtube-tabs`에서 탭을 확인하고 `rium-download youtube --tab <ID> --mode video` 또는 `--mode audio`를 사용합니다. 다른 지원 사이트는 `rium-download media-tabs` 후 `rium-download media --tab <ID> --mode video`로 기존 최고 화질 자동 선택 경로를 사용합니다. 선택적 `--frame <ID>`도 지원합니다. 일반 HTTP(S) 사이트는 기본 접근 대상이며 기존 사이트 표시 스위치는 화면 버튼에만 적용됩니다. `open`, `inspect`, `select`로 URL과 파일을 선택할 수 있습니다.

`status`, `wait-item --id <ID>`, `cancel-item --id <ID>`, `show-item --id <ID>`, `remove-item --id <ID>`로 기존 대기열 항목을 관리합니다. `save-mode` 또는 `save-mode default|ask`는 기존 브라우저 저장 방식 설정을 조회·변경합니다. 다운로드 완료/파일 검사는 별도로 확인해야 합니다.


## URL 열기와 화질 선택

`rium-download open <URL>`로 HTTP(S) 페이지를 비활성 탭에 열고, 페이지 로딩을 확인합니다. `rium-download inspect --tab <ID> --mode video` 또는 `--mode audio`로 목록을 확인한 뒤 `rium-download select --inspection <ID> --index <번호>`로 선택합니다. 목록은 120초, 1회 사용이며 탭 이동 시 무효화됩니다. 영상의 서명된 실제 주소는 목록에 출력하지 않습니다. 유튜브 도우미가 노출하는 항목은 기존 최고 화질 자동 선택 하나입니다.

격리 Edge와 프로젝트 안의 2초 시험 영상으로 CLI → 테스트 연결 → 실제 확장 → 다운로드 큐 → 파일 저장을 검사했습니다. MP4 바이트 해시와 AAC 패킷 해시가 원본과 일치했습니다. 테스트 연결은 격리 시험용 HTTP 중계이며, 사용자의 실제 native messaging 경로는 이번 파일 저장 검사에 포함하지 않았습니다.


## 사진과 사이트 접근

HTTP(S) 사이트에서 확장이 기본 활성화됩니다. 현재 사이트와 전역 버튼 표시 설정은 화면에 보이는 버튼만 제어합니다. 브라우저 내부 페이지나 접근이 제한된 페이지는 사용할 수 없습니다. 일반 페이지에서는 팝업의 **사진 확인**, 또는 `rium-download inspect --tab <ID> --mode photo`와 `select`로 화면에 표시된 이미지 파일을 고를 수 있습니다. `media --tab <ID> --mode photo`는 첫 항목을 저장합니다. 브라우저가 실제 표시 중인 HTTP(S) 이미지 소스를 사용하므로 배경 이미지, blob URL, 미표시 원본과 DRM·사이트 제한은 별도로 지원하지 않습니다.

AI 요청은 기본적으로 브라우저 다운로드 폴더를 사용합니다. 사용자가 팝업에서 선택한 폴더를 지정할 수도 있으며 수동 저장 방식은 그대로 보존됩니다. 현재 개발본의 실제 서비스·플랫폼별 성공을 보장하지 않으며 Instagram·X 실사용과 Mac 전체 동작은 별도 검증이 필요합니다.


## 함께 제공되는 CLI와 Codex 스킬

설치 폴더의 `skills/rium-download`에는 스킬과 Python CLI 스크립트가 포함됩니다. 스킬을 Codex에서 사용하려면 해당 폴더를 Codex의 사용자 스킬 위치에 복사하고 새 세션에서 불러오세요. 기존 동명 스킬이 있다면 먼저 비교하세요. AI 도구 설정은 설치기가 자동으로 바꾸지 않습니다.

Python 없이 CLI를 쓰려면 팝업에 표시되는 도우미 실행파일에 `--cli`와 명령을 전달합니다. 예를 들면 `<도우미 실행파일> --cli doctor` 또는 `<도우미 실행파일> --cli inspect --tab <ID> --mode photo`입니다. 실행파일의 정확한 경로는 설치/업데이트 버전에 따라 바뀔 수 있으므로 확장 팝업에서 확인하세요. Python 3가 설치된 경우 `skills/rium-download/scripts/rium_download.py`도 직접 실행할 수 있습니다.
