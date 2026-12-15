import re
from unicodedata import normalize


CATEGORIES = {
    "ko": ["개념/기초", "기출", "EBS", "N제/주간지", "파이널"],
    "ma": ["개념/기초", "실전 개념/스킬", "기출", "N제"],
    "en": ["기출", "EBS", "듣기", "단어", "문법", "독해"],
    "so": ["개념/기초", "실전 개념/스킬", "기출", "EBS", "N제"],
    "sc": ["개념/기초", "실전 개념/스킬", "기출", "EBS", "N제"],
}
FILTER_AREAS = {
    "ko": ["독서와 작문", "문학", "화법과 언어"],
    "ma": ["대수", "미적분1", "확률과 통계", "공통수학", "중학수학"],
    "en": ["듣기", "독해", "어휘"],
    "so": ["윤리", "지리", "경제", "법/사회"],
    "sc": ["물리", "화학", "생명과학", "지구과학"],
}
AREA_PATTERNS = {
    "ko": [r"독서|비문학|작문|독해", r"문학|시가|소설|운문|산문", r"화법|언어|언매|문법|어휘"],
    "ma": [r"대수|수학\s*[1Ⅰ](?!\d)|지수|로그|삼각함수|수열",
           r"미적분\s*[1ⅠIl](?![1ⅠIl\d])|수학\s*[2Ⅱ](?!\d)|극한|미분|적분|연속",
           r"확률\s*과\s*통계|확통|경우의\s*수|확률분포|통계"],
    "en": [r"듣기|청해|LISTEN", r"독해|문법|어법|구문|해석|문장|GRAMMAR", r"어휘|단어|보카|VOCA|숙어|워드마스터"],
    "so": [r"윤리|사상|도덕|정의|행복", r"지리|지형|기후|지도|공간|지역|환경",
           r"경제|시장|금융|무역|자본|기업", r"법\s*[/·]?\s*사회|법과\s*사회|정치|인권|문화|사회문제|사회문화|국제"],
    "sc": [r"물리|역학|전기|전자기|자기장|운동|힘의|에너지\s*전환",
           r"화학|물질|화학반응|산화|환원|산염기|중화|주기율|원소",
           r"생명|생물|유전|세포|생태|자연선택|진화",
           r"지구|천문|우주|기후|지질|판구조|별의|태양계"],
}
SUBJECT_NAMES = {
    "ko": r"(?:개정\s*)?국어", "ma": r"(?:개정\s*)?수학",
    "en": r"(?:개정\s*)?영어", "so": r"통합\s*사회", "sc": r"통합\s*과학",
}

EXAM_YEAR = re.compile(r"(?<!\d)20(?:27|28)(?!\d)\s*(?:학년도)?\s*(?:수능\s*대비|대비)?", re.I)
EBS = re.compile(r"\bEBS\b|연계교재|수능\s*특강|수능\s*완성|수특|수완|RE\s*:\s*BS", re.I)
EBS_LINKED_BOOK = re.compile(r"^(?:EBS\s+)?수능\s*(?:특강|완성)(?:\s|$)", re.I)
PAST = re.compile(r"기출|수분감|강기분|새기분|기출생각집|한완기|평가원.{0,8}분석|PAST\s*PAPER", re.I)
PRACTICE = re.compile(r"N\s*제|주간지|월간지|일일\s*학습|문제\s*풀이|문제집|DRILL|워드마스터.*TEST", re.I)
FINAL = re.compile(r"파이널|\bFINAL\b|직전\s*정리|우기분|마무리", re.I)
ADVANCED = re.compile(r"실전\s*(?:개념|도구|스킬)|풀이\s*(?:도구|전략|스킬)|심화\s*(?:개념|적용)|(?:^|\s)뉴런(?:\s|$)|SPEED\s*PACK|고난도\s*개념", re.I)
MOCK = re.compile(r"모의\s*고사|하프\s*모고|(?:^|[\s\[(/])실모(?:$|[\s\])/.])|킬링\s*캠프|KILLING\s*CAMP|다상다독|MOCK\s*(?:EXAM|TEST)", re.I)
ONE_OFF = re.compile(r"일회성|1회\s*완성|한\s*번에\s*끝내는\s*특강|단발|예시\s*문항.{0,18}(?:분석|해설)|수능\s*언박싱|수능\s*총평|무료\s*특강", re.I)



MATH_PREP = {
    "공통수학": re.compile(r"공통\s*수학\s*(?:[12ⅠⅡ]|I{1,2})?|고\s*1(?:\s*수학)?|꼭잡공", re.I),
    "중학수학": re.compile(r"중학\s*(?:수학|도형)?|중등\s*수학|NOBAE\s*도형", re.I),
}
PASS_PRICE_NOTE = re.compile(r"(?:^|\s+[·/]\s+)(?:메가|대성|이투스)\s*패스\s*(?:포함|적용)(?=$|\s+[·/]\s+)")

def category_label(label):
    return "실전 개념/스킬" if label == "실전개념/스킬" else label


def integrated_linked_book(item):
    return (
        item.get("subject") in {"so", "sc"}
        and item.get("store") == "EBS"
        and not item.get("lecture")
        and EBS_LINKED_BOOK.match(normalized_title(item.get("name", ""))) is not None
    )


def category_for(item):
    subject = item.get("subject")
    if integrated_linked_book(item):
        return "EBS"
    if subject in {"ma", "so", "sc"} and re.search(r"기출\s*없는\s*기출", item.get("name", "")):
        return "N제"
    reviewed_category = item.get("categoryOverride")
    if reviewed_category in CATEGORIES.get(subject, []):
        return reviewed_category
    name = item.get("name", "")
    original = category_label(item.get("category", ""))
    info = f"{name} {original}"
    if item.get("store") == "EBS" and subject in {"ma", "so", "sc"}:
        return "N제" if re.search(r"^수능\s*(?:특강|완성)(?:\s|$)", name) else "개념/기초"
    if subject == "ko":
        if EBS.search(info):
            return "EBS"
        if FINAL.search(info):
            return "파이널"
        if PAST.search(info):
            return "기출"
        return "N제/주간지" if PRACTICE.search(info) else "개념/기초"
    if subject == "en":
        if EBS.search(info):
            return "EBS"
        if PAST.search(info):
            return "기출"
        sections = [
            ("듣기", r"듣기|LISTEN|청해"),
            ("단어", r"단어|어휘|VOCA|보카|숙어|영단어|워드마스터"),
            ("문법", r"문법|어법|GRAMMAR|GRAM\b"),
        ]
        for label, names in sections:
            if re.search(names, info, re.I) and not re.search(r"올인원|독해.*어법|해석.*어법|문법독해", name):
                return label
        areas = item.get("areas", [])
        return areas[0] if len(areas) == 1 and areas[0] in CATEGORIES["en"][2:] else "독해"
    if subject in {"ma", "so", "sc"}:
        if PAST.search(info):
            return "기출"
        if ADVANCED.search(info):
            return CATEGORIES[subject][1]
        return "N제" if PRACTICE.search(info) or FINAL.search(info) else "개념/기초"
    return original


def categories_for(item, primary):
    subject = item.get("subject")
    if integrated_linked_book(item):
        return ["EBS"]
    allowed = CATEGORIES.get(subject, [])
    labels = {category_label(label) for label in item.get("categories", []) + item.get("reviewedCategories", [])}
    labels.add(primary)
    name = item.get("name", "")
    if subject == "ko" and item.get("lecture"):
        if EBS.search(name) and PRACTICE.search(name):
            labels.update(("EBS", "N제/주간지"))
        if FINAL.search(name) and re.search(r"기출\s*(?:분석|정리)|(?<![가-힣])우기분", name):
            labels.update(("기출", "파이널"))
    if subject == "ko" and not item.get("lecture"):
        store = item.get("store", "")
        if (
            store == "상상" and re.search(r"이매진", name)
            or store == "이감" and "프리뷰" not in name and re.search(r"월간\s*간쓸개", name)
            or EBS.search(name) and PRACTICE.search(name)
        ):
            labels.update(("EBS", "N제/주간지"))
    if subject in {"so", "sc"}:
        if EBS.search(name):
            labels.add("EBS")
        if re.search(r"개념편\s*\+\s*기출편|기출(?:문제로|로)\s*(?:보는\s*)?개념\s*완성", name):
            labels.update(("개념/기초", "기출"))
    if subject == "en" and re.search(r"문법\s*독해|어법\s*[·&/+]\s*어휘", name):
        labels.update(("문법", "독해") if re.search(r"문법\s*독해", name) else ("문법", "단어"))
    if subject == "en" and primary == "기출" and item.get("store") == "시중 교재":
        labels.update(label for label in ("듣기", "독해") if label in name)
    return [label for label in allowed if label in labels]


def clean_catalog_price(price):
    filtered = PASS_PRICE_NOTE.sub("", price)
    if price == filtered:
        return price
    return re.sub(r"^\s*[·/]\s*", "", filtered).strip() or "개별 가격 미정"


AREA_TITLE_TAG = re.compile(r"(?:국어|수학|영어|통합사회[12ⅠⅡ]?|통합과학[12ⅠⅡ]?|독서와작문|독서|비문학|문학|화법과언어|화법과작문|언어와매체|화작|언매|화법|작문|언어|문법|대수|미적분[1ⅠI]?|확률과통계|확통|공통수학[12ⅠⅡ]?|중학수학|듣기|독해|어휘|단어|윤리|지리|경제|법과사회|법|사회|물리|화학|생명과학|지구과학)", re.I)
LEADING_TITLE_TAG = re.compile(r"^(?:\[([^\]]+)\]|［([^］]+)］|\(([^)]+)\)|<([^>]+)>)")
TITLE_EDGE = " ,;:·_–—-"


def normalized_title(title):
    cleaned = re.sub(r"\[\s*\]|\(\s*\)", "", EXAM_YEAR.sub("", title))
    cleaned = re.sub(r"\s+", " ", cleaned).strip(TITLE_EDGE)
    while cleaned:
        match = LEADING_TITLE_TAG.match(cleaned)
        if match:
            tag = next(value for value in match.groups() if value is not None)
            parts = [re.sub(r"\s+", "", part) for part in re.split(r"[+&·/,|]", tag)]
            if all(part.upper() in {"NEW", "수능대비", "28수능대비"} or AREA_TITLE_TAG.fullmatch(part) for part in parts):
                cleaned = cleaned[match.end():].strip(TITLE_EDGE)
                continue
        match = re.match(r"NEW\b", cleaned, re.I)
        if not match:
            break
        cleaned = cleaned[match.end():].strip(TITLE_EDGE)
    return cleaned or title



def short_title(title, subject):
    title = normalized_title(title)
    pattern = SUBJECT_NAMES.get(subject)
    if not pattern:
        return title
    cleaned = re.sub(r"[\[(]\s*(?:" + pattern + r")[\s\])]+", "", title)
    cleaned = re.sub(r"(?<![가-힣])(?:" + pattern + r")(?:은|는|의|를|을|을\s*위한)?(?![가-힣\dⅠⅡ])", "", cleaned)
    prefixes = {"ma": r"공통\s*수학", "so": r"통합\s*사회", "sc": r"통합\s*과학"}
    prefix = prefixes.get(subject)
    if prefix:
        cleaned = re.sub(r"(?:" + prefix + r")\s*(?:[12ⅠⅡ]|I{1,2}|l{1,2})(?:\s*[·&/]\s*(?:[12ⅠⅡ]|I{1,2}|l{1,2}))?(?!\d)", "", cleaned)
    cleaned = re.sub(pattern, "", cleaned)
    cleaned = re.sub(r"\[\s*\]|\(\s*\)|<\s*>", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(TITLE_EDGE)
    return cleaned or title


def filter_areas(item, category):
    subject = item.get("subject")
    options = FILTER_AREAS.get(subject, [])
    source = " ".join([item["name"], *item.get("areas", [])])
    explicit = item.get("filterAreas", [])
    if subject == "ma":
        if item.get("teacher") == "정승제":
            if re.search(r"수능에\s*꼭\s*필요한", item["name"]):
                return ["공통수학"]
            if re.search(r"도형\s*특강", item["name"]):
                return ["중학수학"]
        prep = [area for area, pattern in MATH_PREP.items() if area in explicit or pattern.search(source)]
        if prep:
            core_source = " ".join(item.get("areas", []))
            for pattern in MATH_PREP.values():
                core_source = pattern.sub("", core_source)
            core = [options[i] for i, pattern in enumerate(AREA_PATTERNS["ma"]) if re.search(pattern, core_source)]
            return core + prep
    if explicit:
        return [area for area in options if area in explicit]
    matches = [i for i, regex in enumerate(AREA_PATTERNS.get(subject, [])) if re.search(regex, source, re.I)]
    if matches:
        return [options[i] for i in matches]
    if subject == "en":
        return {"듣기": ["듣기"], "단어": ["어휘"], "기출": options, "EBS": options}.get(category, ["독해"])
    if subject == "ma":
        return [area for area in options if area not in MATH_PREP]
    if subject == "so" and re.search(r"통합사회\s*[1Ⅰ](?![2Ⅱ])", source):
        return ["윤리", "지리", "법/사회"]
    return options


def canonical_author(name):
    name = name.strip()
    if re.fullmatch(r"강은양(?:\s*[（(]?\s*KEY\s*국어\s*연구소\s*[）)]?)?", name, re.I):
        return "강은양"
    return name


def exclusion(item, academic_year):
    title = normalize("NFKC", item.get("name", ""))
    if re.fullmatch(r"시중\s*서점", item.get("store", "")):
        return "일반 서점"
    if item.get("store") == "시중 교재" and (academic_year != 2028 or item.get("lecture")):
        return "2028 수능 대비 시중 기출 교재 범위에 해당하지 않음"
    if academic_year and academic_year < 2028:
        return "이전 학년도"
    if MOCK.search(title):
        return "모의고사"
    if re.search(r"(?:한수|상상|바탕|이감).*(?:연간|올인원|완주|정규 프로그램).*?(?:패키지|프로그램)|상상\s*PASS", title, re.I):
        return "모의고사 포함 연간 패키지"
    if not item.get("lecture"):
        return ""
    generic = re.sub(r"[\[\]()·,/\s_–—-]", "", EXAM_YEAR.sub("", title))
    if re.fullmatch(r"(?:독서|문학|비문학|문법|언어|화법|작문|대수|확통|확률과통계|미적분[1I]?|통합사회|통합과학)?특강", generic, re.I):
        return "단순 특강"
    count = item.get("lessonCount")
    if count is None:
        match = re.search(r"(?:총\s*|^)([1-9]\d?)\s*(?:강|차시|회차)(?![의좌\d])",
                          f"{item.get('sourceNote', '')} {title}")
        count = int(match[1]) if match else None
    if count is not None and count <= 3:
        return "3강 이하"
    if ONE_OFF.search(title) and count is None:
        return "일회성 특강"
    return ""


def release_month(item, status):
    if status != "scheduled":
        return None
    if item.get("releaseOn"):
        return int(item["releaseOn"][5:7])
    for line in item.get("sessions", []) + [item.get("sourceNote", "")]:
        parsed = re.search(r"20\d{2}[-.]\s*(0?[1-9]|1[0-2])[-.]\d{1,2}|(?<!\d)(0?[1-9]|1[0-2])\s*월", line)
        if parsed:
            return int(parsed[1] or parsed[2])
    return None


def present(item, academic_year, status):
    if item.get("store") == "상상" and re.fullmatch(r"(?:월간\s*)?이매진(?:\s+EBS)?", normalized_title(item["name"])):
        item = {**item, "name": "이매진", "lecture": False, "areas": ["독서", "문학"]}
    category = category_for(item)
    area = item.get("areas", [])
    name = item.get("displayName", item["name"])
    search_names = list(dict.fromkeys(item.get("searchNames", []) + (
        [short_title(item["name"], item.get("subject"))] if "displayName" in item else []
    )))
    keep_offer = re.search(r"(?:공통\s*수학|통합\s*사회|통합\s*과학)\s*(?:[12ⅠⅡ]|I{1,2}|l{1,2})(?!\d)", name)
    return {
        **item,
        "selected": False,
        "months": [],
        **({"offerArea": area[0]} if len(area) == 1 and keep_offer else {}),
        "name": short_title(name, item.get("subject")),
        **({"searchNames": search_names} if search_names else {}),
        "teacher": canonical_author(item["teacher"]),
        "category": category,
        "categories": categories_for(item, category),
        "price": clean_catalog_price(item.get("price", "")),
        "filterAreas": filter_areas(item, category),
        "catalogExcluded": exclusion(item, academic_year),
        "releaseMonth": release_month(item, status),
    }
