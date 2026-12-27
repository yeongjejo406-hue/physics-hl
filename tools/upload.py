"""비공개 폴더의 자료를 Supabase에 올린다. 올리는 함수(sql/ingest.sql)를 만든 동안에만 된다.

1. python3 tools/upload.py token <토큰 파일>       새 토큰을 만들고 해시를 찍는다
2. sql/ingest.sql의 TOKEN_SHA256을 그 해시로 바꿔 실행한다
3. python3 tools/upload.py send <토큰 파일> <소단원.json> <이미지 폴더>
4. python3 tools/upload.py src <토큰 파일> <소단원> <파일...>   만든 원본(자르기 좌표, 문항 파일)을 src/<소단원>/ 아래에 비공개로 남긴다
5. phys_ingest 함수를 지운다
"""
import base64, hashlib, json, os, secrets, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

CFG = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "config.json")))


def call(token, kind, key, payload, mime=None):
    body = json.dumps(dict(token=token, kind=kind, key=key, payload=payload, mime=mime)).encode()
    r = urllib.request.Request(CFG["url"] + "/rest/v1/rpc/phys_ingest", body, {"apikey": CFG["key"], "Content-Type": "application/json"})
    for n in range(3):
        try:
            with urllib.request.urlopen(r, timeout=60) as f:
                return json.load(f)
        except urllib.error.HTTPError as e:
            raise SystemExit(f"{key}: {e.code} {e.read().decode()[:200]}")
        except OSError:
            if n == 2:
                raise


def main(a):
    if a[0] == "token":
        t = secrets.token_urlsafe(32)
        with open(os.open(a[1], os.O_CREAT | os.O_WRONLY | os.O_TRUNC, 0o600), "w") as f:
            f.write(t)
        print(hashlib.sha256(t.encode()).hexdigest())
        return
    if a[0] == "src":
        token = open(a[1]).read()
        for f in a[3:]:
            call(token, "file", f"src/{a[2]}/{os.path.basename(f)}", base64.b64encode(open(f, "rb").read()).decode(), "text/plain")
        print("원본", len(a) - 3, "개를 올림")
        return
    token, topic, imgs = open(a[1]).read(), open(a[2]).read(), a[3]
    tid = json.loads(topic)["id"]
    names = sorted(n for n in os.listdir(imgs) if n.endswith(".webp"))
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda n: call(token, "file", f"{tid}/{n[:-5]}", base64.b64encode(open(f"{imgs}/{n}", "rb").read()).decode(), "image/webp"), names))
    call(token, "topic", tid, topic)
    print(tid, "이미지", len(names), "장과 본문을 올림")


if __name__ == "__main__":
    main(sys.argv[1:])
