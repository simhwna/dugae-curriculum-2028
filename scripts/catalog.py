import argparse
import csv
import hashlib
import json
import re
import sqlite3
import unicodedata
from contextlib import closing
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from catalog_policy import CATEGORIES, FILTER_AREAS, category_label, present


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
DATABASE = DATA / "catalog.sqlite3"
SUBJECTS = {"ko": "국어", "ma": "수학", "en": "영어", "so": "통합사회", "sc": "통합과학", "hi": "한국사", "other": "기타"}
PLANNER_SUBJECTS = {"ko", "ma", "en", "so", "sc"}
SOURCES = {
    "mega": ("메가스터디", "https://www.megastudy.net/lecbookSearch/main.asp", ("megastudy.net", "megastudy.co.kr")),
    "daesung": ("대성마이맥", "https://www.mimacstudy.com/main/main.ds", ("mimacstudy.com",)),
    "etoos": ("이투스", "https://www.etoos.com/lecture/TotalLecture.asp", ("etoos.com",)),
    "ebs": ("EBS", "https://book.ebs.co.kr/roadmap/high", ("ebs.co.kr", "ebsi.co.kr")),
    "xistory": ("시중 교재", "https://www.book-sk.co.kr/book/index.asp?schSection=1&schSeries=221", ("book-sk.co.kr", "yes24.com", "kobic.net", "kyobobook.co.kr")),
    "mothertong": ("시중 교재", "https://www.toptutor.co.kr/book/book_list.jsp?tcid=1", ("toptutor.co.kr", "yes24.com", "kobic.net", "kyobobook.co.kr")),
    "books": ("시대인재북스", "https://www.sdijbooks.com/books/main", ("sdijbooks.com",)),
    "sdijc": ("시대인재C", "https://contents.sdij.com/", ("contents.sdij.com", "sdijc.com")),
    "sdijlive": ("시대인재 라이브", "https://www.sdijon.com/course/curriculum", ("sdijon.com", "sdij.com")),
    "mive": ("대성인라이브", "https://www.mimacstudy.com/mive/miveMain.ds", ("mimacstudy.com",)),
    "yigam": ("이감", "https://www.yigam.co.kr/shop/item.php?it_id=1795420344", ("yigam.co.kr", "megastudy.net", "etoos.com")),
    "sangsang": ("상상", "https://imaginecne.com/store/", ("imaginecne.com", "megastudy.net", "etoos.com")),
    "hansu": ("한수", "https://www.ihansu.com/", ("ihansu.com", "ihansu.co.kr")),
    "batang": ("바탕", "https://www.battant.net/", ("battant.net", "megastudy.net")),
}
BOOK_PASSES = {"yigam", "sangsang", "hansu", "batang", "haewon"}
STATUSES = {"listed", "scheduled", "archive_pending", "archived", "legacy"}

SCHEMA = """
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS sources (
    code TEXT PRIMARY KEY, label TEXT NOT NULL, home TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES sources(code),
    source_key TEXT,
    subject TEXT NOT NULL, teacher TEXT NOT NULL, title TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('course','book')),
    academic_year INTEGER, status TEXT NOT NULL,
    first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, evidence TEXT NOT NULL,
    misses INTEGER NOT NULL DEFAULT 0,
    verified INTEGER NOT NULL DEFAULT 0, payload TEXT NOT NULL,
    UNIQUE(source, source_key)
);
CREATE INDEX IF NOT EXISTS ix_item_source ON items(source, kind, teacher, title);
CREATE TABLE IF NOT EXISTS batches (
    id TEXT PRIMARY KEY, date TEXT NOT NULL, sha256 TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS book_passes (
    id TEXT PRIMARY KEY, label TEXT NOT NULL, family TEXT NOT NULL, status TEXT NOT NULL,
    evidence TEXT NOT NULL, reviewed TEXT NOT NULL, item_ids TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pass_prices (
    id TEXT PRIMARY KEY, source TEXT NOT NULL REFERENCES sources(code), evidence TEXT NOT NULL,
    reviewed TEXT NOT NULL, options TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS coverage (
    batch_id TEXT NOT NULL REFERENCES batches(id), source TEXT NOT NULL REFERENCES sources(code),
    scope TEXT NOT NULL, state TEXT NOT NULL, source_url TEXT NOT NULL, note TEXT NOT NULL,
    observed_count INTEGER NOT NULL, UNIQUE(batch_id, source, scope)
);
CREATE TABLE IF NOT EXISTS history (
    batch_id TEXT NOT NULL REFERENCES batches(id), item_id TEXT NOT NULL REFERENCES items(id),
    change TEXT NOT NULL, before_json TEXT, after_json TEXT NOT NULL, PRIMARY KEY(batch_id,item_id)
);
"""


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def csv_cell(value):
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def norm(text):
    normalized = unicodedata.normalize("NFKC", text).casefold()
    normalized = re.sub(r"^\s*(?:\[?20(?:27|28)\]?\s*|new\s+)+", "", normalized)
    return "".join(char for char in normalized if char.isalnum())


def checked_url(url, source):
    parts = urlsplit(url)
    host = (parts.hostname or "").casefold()
    permitted = SOURCES[source][2]
    if parts.scheme != "https" or any((parts.username, parts.password)) or not any(
        host == domain or host.endswith("." + domain) for domain in permitted
    ):
        raise ValueError(f"{source}: source URL must be on the provider's official domain")
    return url


def text(value, limit, field, *, required=True):
    if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
        raise ValueError(f"Invalid {field}")
    return value.strip()


def register(conn):
    conn.executescript(SCHEMA)
    conn.executemany("INSERT OR IGNORE INTO sources VALUES(?,?,?)", [
        (code, info[0], info[1]) for code, info in SOURCES.items()
    ])
    conn.execute("INSERT OR IGNORE INTO sources VALUES('other','기타','')")
    conn.commit()


def seed(conn, source_path):
    existing = conn.execute("SELECT COUNT(*) FROM items").fetchone()[0]
    if existing:
        raise ValueError("The catalog already has records")
    by_store = {info[0]: code for code, info in SOURCES.items()}
    count = 0
    with conn:
        for old in json.loads(source_path.read_text(encoding="utf-8")):
            provider = by_store.get(old["store"], "other")
            kind = "course" if old["lecture"] else "book"
            academic_year = 2027 if re.search(r"\b2027\b", old["name"]) else None
            payload = {key: old[key] for key in (
                "id","name","subject","teacher","store","lecture","category","areas","price","priceLinks","selected","months"
            )}
            data = (old["id"], provider, None, old["subject"], old["teacher"], old["name"], kind,
                    academic_year, "legacy", "2026-11-25", "2026-11-25", "", 0, 0, compact(payload))
            conn.execute("INSERT INTO items VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", data)
            count += 1
    return count


def find_existing(conn, row, source, source_key, subject, teacher, title, kind):
    exact = conn.execute("SELECT * FROM items WHERE source=? AND source_key=?", (source, source_key)).fetchone()
    legacy_id = row.get("existingId")
    if legacy_id:
        explicit = conn.execute("SELECT * FROM items WHERE id=?", (legacy_id,)).fetchone()
        if not explicit or explicit["source"] != source or explicit["kind"] != kind:
            raise ValueError("Existing ID must refer to the same provider and item type")
        if exact and exact["id"] != explicit["id"]:
            raise ValueError("Source key and existing ID point to different records")
        if explicit["source_key"] and explicit["source_key"] != source_key:
            raise ValueError("An established product identifier cannot be reassigned")
        return explicit
    if exact:
        return exact
    names = conn.execute(
        "SELECT * FROM items WHERE source=? AND kind=? AND subject=? AND source_key IS NULL",
        (source, kind, subject),
    )
    candidates = [r for r in names if norm(r["teacher"]) == norm(teacher) and norm(r["title"]) == norm(title)
                  and r["academic_year"] in (None, row.get("academicYear"))]
    if len(candidates) > 1:
        raise ValueError("Ambiguous legacy match; use an independently verified existingId")
    return candidates[0] if candidates else None


def apply_series_fields(payload, changes):
    for field, limit in (("seriesName", 250), ("seriesPart", 120), ("componentLabel", 250),
                         ("componentGroup", 160), ("mainBookId", 90)):
        if field in changes:
            payload[field] = text(changes[field], limit, field)
    if "seriesOrder" in changes:
        order = changes["seriesOrder"]
        if type(order) is not int or not 0 <= order < 1000:
            raise ValueError("Invalid series order")
        payload["seriesOrder"] = order
    if "searchNames" in changes:
        names = changes["searchNames"]
        if not isinstance(names, list) or len(names) > 20:
            raise ValueError("Invalid alternate titles")
        payload["searchNames"] = list(dict.fromkeys(text(name, 250, "alternate title") for name in names))


def apply_row(conn, row, batch_id, reviewed):
    source = row.get("source")
    if source not in SOURCES:
        raise ValueError("Unknown research source")
    key = text(row.get("sourceKey"), 190, "sourceKey")
    evidence = checked_url(text(row.get("evidenceUrl"), 2000, "evidenceUrl"), source)
    subject = row.get("subject")
    kind = row.get("kind")
    status = row.get("status")
    year = row.get("academicYear")
    if subject not in SUBJECTS or kind not in {"course", "book"} or status not in {"listed", "scheduled", "archived"}:
        raise ValueError("Invalid subject, kind, or status")
    if type(year) is not int or not 2027 <= year <= 2030:
        raise ValueError("Invalid academic year")
    teacher = text(row.get("teacher", ""), 160, "teacher", required=False)
    title = text(row.get("name"), 250, "name")
    current = find_existing(conn, row, source, key, subject, teacher, title, kind)
    if current and current["last_seen"] > reviewed:
        raise ValueError("A stale observation cannot overwrite a newer one")
    if status == "archived" and (not current or not row.get("evidenceNote") or row.get("closureConfirmed") is not True):
        raise ValueError("Archiving requires an existing record and explicit closure evidence")
    payload = json.loads(current["payload"]) if current else {
        "id": hashlib.sha256(f"{source}:{key}".encode()).hexdigest()[:32],
        "selected": False,"months": [],"price": "", "priceLinks": [],"areas": []
    }
    before = dict(current) if current else None
    payload.update(name=title, subject=subject, teacher=teacher, store=SOURCES[source][0], lecture=kind=="course")
    if "category" in row or "category" not in payload:
        payload["category"] = category_label(text(row.get("category","미분류"), 120, "category"))
    if "categoryOverride" in row:
        label = category_label(row["categoryOverride"])
        if label not in CATEGORIES.get(subject, []):
            raise ValueError("Invalid editorial category")
        payload["categoryOverride"] = label
    if "categories" in row:
        if not isinstance(row["categories"], list):
            raise ValueError("Invalid catalog category")
        categories = [category_label(label) for label in row["categories"]]
        if any(label not in CATEGORIES.get(subject, []) for label in categories):
            raise ValueError("Invalid catalog category")
        payload["categories"] = list(dict.fromkeys(categories))
    if "hideFromBrowse" in row:
        if type(row["hideFromBrowse"]) is not bool:
            raise ValueError("Invalid catalog visibility")
        payload["hiddenSeries"] = row["hideFromBrowse"]
    if "areas" in row:
        areas = row["areas"]
        if not isinstance(areas, list) or len(areas)>20:
            raise ValueError("Invalid areas")
        payload["areas"] = list(dict.fromkeys(text(area, 120, "area") for area in areas))
    if "filterAreas" in row:
        areas = row["filterAreas"]
        if not isinstance(areas, list) or any(area not in FILTER_AREAS.get(subject, []) for area in areas):
            raise ValueError("Invalid display area")
        payload["filterAreas"] = list(dict.fromkeys(areas))
    if "offerArea" in row:
        payload["offerArea"] = text(row["offerArea"], 120, "offer area")
    # Absence leaves the last cited amount intact; an explicit unknown value can replace it.
    if "price" in row:
        payload["price"] = text(row["price"], 2000, "price", required=False)
        payload["priceLinks"] = [evidence]
    elif not payload["priceLinks"]:
        payload["priceLinks"] = [evidence]
    if "sessions" in row:
        if not isinstance(row["sessions"], list) or len(row["sessions"])>30:
            raise ValueError("Invalid session list")
        payload["sessions"] = [text(session, 180, "session") for session in row["sessions"]]
    if "lessonCount" in row:
        count = row["lessonCount"]
        if count is not None and (type(count) is not int or count < 1 or count > 1500):
            raise ValueError("Invalid course lesson count")
        payload["lessonCount"] = count
    if "releaseOn" in row:
        release = row["releaseOn"]
        if release and re.fullmatch(r"\d{4}-\d{2}", release):
            date.fromisoformat(release + "-01")
            payload["releaseOn"] = release
        else:
            payload["releaseOn"] = date.fromisoformat(release).isoformat() if release else None
    if "coveredPasses" in row:
        passes = row["coveredPasses"]
        if not isinstance(passes, list) or any(not isinstance(p, str) or p not in BOOK_PASSES for p in passes):
            raise ValueError("Invalid book pass")
        payload["coveredPasses"] = list(dict.fromkeys(passes))
    if "hasLectures" in row:
        if type(row["hasLectures"]) is not bool:
            raise ValueError("Invalid course availability")
        payload["hasLectures"] = row["hasLectures"]
    if "otUrl" in row:
        if kind != "course":
            raise ValueError("Only a course can have an orientation video")
        if row["otUrl"] is None:
            payload.pop("otUrl", None)
        else:
            payload["otUrl"] = checked_url(text(row["otUrl"], 2000, "otUrl"), source)
    apply_series_fields(payload, row)
    if "evidenceNote" in row:
        payload["sourceNote"] = text(row["evidenceNote"], 400, "evidenceNote")
    data = (payload["id"],source,key,subject,teacher,title,kind,year,status,
            current["first_seen"] if current else reviewed,reviewed,evidence,0,1,compact(payload))
    conn.execute("""INSERT INTO items VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET source_key=excluded.source_key,subject=excluded.subject,
       teacher=excluded.teacher,title=excluded.title,academic_year=excluded.academic_year,
       status=excluded.status,last_seen=excluded.last_seen,evidence=excluded.evidence,
       misses=0,verified=1,payload=excluded.payload""", data)
    after = conn.execute("SELECT * FROM items WHERE id=?", (payload["id"],)).fetchone()
    changed = before is None or any(before[k] != after[k] for k in ("payload", "status", "evidence"))
    if changed:
        action = "insert" if before is None else "archive" if status == "archived" else "update"
        conn.execute("INSERT INTO history VALUES(?,?,?,?,?)", (
            batch_id, payload["id"], action, compact(before) if before else None, compact(dict(after))
        ))
    if "lectureDetail" in row:
        detail = row["lectureDetail"]
        if not isinstance(detail, dict):
            raise ValueError("Invalid course details")
        apply_lecture_detail(conn, {**detail, "itemId": payload["id"], "evidenceUrl": evidence}, batch_id, reviewed)
    return source, payload["id"]


def apply_book_pass(conn, row, reviewed):
    key = text(row.get("id"), 80, "book pass ID")
    if not re.fullmatch(r"(?:sdij|haewon)-[a-z0-9]+(?:-[a-z0-9]+)*", key) or key in {
        "haewon-premium", "haewon-signature", "haewon-standard"
    }:
        raise ValueError("Use an unused sdij- or haewon- prefixed book pass ID")
    label = text(row.get("label"), 120, "book pass label")
    family = text(row.get("family"), 80, "book pass family")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", family):
        raise ValueError("Invalid book pass family")
    status = row.get("status")
    if status not in {"listed", "scheduled", "archived"} or row.get("academicYear") != 2028:
        raise ValueError("Invalid book pass status or academic year")
    evidence = checked_url(text(row.get("evidenceUrl"), 2000, "book pass evidence"), "books")
    existing = conn.execute("SELECT * FROM book_passes WHERE id=?", (key,)).fetchone()
    if existing and existing["reviewed"] > reviewed:
        raise ValueError("A stale observation cannot overwrite a newer book pass")
    if status == "archived" and (not existing or row.get("closureConfirmed") is not True):
        raise ValueError("A book pass can be archived only with confirmed closure")
    item_ids = row.get("itemIds", json.loads(existing["item_ids"]) if existing else [])
    if not isinstance(item_ids, list) or len(item_ids) > 500 or not all(isinstance(i, str) for i in item_ids):
        raise ValueError("Invalid book pass item IDs")
    for item_id in set(item_ids):
        item = conn.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone()
        if not item or item["source"] != "books" or item["academic_year"] not in (None, 2028):
            raise ValueError(f"Book pass {key} has an invalid component: {item_id}")
        if present(json.loads(item["payload"]), item["academic_year"], item["status"])["catalogExcluded"]:
            raise ValueError(f"Book pass {key} has an excluded component: {item_id}")
    conn.execute("""INSERT INTO book_passes VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET label=excluded.label,family=excluded.family,status=excluded.status,
        evidence=excluded.evidence,reviewed=excluded.reviewed,item_ids=excluded.item_ids""",
        (key, label, family, status, evidence, reviewed, compact(sorted(set(item_ids)))))


def apply_lecture_detail(conn, detail, batch_id, reviewed):
    item_id = text(detail.get("itemId"), 90, "lecture detail ID")
    item = conn.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone()
    if not item or item["kind"] != "course" or item["source"] not in SOURCES:
        raise ValueError(f"Unknown course for lecture information: {item_id}")
    payload = json.loads(item["payload"])
    prior = payload.get("lectureInfo", {})
    if prior.get("completed") and detail.get("correctionConfirmed") is not True:
        return item["source"]
    if prior.get("checkedOn", "") > reviewed:
        raise ValueError("Lecture detail is older than the saved observation")
    count = detail.get("lessonCount")
    if count is not None:
        if type(count) is not int or not 1 <= count <= 1500:
            raise ValueError("Invalid lecture count")
        payload["lessonCount"] = count
    info = {**prior, "checkedOn": reviewed,
            "sourceUrl": checked_url(text(detail.get("evidenceUrl"), 2000, "lecture evidence"), item["source"])}
    if "summary" in detail:
        info["summary"] = text(detail["summary"], 160, "course summary")
    if "completed" in detail:
        if type(detail["completed"]) is not bool:
            raise ValueError("Invalid course completion status")
        info["completed"] = detail["completed"]
    if "durationSeconds" in detail:
        seconds = detail["durationSeconds"]
        method = detail.get("runtimeKind")
        if type(seconds) is not int or not 1 <= seconds <= 12_000_000 or method not in {"actual", "estimate", "partial"}:
            raise ValueError("Invalid course running time")
        info.update(durationSeconds=seconds, runtimeKind=method)
        if method == "partial":
            measured = detail.get("measuredLessons")
            if type(measured) is not int or not 1 <= measured <= payload.get("lessonCount", 1500):
                raise ValueError("Partial duration requires a verified lesson count")
            info["measuredLessons"] = measured
        else:
            info.pop("measuredLessons", None)
    payload["lectureInfo"] = info
    conn.execute("UPDATE items SET payload=? WHERE id=?", (compact(payload), item_id))
    after = dict(item)
    after["payload"] = compact(payload)
    conn.execute("""INSERT INTO history VALUES(?,?,?,?,?)
                 ON CONFLICT(batch_id,item_id) DO UPDATE SET after_json=excluded.after_json""",
                 (batch_id,item_id,"update",compact(dict(item)),compact(after)))
    return item["source"]


def apply_catalog_review(conn, review, batch_id, reviewed):
    item_id = text(review.get("itemId"), 90, "catalog review ID")
    item = conn.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone()
    if not item or item["source"] not in SOURCES or item["subject"] not in PLANNER_SUBJECTS:
        raise ValueError(f"Unknown planner item: {item_id}")
    fields = {"categories", "displayName", "searchNames", "duplicateOf", "hideFromBrowse",
              "offerArea", "seriesName", "seriesPart", "seriesOrder", "componentLabel",
              "componentGroup", "mainBookId"}
    if not fields.intersection(review) or set(review) - fields - {"itemId", "evidenceUrl", "note"}:
        raise ValueError("Invalid catalog review fields")
    payload = json.loads(item["payload"])
    audit = payload.get("catalogReview", {})
    if audit.get("checkedOn", "") > reviewed:
        raise ValueError("Catalog review is older than the saved review")
    payload["catalogReview"] = {
        "checkedOn": reviewed,
        "sourceUrl": checked_url(text(review.get("evidenceUrl"), 2000, "catalog review evidence"), item["source"]),
        "note": text(review.get("note"), 400, "catalog review note"),
    }
    if "categories" in review:
        categories = review["categories"]
        allowed = CATEGORIES[item["subject"]]
        if not isinstance(categories, list) or any(label not in allowed for label in categories):
            raise ValueError("Invalid reviewed categories for this subject")
        payload["reviewedCategories"] = list(dict.fromkeys(categories))
    for field in ("displayName", "offerArea"):
        if field in review:
            payload[field] = text(review[field], 250, field)
    apply_series_fields(payload, review)
    if "hideFromBrowse" in review:
        if type(review["hideFromBrowse"]) is not bool:
            raise ValueError("Invalid reviewed visibility")
        payload["hiddenSeries"] = review["hideFromBrowse"]
    if "duplicateOf" in review:
        target_id = review["duplicateOf"]
        if target_id is None:
            payload.pop("duplicateOf", None)
        else:
            target_id = text(target_id, 90, "canonical item ID")
            target = conn.execute("SELECT * FROM items WHERE id=?", (target_id,)).fetchone()
            if (not target or target_id == item_id
                    or any(target[key] != item[key] for key in ("source", "subject", "kind"))
                    or target["academic_year"] not in (item["academic_year"], 2028)
                    or item["academic_year"] not in (target["academic_year"], None)
                    or target["status"] == "archived" or json.loads(target["payload"]).get("duplicateOf")
                    or conn.execute("SELECT 1 FROM items WHERE json_extract(payload,'$.duplicateOf')=?",
                                    (item_id,)).fetchone()):
                raise ValueError("Duplicate must refer directly to an equivalent current product")
            payload["duplicateOf"] = target_id
    conn.execute("UPDATE items SET payload=? WHERE id=?", (compact(payload), item_id))
    after = {**dict(item), "payload": compact(payload)}
    conn.execute("""INSERT INTO history VALUES(?,?,?,?,?)
                 ON CONFLICT(batch_id,item_id) DO UPDATE SET after_json=excluded.after_json""",
                 (batch_id, item_id, "update", compact(dict(item)), compact(after)))
    return item["source"]


def apply_pass_price(conn, row, reviewed):
    key = text(row.get("id"), 80, "pass price ID")
    valid = {"mega":"mega", "daesung":"daesung", "etoos":"etoos", "yigam":"yigam",
             "sangsang":"sangsang", "hansu":"hansu", "batang":"batang",
             "haewon-premium":"books", "haewon-signature":"books", "haewon-standard":"books"}
    source = valid.get(key)
    if not source and conn.execute("SELECT 1 FROM book_passes WHERE id=?", (key,)).fetchone():
        source = "books"
    if not source:
        raise ValueError(f"Unknown pass for pricing: {key}")
    evidence = checked_url(text(row.get("evidenceUrl"), 2000, "pass price evidence"), source)
    options = row.get("options")
    if not isinstance(options, list) or not 1 <= len(options) <= 30:
        raise ValueError("Pass prices require verified options")
    prices = {}
    for option in options:
        label = text(option.get("label"), 100, "pass option")
        amount = option.get("amount")
        if label in prices or type(amount) is not int or not 0 <= amount <= 100_000_000:
            raise ValueError("Invalid or repeated pass price")
        prices[label] = amount
    conn.execute("""INSERT INTO pass_prices VALUES(?,?,?,?,?)
                 ON CONFLICT(id) DO UPDATE SET evidence=excluded.evidence, reviewed=excluded.reviewed,
                 options=excluded.options WHERE excluded.reviewed>=pass_prices.reviewed""",
                 (key,source,evidence,reviewed,compact([{"label":l,"amount":n} for l,n in prices.items()])))
    return source


def apply_batch(conn, path):
    raw = path.read_bytes()
    batch = json.loads(raw)
    guid = text(batch.get("id"), 96, "batch id")
    reviewed = date.fromisoformat(batch.get("date")).isoformat()
    digest = hashlib.sha256(raw).hexdigest()
    already = conn.execute("SELECT sha256 FROM batches WHERE id=?", (guid,)).fetchone()
    if already:
        if already[0] != digest:
            raise ValueError(f"Batch ID was already used with different contents: {guid}")
        return 0
    items = batch.get("items")
    coverage = batch.get("coverage")
    book_passes = batch.get("bookPasses", [])
    details = batch.get("lectureDetails", [])
    prices = batch.get("passPrices", [])
    reviews = batch.get("catalogReviews", [])
    if (not isinstance(items, list) or not isinstance(coverage, list) or len(items) > 6000
            or not isinstance(book_passes, list) or len(book_passes) > 80
            or not isinstance(details, list) or len(details) > 6000 or not isinstance(prices, list) or len(prices) > 100
            or not isinstance(reviews, list) or len(reviews) > 6000):
        raise ValueError("Invalid research batch")
    seen_markers = set()
    changed_ids = set()
    source_counts = {}
    with conn:
        conn.execute("INSERT INTO batches VALUES(?,?,?)", (guid, reviewed, digest))
        for row in items:
            marker = (row["source"],row["sourceKey"])
            if marker in seen_markers:
                raise ValueError("Duplicate product key in a batch")
            seen_markers.add(marker)
            provider, item_id = apply_row(conn,row,guid,reviewed)
            if item_id in changed_ids:
                raise ValueError("Two observations match the same catalog item")
            changed_ids.add(item_id)
            source_counts[provider] = source_counts.get(provider,0)+1
        seen_passes = set()
        for row in book_passes:
            key = row.get("id")
            if key in seen_passes:
                raise ValueError("Duplicate book pass in a batch")
            seen_passes.add(key)
            apply_book_pass(conn, row, reviewed)
        if book_passes:
            source_counts["books"] = source_counts.get("books", 0) + len(book_passes)
        detail_ids = set()
        for detail in details:
            item_id = detail.get("itemId")
            if item_id in detail_ids:
                raise ValueError("Repeated lecture detail")
            detail_ids.add(item_id)
            provider = apply_lecture_detail(conn, detail, guid, reviewed)
            source_counts[provider] = source_counts.get(provider,0) + 1
        review_ids = set()
        for review in reviews:
            item_id = review.get("itemId")
            if item_id in review_ids:
                raise ValueError("Repeated catalog review")
            review_ids.add(item_id)
            provider = apply_catalog_review(conn, review, guid, reviewed)
            source_counts[provider] = source_counts.get(provider, 0) + 1
        price_ids = set()
        for row in prices:
            key = row.get("id")
            if key in price_ids:
                raise ValueError("Repeated pass price")
            price_ids.add(key)
            provider = apply_pass_price(conn, row, reviewed)
            source_counts[provider] = source_counts.get(provider,0) + 1
        for review in reviews + items:
            if "mainBookId" not in review:
                continue
            book = conn.execute("SELECT * FROM items WHERE id=?", (review["mainBookId"],)).fetchone()
            if not book or book["kind"] != "book" or json.loads(book["payload"]).get("componentGroup") != review.get("componentGroup"):
                raise ValueError("A separated course must reference a book in the same purchase group")
        declared = set()
        for row in coverage:
            provider = row.get("source")
            scope = text(row.get("scope"), 240, "coverage scope")
            state = row.get("state")
            if provider not in SOURCES or state not in {"complete","partial","unavailable"}:
                raise ValueError("Invalid coverage")
            declared.add(provider)
            conn.execute("INSERT INTO coverage VALUES(?,?,?,?,?,?,?)", (
                guid,provider,scope,state,checked_url(row.get("url"),provider),
                text(row.get("note"),600,"coverage note"),source_counts.get(provider,0)
            ))
        if set(source_counts)-declared:
            raise ValueError("Each updated provider needs coverage information")
    return len(items)


def export(conn):
    if conn.execute("PRAGMA integrity_check").fetchone()[0]!="ok":
        raise ValueError("SQLite integrity check failed")
    items = conn.execute("SELECT * FROM items ORDER BY first_seen,id").fetchall()
    public = []
    verified = []
    book_passes = []
    memberships = {}
    for row in conn.execute("SELECT * FROM book_passes ORDER BY family,label"):
        book_passes.append({"id": row["id"], "label": row["label"], "family": row["family"],
                            "status": row["status"], "source": row["evidence"]})
        for item_id in json.loads(row["item_ids"]):
            memberships.setdefault(item_id, []).append(row["id"])
    for row in items:
        item = present(json.loads(row["payload"]), row["academic_year"], row["status"])
        item.update(status=row["status"], verifiedOn=row["last_seen"] if row["verified"] else None,
                    sourceUrl=row["evidence"], academicYear=row["academic_year"])
        if row["id"] in memberships:
            item["coveredPasses"] = list(dict.fromkeys(item.get("coveredPasses", []) + memberships[row["id"]]))
        if row["subject"] in PLANNER_SUBJECTS:
            public.append(item)
        if row["verified"] and not any(item.get(key) for key in ("catalogExcluded", "hiddenSeries", "duplicateOf")) and row["status"] != "archived":
            verified.append((row, item))
    latest = conn.execute("SELECT MAX(date) FROM batches").fetchone()[0] or "2026-11-25"
    coverage = [dict(row) for row in conn.execute("""
      SELECT c.source,c.scope,c.state,c.source_url,c.note,c.observed_count,b.date
      FROM coverage c JOIN batches b ON c.batch_id=b.id ORDER BY b.date DESC,c.source,c.scope
    """)]
    pass_prices = {row["id"]: {"source":row["evidence"],"checkedOn":row["reviewed"],"options":json.loads(row["options"])}
                   for row in conn.execute("SELECT * FROM pass_prices ORDER BY id")}
    snapshot = {"schema":1,"generatedAt":datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "reviewedOn":latest,"coverage":coverage[:120],"categories":CATEGORIES,
                "filterAreas":FILTER_AREAS,"bookPasses":book_passes,"passPrices":pass_prices,"items":public}
    (DATA / "catalog.json").write_text(compact(snapshot)+"\n", encoding="utf-8")
    with (DATA / "verified-courses.csv").open("w",encoding="utf-8-sig",newline="") as stream:
        writer=csv.writer(stream)
        writer.writerow(["판매처","과목","구분","강사·저자","강좌·교재","학년도","상태","가격","개강·시간","확인일","공식 출처","공개 OT"])
        for row, item in verified:
            label={"listed":"공식 목록","scheduled":"개강·출간 예정","archived":"판매 종료","archive_pending":"재확인 필요"}[row["status"]]
            writer.writerow(map(csv_cell, [item["store"],SUBJECTS[row["subject"]],"강좌" if item["lecture"] else "교재",
                item["teacher"],item["name"],row["academic_year"],label,item["price"] or "미확인",
                " / ".join(item.get("sessions",[])),row["last_seen"],row["evidence"],item.get("otUrl","")]))
    return sum(not p["catalogExcluded"] and p["status"]!="archived" for p in public), len(verified)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--seed",type=Path)
    parser.add_argument("--changes",type=Path,default=DATA/"updates")
    parser.add_argument("--reexport",action="store_true")
    args=parser.parse_args()
    DATA.mkdir(exist_ok=True)
    with closing(sqlite3.connect(DATABASE)) as conn:
        conn.row_factory=sqlite3.Row
        register(conn)
        seeded=seed(conn,args.seed) if args.seed else 0
        before=conn.execute("SELECT COUNT(*) FROM batches").fetchone()[0]
        applied=sum(apply_batch(conn,path) for path in sorted(args.changes.glob("*.json")))
        after=conn.execute("SELECT COUNT(*) FROM batches").fetchone()[0]
        if args.reexport or seeded or before!=after or not (DATA / "catalog.json").exists():
            public,verified=export(conn)
            print(f"{public} planner records, {verified} verified, {applied} observations applied")
        else:
            print("No new catalog observations to apply")


if __name__=="__main__":
    main()
