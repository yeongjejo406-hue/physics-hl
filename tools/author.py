"""소단원 자료를 쓰는 도구. 자료 파일은 저장소 밖에 둔다.

값은 전부 파이썬 식으로 계산하고, 교과서 정답의 유효숫자로 반올림해 같은지 확인한다.
"""
import json, math


def sf(x, n):
    if x == 0:
        return 0.0
    k = 10.0 ** (math.floor(math.log10(abs(x))) - n + 1)      # 교과서처럼 5는 올린다
    return math.copysign(float(f"{math.floor(abs(x) / k + 0.5 + 1e-9) * k:.12g}"), x)


def ulp(x, n):
    return 10.0 ** (math.floor(math.log10(abs(x))) - n + 1)


LOG = []


def num(k, ko, u, v, book, n, ans, s, h=(), w=(), g=0, lo=None, hi=None, sign=1, l=None, tol=0.02, err=0, est=0):
    """k 소문항, ko 묻는 양, u 단위, v 계산값, book 교과서 값, n 교과서 값의 유효숫자
    g=1 그래프를 읽는 문항, lo·hi 허용 범위, sign=0 부호 무시, w 자주 나오는 틀린 값과 설명
    est=1 어림값이라 가정에 따라 달라지는 문항
    err=1 교과서 정답이 틀렸다고 확인한 문항(까닭을 풀이와 er에 적는다)"""
    d = dict(k=k, ko=ko, t="num", u=u, v=v, ans=ans, s=[list(x) for x in s], h=list(h))
    if l: d["l"] = l
    if g: d["g"] = 1
    if not sign: d["any"] = 1
    if lo is None:
        c = [v * (1 - tol), v * (1 + tol)]
        if book is not None and not err:
            c += [book - ulp(book, n) / 2, book + ulp(book, n) / 2]
        lo, hi = min(c), max(c)
    d["lo"], d["hi"] = lo, hi
    if w: d["w"] = [list(x) for x in w]
    if book is None:
        d["chk"] = "none"
    else:
        a, b = (abs(v), abs(book)) if not sign else (v, book)
        same = abs(sf(a, n) - b) <= 1e-6 * abs(b)
        d["chk"] = "same" if same else ("range" if lo <= v <= hi and (g or est) else "diff")
    if err:
        assert not same
        d["chk"] = "err"
    d["bk"] = book
    LOG.append((k, v, book, d["chk"]))
    return d


def mcq(k, ko, a, s, h=(), why=(), v=None, opts="ABCD", g=0, ot=None, l=None):
    """ot: 원문에 보기가 없는 문항에 직접 단 보기의 글"""
    if ot: opts = "ABCDEFGH"[:len(ot)]
    d = dict(k=k, ko=ko, t="mcq", a=a, o=opts, ans=f"{a} ({ot[opts.index(a)]})" if ot else a, s=[list(x) for x in s], h=list(h), chk="same")
    if why: d["why"] = dict(why)
    if ot: d["ot"] = list(ot)
    if l: d["l"] = l
    if g: d["g"] = 1
    LOG.append((k, v, a, "same"))
    return d


def text(k, ko, ans, key, s=(), h=(), g=0, book=1):
    d = dict(k=k, ko=ko, t="text", ans=ans, key=list(key), s=[list(x) for x in s], h=list(h), chk="text" if book else "none")
    if g: d["g"] = 1
    return d


def sketch(k, ko, plots, key, s=(), h=(), book=1):
    return dict(k=k, ko=ko, t="sketch", plots=plots, key=list(key), s=[list(x) for x in s], h=list(h), chk="text" if book else "none")


def plot(xl, yl, xr, yr, curves, note="", ticks=None):
    d = dict(xl=xl, yl=yl, xr=xr, yr=yr, c=[[[round(a, 4), round(b, 4)] for a, b in c] for c in curves], note=note)
    if ticks: d["tk"] = ticks
    return d


def dots(x, y, err=0):
    """plot의 ticks에 넣는 측정점. err는 세로 오차 막대의 절반(하나 또는 목록)"""
    e = list(err) if hasattr(err, "__len__") else [err] * len(x)
    return dict(pts=[[round(a, 4), round(b, 4)] for a, b in zip(x, y)], err=[round(v, 4) for v in e])


def fig(b, forces, note=""):
    """자유 물체도. forces는 (이름, 각도, 길이[, 점선 1]) 목록. 각도는 오른쪽이 0, 위가 90"""
    return dict(b=b, fb=[list(f) for f in forces], note=note)


def flow(name, parts, u="", note=""):
    """샌키 도표. parts는 (이름, 양) 목록이고 첫째가 쓸모 있는 출력, 나머지는 손실"""
    return dict(i=name, sk=[list(p) for p in parts], u=u, note=note)


def body(b, w, h, lines, arrows, circles=(), texts=(), note=""):
    """크기가 있는 물체의 힘 그림(화면 좌표). lines (x1,y1,x2,y2[,점선]), arrows (x,y,dx,dy,이름[,점선[,이름표 (x,y,anchor)]]), circles (x,y,r)"""
    return dict(b=b, dr=dict(w=w, h=h, l=[list(v) for v in lines], a=[list(v) for v in arrows], c=[list(v) for v in circles], t=[list(v) for v in texts]), note=note)


def ring(parts, note=""):
    """원그래프. parts는 (이름, 양) 목록"""
    return dict(pie=[[n, float(f"{v:.5g}")] for n, v in parts], note=note)


def st(xr, yr, b=None, pts=(), lines=(), u="", s=0, g=1, note=""):
    """시공간 도표. b는 둘째 기준틀의 v/c, s는 그 눈금 개수, g=0이면 숫자를 뺀다. pts (x,ct,이름[,dx,dy]), lines (x1,ct1,x2,ct2,클래스[,이름[,dx,dy]])"""
    return dict(sp=dict(xr=list(xr), yr=list(yr), b=b, s=s, u=u, g=g, p=[[round(v, 4) if isinstance(v, float) else v for v in q] for q in pts], l=[[round(v, 4) if isinstance(v, float) else v for v in q] for q in lines]), note=note)


def dump(topic, meta, path):
    """이미지 크기를 붙여 저장하고 검산 결과를 찍는다."""
    for it in topic["items"]:
        it["img"] = {}
        for key, name in (("w", it["id"]), ("n", it["id"] + "n"), ("s", it["id"] + "s")):
            if name in meta:
                it["img"][key] = meta[name][:2]
    json.dump(topic, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    bad = [(it["id"], p["k"], p["v"], p["bk"]) for it in topic["items"] for p in it["p"] if p.get("chk") == "diff"]
    c = {}
    for it in topic["items"]:
        for p in it["p"]:
            c[p["chk"]] = c.get(p["chk"], 0) + 1
    print("문항", len(topic["items"]), "소문항", sum(len(i["p"]) for i in topic["items"]), c)
    print("불일치", bad)
