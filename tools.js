/* 업무도구함 목록. 담당자의 꾸미기 화면에서 바꿉니다. 비밀번호나 개인정보는 적지 않습니다(누구나 볼 수 있는 파일). */
window.TOOLBOX =
{
  "v": 1,
  "rev": 2,
  "savedAt": "2026-12-24",
  "categories": [
    {
      "name": "사진",
      "color": "stone",
      "art": "photo-stamp"
    },
    {
      "name": "명단·엑셀",
      "color": "leaf",
      "art": "roster-clean"
    },
    {
      "name": "인쇄물",
      "color": "blush",
      "art": "cert"
    },
    {
      "name": "큰 화면",
      "color": "lime",
      "art": "meal-queue"
    },
    {
      "name": "문서·PDF",
      "color": "mint",
      "art": "pdf-tool"
    },
    {
      "name": "계산",
      "color": "moss",
      "art": "calc"
    },
    {
      "name": "묻기·글쓰기",
      "color": "pale",
      "art": "eval-bot"
    },
    {
      "name": "예약·접수",
      "color": "wheat",
      "art": "book"
    }
  ],
  "tools": [
    {
      "id": "meal-queue",
      "status": "on",
      "task": "번호 부르기",
      "name": "순번 안내판",
      "cat": "큰 화면",
      "privacy": "online",
      "art": "meal-queue",
      "icon": "utensils",
      "added": "2026-12-05",
      "desc": "모니터에 지금 부를 번호를 크게 띄웁니다. 경로식당 입장, 접수번호, 상담 대기처럼 순서대로 부르는 곳 어디든 제목만 바꿔 쓰세요.",
      "keywords": "경로식당 번호표 대기번호 대기 순서 순번 접수번호 상담 호출 카운터 모니터 TV 배식 행사 번호판 대기표 순번표 전광판 줄 세우기 번호 띄우기 몇 번까지",
      "badges": [
        {
          "i": "monitor",
          "t": "TV·모니터용"
        },
        {
          "i": "zap",
          "t": "모든 화면 실시간 반영"
        }
      ],
      "steps": [
        "모니터나 TV에서 ‘안내 화면’을 열고 오른쪽 아래 ‘전체 화면’을 누릅니다.",
        "담당자는 휴대폰이나 PC에서 ‘관리 화면’을 열고 비밀번호를 넣습니다.",
        "관리 화면 ‘화면 문구’에서 경로식당·접수 창구 등을 골라 ‘화면에 적용’을 누르면 제목이 바뀝니다.",
        "큰 번호판을 누르면 +1, 오른쪽 클릭(휴대폰은 길게)하면 −1 됩니다."
      ],
      "links": [
        {
          "label": "안내 화면",
          "href": "https://yonginkwon-ops.github.io/ccnoin-meal-queue/",
          "primary": true
        },
        {
          "label": "관리 화면",
          "href": "https://yonginkwon-ops.github.io/ccnoin-meal-queue/#admin",
          "pin": true
        }
      ],
      "reports": [
        "번호가 안 바뀌어요",
        "화면이 안 열려요",
        "비밀번호가 안 맞아요"
      ]
    },
    {
      "id": "photo-stamp",
      "status": "on",
      "task": "사진에 날짜 찍기",
      "name": "사진 날짜 도장",
      "cat": "사진",
      "privacy": "local",
      "art": "photo-stamp",
      "icon": "camera",
      "added": "2026-11-18",
      "desc": "사진을 넣으면 왼쪽 아래에 날짜·요일과 사업명을 찍어 저장합니다. 결과보고서 사진 정리에 쓰세요.",
      "keywords": "사진 날짜 도장 결과보고 증빙 사업명 워터마크 일괄 날짜찍기 사진정리 보고서 타임스탬프 사진대지 글씨 넣기 행사사진",
      "badges": [
        {
          "i": "shield",
          "t": "사진은 내 기기에서만 처리"
        },
        {
          "i": "layers",
          "t": "여러 장 한 번에"
        }
      ],
      "steps": [
        "‘열기’를 누르고 ‘사진 올리기’로 사진을 고릅니다. PC에서는 화면에 끌어다 놓아도 돼요. (여러 장 가능)",
        "날짜를 사진 찍은 날로 바꾸고, 필요하면 사업명을 적습니다. (처음에는 오늘 날짜예요)",
        "‘이 사진 저장’이나 ‘모든 사진 저장’을 누르면 PC는 다운로드 폴더에 저장되고, 휴대폰은 저장할 곳을 고르는 창이 열립니다."
      ],
      "links": [
        {
          "label": "열기",
          "href": "stamp.html",
          "primary": true
        }
      ],
      "reports": [
        "사진이 안 올라가요",
        "날짜가 이상하게 찍혀요",
        "저장이 안 돼요"
      ]
    },
    {
      "id": "pdf-tool",
      "status": "on",
      "task": "PDF 합치고 나누기",
      "name": "PDF 도구",
      "cat": "문서·PDF",
      "privacy": "local",
      "art": "pdf-tool",
      "icon": "files",
      "added": "2026-12-05",
      "desc": "PDF 합치기·나누기, 쪽 회전·삭제·순서 바꾸기, 사진을 PDF로, PDF를 사진으로, 쪽 번호 넣기를 한곳에서 합니다.",
      "keywords": "pdf 피디에프 합치기 병합 나누기 분할 쪽 페이지 추출 회전 삭제 순서 사진 이미지 jpg 변환 쪽번호 페이지번호 공문 증빙 서류 스캔 영수증 합본 묶기 빼기 쪽 빼기 스캔본 한 파일로 쪽수 넣기",
      "badges": [
        {
          "i": "shield",
          "t": "파일은 내 기기에서만 처리"
        },
        {
          "i": "monitor",
          "t": "바탕화면에 바로 저장(크롬·엣지)"
        }
      ],
      "steps": [
        "‘열기’를 누르고 위쪽에서 할 일(합치기, 나누기, 쪽 정리, 사진→PDF, PDF→사진, 쪽 번호)을 고릅니다.",
        "파일을 눌러서 고르거나 끌어다 놓고, 순서·쪽을 고른 뒤 저장 버튼을 누릅니다.",
        "저장 창이 바탕화면으로 열리면 ‘저장’만 누르세요. (크롬·엣지 기준, 다른 브라우저는 다운로드 폴더)"
      ],
      "links": [
        {
          "label": "열기",
          "href": "pdf.html",
          "primary": true
        }
      ],
      "reports": [
        "파일이 안 들어가요",
        "저장이 안 돼요",
        "너무 느려요"
      ]
    },
    {
      "id": "eval-bot",
      "status": "on",
      "task": "평가지표 물어보기",
      "name": "2027 평가지표 도우미",
      "cat": "묻기·글쓰기",
      "privacy": "ai",
      "art": "eval-bot",
      "icon": "bot",
      "added": "2026-12-05",
      "desc": "2027년 노인복지관 평가지표 원문을 찾아 배점·평가기준·준비할 확인자료를 근거 쪽수와 함께 정리해 주는 질문 봇입니다.",
      "keywords": "평가 평가지표 시설평가 2027 사회복지시설평가 챗봇 봇 AI 클로드 질문 배점 확인자료 중앙사회서비스원 직원교육 교육시간 점수 만점 기준 지표 서류",
      "badges": [
        {
          "i": "chat",
          "t": "물어보면 정리해 답함"
        },
        {
          "i": "shield",
          "t": "내 Claude 계정으로 사용"
        }
      ],
      "steps": [
        "처음 한 번만: ‘Claude 로그인’을 눌러 내 계정으로 로그인하세요. 계정이 없으면 구글 계정이나 이메일로 1분이면 가입됩니다.",
        "‘도우미 열기’를 누르고 궁금한 것을 바로 물어보세요. 처음 한 번만 허용을 묻는 창이 뜨면 ‘허용’을 누릅니다.",
        "“직원교육 몇 시간 인정돼?”처럼 편하게 묻거나, 왼쪽 지표 목록을 누르세요. (답은 각자 자기 Claude 계정의 사용량으로 만들어져요)",
        "답 끝의 ‘근거: PDF ○쪽’으로 원문을 꼭 확인하세요. 공식 확인이 필요하면 ‘공식 평가 AI’나 중앙사회서비스원(02-2271-9058)에 문의하세요."
      ],
      "links": [
        {
          "label": "도우미 열기",
          "href": "https://claude.ai/artifact/Xt4CqXni6pmUSbyEV434Zc",
          "primary": true
        },
        {
          "label": "Claude 로그인",
          "href": "https://claude.ai/login",
          "pin": true
        },
        {
          "label": "공식 평가 AI",
          "href": "https://w4c.ai.kr/"
        }
      ],
      "reports": [
        "로그인이 안 돼요",
        "답이 안 나와요",
        "답이 틀린 것 같아요"
      ]
    },
    {
      "id": "roster-clean",
      "status": "on",
      "task": "이용자명부 정리하기",
      "name": "이용자명부 정리기",
      "cat": "명단·엑셀",
      "privacy": "local",
      "art": "roster-clean",
      "icon": "table",
      "added": "2026-12-21",
      "desc": "프로그램에서 내려받은 경로식당 이용자명부 엑셀을 올리면, 페이지마다 반복되는 머리글과 빈 줄을 찾아 체크해 드립니다. 직접 확인하고 저장하면 명단만 남은 엑셀이 생깁니다.",
      "keywords": "경로식당 이용자명부 명단 엑셀 xlsx 정리 머리글 반복 삭제 dr-tech 프로그램 출석 출석부 이용자번호 순번 빈줄 빈 줄 지우기 경로식당명단 닥터테크",
      "badges": [
        {
          "i": "shield",
          "t": "파일은 내 기기에서만 처리"
        },
        {
          "i": "zap",
          "t": "순번 빠짐 자동 확인"
        }
      ],
      "steps": [
        "프로그램(dr-tech)에서 이용자명부를 엑셀로 내려받습니다.",
        "‘열기’를 누르고 엑셀 파일을 고르거나 화면에 끌어다 놓습니다.",
        "지울 줄이 미리 체크돼 있어요. 맞는지 보고, 표에서 줄을 눌러 더하거나 뺍니다.",
        "‘확인했어요, 저장하기’를 누르면 ‘원래이름_정리.xlsx’로 저장됩니다. 원본은 바뀌지 않아요."
      ],
      "links": [
        {
          "label": "열기",
          "href": "roster.html",
          "primary": true
        }
      ],
      "reports": [
        "파일이 안 들어가요",
        "명단이 잘못 지워져요",
        "저장이 안 돼요"
      ]
    }
  ]
}
;
