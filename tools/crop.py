"""PDF 쪽에서 문제 영역을 잘라 WebP로 만든다. 좌표와 결과물은 저장소 밖(비공개 폴더)에 둔다.

사용: python3 tools/crop.py <교과서.pdf> <좌표.json> <출력 폴더>

좌표.json: { "<파일 이름>": [블록, ...] }  좌표는 196 dpi로 본 쪽 이미지의 픽셀이다.
블록: {"p": PDF 쪽, "b": [왼, 위, 오, 아래], "m": [[가릴 상자], ...], "r": 1}
  m  다른 문제의 글자가 끼어들 때 흰색으로 덮는 상자
  h  답을 알려 주는 옅은 칠(강조색 [r, g, b])을 배경색으로 지운다
  r  1이면 넓은 문단을 단어 단위로 다시 줄바꿈해 좁은 화면용으로 만든다
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

K = 1.5            # 196 dpi 좌표를 294 dpi 이미지로 옮기는 배율
NARROW = 540       # 다시 줄바꿈할 때의 폭(196 dpi 픽셀)
_pages = {}


def page(pdf, n):
    if n not in _pages:
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["pdftoppm", "-r", "294", "-f", str(n), "-l", str(n), "-png", pdf, d + "/p"], check=True)
            _pages[n] = np.asarray(Image.open(d + "/" + os.listdir(d)[0]).convert("RGB")).astype(np.float32)
    return _pages[n]


def cut(pdf, blk):
    a = page(pdf, blk["p"]).copy()
    for m in blk.get("m", []):
        l, t, r, b = [int(v * K) for v in m]
        a[t:b, l:r] = np.nan
    l, t, r, b = [int(v * K) for v in blk["b"]]
    s = a[t:b, l:r]
    if blk.get("h"):
        near = np.abs(s - np.array(blk["h"], np.float32)).max(axis=2) < 16
        s[near] = np.nanmedian(s.reshape(-1, 3), axis=0)
    ok = ~np.isnan(s[..., 0])
    # 상자 배경색(살구색, 회색)을 흰색으로 편다
    px = s[ok]
    key, cnt = np.unique((px // 4).astype(int) @ np.array([4096, 64, 1]), return_counts=True)
    k = key[cnt.argmax()]
    bg = np.array([k // 4096, (k // 64) % 64, k % 64]) * 4 + 2.0
    if bg.min() > 200:
        s = s * (255.0 / bg)
    s[~ok] = 255
    s = np.clip(s, 0, 255)
    s[s.min(axis=2) > 246] = 255
    return s.astype(np.uint8)


def ink(s):
    return s.min(axis=2) < 200


def runs(v, gap):
    """값이 있는 구간들. gap 이하의 빈틈은 잇는다."""
    out, i, n = [], 0, len(v)
    while i < n:
        if v[i]:
            j = i
            while j < n and v[j]:
                j += 1
            if out and i - out[-1][1] <= gap:
                out[-1][1] = j
            else:
                out.append([i, j])
            i = j
        else:
            i += 1
    return out


def reflow(s):
    """문단을 단어 단위로 잘라 좁은 폭에 다시 놓는다. 글자 모양은 원문 그대로다."""
    m = ink(s)
    raw = runs(m.any(axis=1), 0)
    lines = []
    for a, b in raw:                      # 위첨자나 i의 점처럼 떨어진 조각은 가까운 줄에 붙인다
        if lines and (b - a < 14 or lines[-1][1] - lines[-1][0] < 14) and a - lines[-1][1] < 9:
            lines[-1][1] = b
        else:
            lines.append([a, b])
    tops = [a for a, _ in lines]
    pitch = np.median(np.diff(tops)) if len(lines) > 1 else 40
    left = min(np.nonzero(m[a:b].any(axis=0))[0][0] for a, b in lines)
    W, out, paras = int(NARROW * K), [], []
    for i, (a, b) in enumerate(lines):
        words = runs(m[a:b].any(axis=0), 5)
        x0 = words[0][0] - left
        # 'a.' 'ii.' 같은 번호: 줄 머리의 짧은 조각 뒤에 큰 빈칸이 온다
        cut_at = next((j for j in range(1, min(5, len(words))) if words[j][0] - words[j - 1][1] > 18), 0)
        marker = bool(cut_at) and words[cut_at - 1][1] - words[0][0] < 44
        if marker and cut_at > 1:
            words = [[words[0][0], words[cut_at - 1][1]]] + words[cut_at:]
        new = not paras or tops[i] - tops[i - 1] > pitch * 1.18 or marker
        if new:
            paras.append({"x": x0, "h": (words[1][0] - left) if marker else x0, "w": [], "mk": marker})
        # 줄 높이를 맞추기 위해 글자 줄의 기준 띠(위아래 여유 포함)를 함께 자른다
        for j, (p, q) in enumerate(words):
            gap = words[j][0] - words[j - 1][1] if j else 9
            paras[-1]["w"].append((a, p, q, gap, b))
    base = 40                             # 한 줄 높이(294 dpi)
    y = 0
    rows = []
    for k, P in enumerate(paras):
        x, first = P["x"], True
        if k:
            y += 16
        for n, (a, p, q, gap, b) in enumerate(P["w"]):
            g = 0 if first else min(max(gap, 7), 60)
            if not first and gap >= 7 and x + g + chunk(P["w"], n) > W:
                y += base
                x, g = P["h"], 0
            rows.append((y, x + g, a, p, q))
            x += g + (q - p)
            first = False
        y += base
    H = y + 14
    im = np.full((H, W, 3), 255, np.uint8)
    for yy, xx, a, p, q in rows:
        top = max(0, a - 6)
        h = min(base + 2, s.shape[0] - top)
        # 이 단어의 줄에 해당하는 띠만 옮긴다
        band = s[top:top + h, p:q].copy()
        line = next(l for l in lines if l[0] == a)
        band[line[1] - top + 1:] = 255
        t = max(0, line[0] - top - 1)
        band[:t] = 255
        # 줄마다 머리 높이가 달라 기준선이 흔들리지 않도록 줄 안의 가장 흔한 바닥에 맞춘다
        dy = base - 10 - base_of(m, line) + top
        y0 = yy + dy
        if y0 < 0:
            band, y0 = band[-y0:], 0
        hh = min(band.shape[0], H - y0)
        reg = im[y0:y0 + hh, xx:xx + band.shape[1]]
        np.minimum(reg, band[:hh, :reg.shape[1]], out=reg)
    return im


def chunk(ws, n):
    """n번째 조각부터 줄을 끊으면 안 되는 데까지의 폭(숫자와 단위 사이의 좁은 빈칸은 끊지 않는다)"""
    w = ws[n][2] - ws[n][1]
    for a, p, q, gap, b in ws[n + 1:]:
        if gap >= 7:
            break
        w += gap + q - p
    return w


def base_of(m, line):
    """글자 줄의 기준선: 잉크가 가장 급하게 줄어드는 행"""
    r = m[line[0]:line[1]].sum(axis=1).astype(int)
    if len(r) < 6:
        return line[1]
    d = r[:-1] - r[1:]
    h = len(r) // 2
    return line[0] + h + int(d[h:].argmax()) + 1 if len(d[h:]) else line[1]


def trim(s, pad=10):
    m = s.min(axis=2) < 235
    ys, xs = np.nonzero(m.any(axis=1))[0], np.nonzero(m.any(axis=0))[0]
    return s[max(0, ys[0] - pad):ys[-1] + pad, max(0, xs[0] - pad):xs[-1] + pad]


def stack(parts, gap=18, edge=8):
    w = max(p.shape[1] for p in parts) + 2 * edge
    h = sum(p.shape[0] for p in parts) + gap * (len(parts) - 1)
    im, y = np.full((h, w, 3), 255, np.uint8), 0
    for p in parts:
        im[y:y + p.shape[0], edge:edge + p.shape[1]] = p
        y += p.shape[0] + gap
    return im


def main(pdf, spec, out):
    os.makedirs(out, exist_ok=True)
    meta = {}
    for name, blks in json.load(open(spec)).items():
        parts = []
        for b in blks:
            s = trim(cut(pdf, b))
            parts.append(trim(reflow(s)) if b.get("r") else s)
        im = Image.fromarray(stack(parts))
        im.save(f"{out}/{name}.webp", quality=82, method=6)
        meta[name] = [im.width, im.height, os.path.getsize(f"{out}/{name}.webp")]
    json.dump(meta, open(f"{out}/meta.json", "w"))
    print(len(meta), "장", sum(v[2] for v in meta.values()) // 1024, "KB")


if __name__ == "__main__":
    main(*sys.argv[1:4])
