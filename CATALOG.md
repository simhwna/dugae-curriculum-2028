# 2028 수능 강좌와 교재 갱신

`data/catalog.sqlite3`는 공개 카탈로그 원본입니다. `items`는 현재 상태, `history`는 변경이 일어난 레코드의 전후 값, `coverage`는 판매처별 조사 범위와 실패 기록을 저장합니다. 사이트는 브라우저에서 `data/catalog.json`을 읽고, 같은 데이터를 `data/verified-courses.csv`에서도 확인할 수 있습니다. 로그인한 학습 계획과 비로그인 브라우저 데이터는 이 저장소에 올리지 않습니다.

## 공식 출처

| 코드 | 출처 | 확인 범위 |
| --- | --- | --- |
| mega | [메가스터디 강좌·교재 찾기](https://www.megastudy.net/lecbookSearch/main.asp) | 고3·N수 강좌 검색과 강사별 상품 상세 및 일정 |
| daesung | [대성마이맥](https://m.mimacstudy.com/main/main.ds) | 예비 고3·N수 강좌 검색, 신규 강좌·교재, 과목별 강좌와 상세 |
| etoos | [이투스 신규 수능 강좌](https://www6.etoos.com/lecture/promotion/2024/01/lecture/?areacd=0001&pview=tab&tabnum=1) | 국어 0001, 영어 0002, 수학 0003, 사회 0004, 과학 0005 및 강사별 강좌 |
| books | [시대인재북스 도서](https://www.sdijbooks.com/books/main) | 2028 도서 시리즈와 개별 상품 |
| sdijlive | [시대인재 라이브 개설강좌](https://www.sdijon.com/course/curriculum) | 공개 고3 시간표 및 수강 신청 상세 |
| mive | [대인라](https://www.mimacstudy.com/mive/miveMain.ds) | 대성인라이브 고3·N수 개강 및 접수 공지 |

## 자동 조사 입력

1. 공식 페이지의 공개 상품이나 개강 공지로 제목, 판매 상태, 대상 학년도, 강사, 과목, 확인 가능한 가격과 시작 시간을 확인합니다. 오래된 색인, 추정 가격, 페이지 조회 실패는 변경 근거로 사용하지 않습니다. 상품이 여러 페이지에 있으면 공식 상품 식별자가 가장 명확한 링크를 증거로 사용합니다.
2. 공개된 전체 범위를 확인할 수 있었는지 기록합니다. 명확한 조사 범위만 `complete`로 기록하고, 일부 상품만 확인했으면 `partial`, 접근이나 공개 목록 확인에 실패했으면 `unavailable`로 기록합니다. 게시된 2027 자료를 2028 상품으로 치환하지 않습니다. 확인이 불가능하거나 누락된 항목은 기존 상태 그대로 유지합니다.
3. `data/catalog.json`과 직전 입력의 기존 식별자를 확인합니다. 소스 키는 가능하면 판매처 상품 ID를 사용합니다. 식별자가 없는 상품은 판매처 내에서 안정적인 강사·상품 단위 키를 사용합니다. 새 근거가 기존 레코드와 같은 상품이라는 것이 확인되면 `existingId` 또는 그 상품의 기존 `sourceKey`를 재사용합니다. 한 커리큘럼이 여러 개별 상품을 포괄하는 경우 개별 상품에 커리큘럼 전체 ID를 재할당하지 않습니다.
4. 영구적으로 내려간 상품은 판매처가 종료를 명시했고 기존 레코드의 동일성이 확인된 경우에만 `archived`로 처리합니다. `closureConfirmed: true`와 구체적인 `evidenceNote`가 필요합니다. 품절과 재입고 예정은 판매 종료로 취급하지 않습니다. 종료된 레코드는 공개 탐색에서 빠지고 기존 개인 계획에도 표시할 수 있도록 식별자를 유지합니다.
5. `data/updates/YYYY-MM-DD-<고유명>.json`을 한 파일로 제출합니다. 이미 제출한 파일은 수정하지 않습니다. `id`, `date`, `coverage`, `items`가 필요합니다. 강좌 금액은 `강좌 120,000원 / 교재 25,000원` 형식을 씁니다. 공개 근거에서 값을 확인할 수 없는 경우 `price`를 생략합니다. 학습 범위나 가격은 판매처 기준 항목만 포함합니다.
6. 공식 페이지에서 2028 수능 대비로 확인된 상품만 수록합니다. 고3 수강 대상 표기만으로 학년도를 판단하지 않습니다. 공식 OT 버튼을 통해 로그인 없이 접근할 수 있는 재생 페이지 또는 공개 영상 URL을 확인하면 강좌의 `otUrl`에 기록합니다. 상품 페이지, 로그인 전용 영상, 만료 링크는 OT 재생 주소로 저장하지 않습니다.
7. GitHub Actions 실행 결과와 카탈로그 반영 여부를 확인합니다. 오류 시 검증 전 상태를 유지하고 사용자에게 누락 범위와 원인을 알립니다.

`items`의 필드는 `source`, `sourceKey`, `academicYear`, `subject`, `kind`, `name`, `teacher`, `status`, `evidenceUrl`입니다. 선택 필드는 `existingId`, `category`, `areas`, `price`, `sessions`, `evidenceNote`, `closureConfirmed`입니다. 과목은 `ko`, `ma`, `en`, `so`, `sc`, `hi`, `other`입니다. 플래너는 기존 5개 과목을 표시하며 검증 CSV에는 확인한 한국사 등도 수록합니다. 새 항목은 사용자 선택을 변경하지 않습니다.

로컬 반영은 `python3 scripts/catalog.py`로 실행합니다. 초기 재구축에는 `--seed catalog.json`을 함께 사용합니다. 변경 파일과 스냅샷은 같은 공개 저장소에서 버전 관리됩니다.
