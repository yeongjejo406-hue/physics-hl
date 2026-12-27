# 물리 HL

IB 물리 HL 개인 공부 앱. 주소: https://yeongjejo406-hue.github.io/physics-hl/

이 저장소에는 앱 코드만 있다. 문제 원문, 해석, 힌트, 풀이는 Supabase에 있고 허용된 계정으로 로그인해야 내려받는다.

## 개발

```
npm ci
npm test        # 채점, 복습 간격, 시뮬레이션 계산, 저장소에 자료가 섞이지 않았는지
npm run build   # dist/에 정적 파일
```

`main`에 올리면 GitHub Actions가 테스트와 빌드를 거쳐 `gh-pages` 브랜치에 배포한다. 자료를 만들고 올리는 절차와 다음 작업은 [NOTES.md](NOTES.md)에 있다.

## 가져다 쓴 것

KaTeX(MIT), supabase-js(MIT), SUIT 글꼴(SIL OFL 1.1). 전문은 배포된 `licenses.txt`에 있다.
