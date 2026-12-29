"""Insert (or replace) one chapter directly in Turso (was D1) from a JSON file.

Usage: python3 docs/seed_chapter.py docs/chapterN.json

JSON shape:
{
  "subject_id": "...", "title": "...", "summary": "...", "source_note": "...",
  "position": 3, "content": "markdown", "quiz": [ ... ], "glossary": [ ... ],
  "id": "optional existing id"
}
"""
import json
import os
import pathlib
import subprocess
import sys
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
LAW_SUBJECT = "62285d22-8b5c-44af-a080-2852075310a2"


def q(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def main() -> None:
    data = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    chapter_id = data.get("id") or str(uuid.uuid4())
    subject_id = data.get("subject_id", LAW_SUBJECT)
    created = data.get("created_at", "2026-12-27T18:00:00Z")
    quiz_json = json.dumps(data.get("quiz", []), ensure_ascii=False)
    gloss_json = json.dumps(data.get("glossary", []), ensure_ascii=False)

    sql = f"""INSERT INTO chapters (id, subject_id, title, summary, position, status, created_at, content, source_note, quiz_json, glossary_json)
VALUES ({q(chapter_id)}, {q(subject_id)}, {q(data['title'])}, {q(data.get('summary',''))}, {int(data.get('position',0))}, 'published', {q(created)}, {q(data['content'])}, {q(data.get('source_note',''))}, {q(quiz_json)}, {q(gloss_json)})
ON CONFLICT(id) DO UPDATE SET title=excluded.title, summary=excluded.summary, position=excluded.position,
  status=excluded.status, content=excluded.content, source_note=excluded.source_note,
  quiz_json=excluded.quiz_json, glossary_json=excluded.glossary_json;
"""
    sql_path = pathlib.Path("/tmp") / f"seed-{chapter_id}.sql"
    sql_path.write_text(sql, encoding="utf-8")

    out = subprocess.run(
        ["node", str(ROOT / "docs" / "_turso-sql.mjs"), "--file", str(sql_path)],
        cwd=ROOT, capture_output=True, text=True,
    )
    print(out.stdout[-800:])
    if out.returncode != 0:
        print(out.stderr[-2000:])
        raise SystemExit(1)
    print("chapter_id:", chapter_id)


if __name__ == "__main__":
    main()
