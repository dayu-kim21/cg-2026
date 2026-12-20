# 2주차 과제 — 지구·달·인공위성의 변환 설계

> 대상 인공위성: **국제우주정거장(ISS)**
> 도구: 2주차 변환 실험실 (`d02-transform-lab.html`), z축이 위쪽인 좌표계

| 결과물 | GitHub Pages | 공유 링크(실험실에서 열림) |
|---|---|---|
| Task 1 | [task1.html](https://dayu-kim21.github.io/cg-2026-solar/week2/task1.html) | [Task 1 설정 열기](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiNzAiLCJ5IjoiNzAiLCJ6IjoiNzAifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W119LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyIxOCp0Il19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjM4NDQwMC82MzcxIiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTdSIsImFyZ3MiOlsiMTczNy40LzYzNzEiXX1dfSx7ImlkIjoic2F0IiwibmFtZSI6IuyduOqzteychOyEsSIsImNvbG9yIjpbMC45NSwwLjcyLDAuMzVdLCJzdGVwcyI6W3sidHlwZSI6IlJ4IiwiYXJncyI6WyI1MS42NCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMzYwKnQiXX0seyJ0eXBlIjoiVCIsImFyZ3MiOlsiKDYzNzErNDIwKS82MzcxIiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTdSIsImFyZ3MiOlsiMC4xMDkvNjM3MS81LjIiXX1dfV19) |
| Task 2 | [task2.html](https://dayu-kim21.github.io/cg-2026-solar/week2/task2.html) | [Task 2 설정 열기](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlN1IiwiYXJncyI6WyIxLzYwLjYxIl19XX0seyJpZCI6Im1vb24iLCJuYW1lIjoi64usIiwiY29sb3IiOlswLjc4LDAuNzgsMC44Ml0sInN0ZXBzIjpbeyJ0eXBlIjoiU3UiLCJhcmdzIjpbIjEvNjAuNjEiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4KnQiXX0seyJ0eXBlIjoiVCIsImFyZ3MiOlsiMzg0NDAwLzYzNzEiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlN1IiwiYXJncyI6WyIxNzM3LjQvNjM3MSJdfV19LHsiaWQiOiJzYXQiLCJuYW1lIjoi7J246rO17JyE7ISxIiwiY29sb3IiOlswLjk1LDAuNzIsMC4zNV0sInN0ZXBzIjpbeyJ0eXBlIjoiU3UiLCJhcmdzIjpbIjEvNjAuNjEiXX0seyJ0eXBlIjoiUngiLCJhcmdzIjpbIjUxLjY0Il19LHsidHlwZSI6IlJ6IiwiYXJncyI6WyIzNjAqdCJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIoNjM3MSs0MjApLzYzNzEiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlN1IiwiYXJncyI6WyIwLjEwOS82MzcxLzUuMiJdfV19XX0%3D) |
| Task 3 | [task3.html](https://dayu-kim21.github.io/cg-2026-solar/week2/task3.html) | [Task 3 설정 열기](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiNiIsInkiOiI2IiwieiI6IjYifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W119LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyIxOCp0Il19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjQuNzczIiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTdSIsImFyZ3MiOlsiMTczNy40LzYzNzEiXX1dfSx7ImlkIjoic2F0IiwibmFtZSI6IuyduOqzteychOyEsSIsImNvbG9yIjpbMC45NSwwLjcyLDAuMzVdLCJzdGVwcyI6W3sidHlwZSI6IlJ4IiwiYXJncyI6WyI1MS42NCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMzYwKnQiXX0seyJ0eXBlIjoiVCIsImFyZ3MiOlsiMS44ODAiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlN1IiwiYXJncyI6WyIwLjA2Il19XX1dfQ%3D%3D) |

각 Task의 설정 JSON은 `transforms1.json` ~ `transforms3.json`에 함께 저장했습니다.

---

## 0. 조사한 수치와 출처

| 항목 | 값 | 출처 |
|---|---|---|
| 지구 평균 반지름 R⊕ | 6,371.0 km | NASA NSSDC *Moon Fact Sheet* (Moon/Earth 비교표) |
| 달 평균 반지름 | 1,737.4 km (= 0.2727 R⊕) | NASA NSSDC *Moon Fact Sheet* |
| 지구–달 평균 거리(장반경) | 384,400 km (= 60.34 R⊕) | NASA NSSDC *Moon Fact Sheet*, NASA Science *Moon Facts* |
| 달 공전 주기 | 27.32일 | NASA NSSDC *Moon Fact Sheet* |
| ISS 궤도 고도 | 약 413~422 km → **420 km** 사용 | Wikipedia *International Space Station* (근지점 413 km, 원지점 422 km), satellitemap.space |
| ISS 궤도 경사각 | 51.64° | Wikipedia *International Space Station*, ESA (51.6°) |
| ISS 공전 주기 | 약 92.9분 | Wikipedia *International Space Station* |
| ISS 크기(가장 긴 길이) | 109 m | NASA *Space Station Facts and Figures* |

도구가 그리는 기본 메시 크기(도구 소스에서 확인):

- 구(지구·달): 반지름 **1**
- 인공위성: 원기둥 본체(반지름 0.6, 높이 1.2) + 태양전지판, 가로 전체 폭 **5.2** (x = −2.6 ~ 2.6)
- 화살표: 로컬 **+X** 방향(길이 1.9)

이로부터 계산한 값(단위 R⊕):

| 값 | 식 | 결과 |
|---|---|---|
| 달 거리 | 384400 / 6371 | 60.336 |
| 달 크기 배율 | 1737.4 / 6371 | 0.2727 |
| ISS 궤도 반지름 | (6371 + 420) / 6371 | 1.0659 |
| ISS 크기 배율 | 0.109 km / 6371 / 5.2 | 3.29 × 10⁻⁶ |

도구의 식 입력칸에는 결과 숫자 대신 **위의 식을 그대로** 넣었습니다(예: `384400/6371`). 값이 어디서 왔는지 코드에 남기기 위해서입니다.

---

## Task 1 — 실제 비율로 만들기

![Task 1](images/task1.png)

*축 범위 ±70 R⊕. 가운데 파란 점이 지구, 아래쪽 작은 점이 달이다. ISS는 너무 작아서 보이지 않는다.*

### 변환 입력값 (축 범위 x, y, z = 70)

곱셈은 왼쪽에서 오른쪽으로 쓰고(M = M1·M2·…·p), 정점에는 **오른쪽부터** 적용됩니다.

| 물체 | M1 | M2 | M3 | M4 | M5 |
|---|---|---|---|---|---|
| 지구 | (단위행렬) | | | | |
| 달 | Rz(`18*t`) | T(`384400/6371`, 0, 0) | Rz(`180`) | Su(`1737.4/6371`) | |
| ISS | Rx(`51.64`) | Rz(`360*t`) | T(`(6371+420)/6371`, 0, 0) | Rz(`180`) | Su(`0.109/6371/5.2`) |

- **지구**는 원점에 반지름 1 그대로 둡니다. 단위가 R⊕이므로 지구에는 변환이 필요 없습니다.
- **시간 t**: `t`는 0~20을 반복하므로 달은 `18*t`(한 주기에 1바퀴), ISS는 `360*t`(한 주기에 20바퀴)로 정했습니다. 실제 비율(달 1바퀴 동안 ISS 약 423바퀴, 27.32일 ÷ 92.9분)을 쓰면 ISS가 프레임마다 수십 바퀴 돌아 멈춰 보이거나 깜빡이므로, **시간 비율은 실제가 아닙니다**. 크기와 거리만 실제 비율입니다.
- **ISS 궤도면**: 맨 앞의 Rx(51.64°)로 궤도면 전체를 적도면에서 51.64° 기울였습니다. 달 궤도는 단순화해서 적도면(xy 평면)에 두었습니다.

### Q1. 거리 단위와 그 단위를 고른 이유

**지구 반지름(R⊕ = 6,371 km)** 을 단위로 썼습니다.

- 도구의 구 메시가 반지름 1이므로 **지구에 배율을 걸 필요가 없고**, 다른 값도 "지구의 몇 배"로 바로 읽힙니다(달 거리 60.3, 달 크기 0.27).
- 가장 큰 값이 약 60이라 축 범위 70으로 장면 전체가 들어옵니다.
- km 단위(최대 384,400)나 m 단위(최대 3.8억)에 비해 숫자가 작아서 float32 정밀도 문제(Q2)가 덜합니다.
- Task 2에서 NDC로 줄일 때 배율도 `1/60.61`처럼 간단해집니다.

### Q2. 큰 숫자 때문에 생긴 문제

1. **크기 차이가 너무 커서 ISS를 볼 수 없습니다.** ISS(109 m)는 1.7 × 10⁻⁵ R⊕이고 달까지 거리는 60.3 R⊕라서, 두 값은 약 **350만 배** 차이가 납니다. 1280 px 화면에 ±70 R⊕를 담으면 1 px가 대략 0.1 R⊕(수백 km)이므로, ISS는 1픽셀의 수천분의 1 크기입니다. 달도 지름이 5 px 정도인 점으로만 보입니다.
2. **확대해도 볼 수 없습니다.** 도구의 원근 투영에서 near 평면이 `축 범위 × 0.002` = 0.14 R⊕(약 890 km)입니다. ISS까지 다가가면 ISS가 near 평면 안쪽에 들어가 잘려 나갑니다. 카메라의 최소 거리도 `축 범위 × 0.05` = 3.5 R⊕로 막혀 있습니다. 축 범위 하나로 "달까지 보기"와 "ISS를 가까이 보기"를 동시에 할 수 없습니다.
3. **float32 정밀도 문제가 생깁니다.** WebGL 행렬은 `Float32Array`(유효숫자 약 7자리)입니다. km 단위로 달 위치 384,400을 저장하면 그 근처에서 표현할 수 있는 간격이 2⁻⁵ km ≈ **31 m**가 됩니다. ISS 크기(109 m)와 비슷한 오차입니다. m 단위라면 3.8 × 10⁸ m 근처 간격이 32 m라서 같은 문제가 생기고, 수치 범위가 넓을수록 행렬을 곱할 때 자릿수 손실도 커집니다. 깊이 버퍼도 near:far 비가 1:30,000이라 가까운 물체의 깊이 정밀도가 떨어집니다.
4. **입력이 번거롭고 틀리기 쉽습니다.** 0.00000329 같은 값은 0 하나만 빠져도 10배가 틀립니다. 그래서 숫자 대신 `0.109/6371/5.2`처럼 식으로 입력했습니다.

### Q3. 달과 위성이 지구를 향하게 한 변환 단계

달의 행렬 `Rz(θ) · T(d,0,0) · Rz(180°) · Su(s)`를 정점에 적용하는 순서(오른쪽부터)로 보면:

1. **Su(s)**: 원점에서 크기만 줄입니다. 로컬 +X 화살표는 아직 +x 방향입니다.
2. **Rz(180°)**: 제자리에서 뒤로 돌려 **화살표가 −x 방향**을 보게 합니다.
3. **T(d,0,0)**: (d, 0, 0)으로 옮깁니다. 이 점에서 −x 방향은 원점, 곧 **지구 중심 방향**입니다.
4. **Rz(θ)**: 원점(지구 중심)을 축으로 위치와 방향을 **함께** 돌립니다. 원점을 지나는 회전은 "원점으로 향하는 방향"을 그대로 유지하므로, 공전하는 동안 화살표가 계속 지구를 가리킵니다(달의 동주기 자전, 즉 늘 같은 면이 지구를 향하는 것과 같습니다).

ISS도 같은 구조이고, 맨 앞의 **Rx(51.64°)** 역시 원점을 지나는 회전이라 지구를 향하는 성질을 깨지 않습니다.

순서가 틀리면 어떻게 되는지도 확인했습니다.

- `T · Rz(θ)`(이동 뒤 회전): 공전하지 않고 제자리에서 자전만 합니다.
- Rz(180°)를 빼면: 화살표가 지구 **바깥쪽**을 향합니다.

실험실에서 「로컬 +X 방향 화살표」를 켜고 t를 움직여, 두 화살표가 늘 지구 중심을 가리키는지 확인했습니다.

---

## Task 2 — NDC 범위(−1~1)에 맞추기

![Task 2](images/task2.png)

*축 범위 ±1. 모든 물체의 맨 앞에 같은 배율을 넣었기 때문에 Task 1과 같은 모습이 −1~1 안에 들어온다.*

### 변환 입력값 (축 범위 x, y, z = 1)

Task 1의 행렬 사슬 **맨 앞(M1)** 에 세 물체 모두 똑같이 `Su(1/60.61)`를 추가했습니다.

| 물체 | M1 (새로 추가) | 그 뒤 |
|---|---|---|
| 지구 | Su(`1/60.61`) | (없음) |
| 달 | Su(`1/60.61`) | Rz(`18*t`) · T(`384400/6371`,0,0) · Rz(`180`) · Su(`1737.4/6371`) |
| ISS | Su(`1/60.61`) | Rx(`51.64`) · Rz(`360*t`) · T(`(6371+420)/6371`,0,0) · Rz(`180`) · Su(`0.109/6371/5.2`) |

**배율 값을 고른 이유:** 장면에서 원점으로부터 가장 먼 점은 달의 바깥쪽 끝입니다. 그 거리는 60.336 + 0.2727 = **60.61 R⊕**이므로, 배율 1/60.61 ≈ **0.0165**를 쓰면 달 가장자리가 정확히 1에 닿습니다. 과제 안내의 "약 0.015"를 쓰면 달 중심이 약 0.91에 와서 조금 여유가 생깁니다. 저는 계산 근거가 드러나도록 식 `1/60.61`을 그대로 넣었습니다.

**세 물체에 같은 배율을 쓴 이유:** 균등 배율 S는 모든 점에 같은 비율을 곱합니다(S·p = k·p). 같은 k를 모든 물체에 걸면 **물체 사이의 거리와 크기 비율이 모두 그대로** 유지됩니다. 물체마다 다른 k를 쓰면 달은 0.9에 있는데 지구는 크게 그려지는 식으로 실제 비율이 깨집니다.

### Q. 배율을 맨 뒤에 두면 어떻게 되는가

![배율을 맨 뒤에 둔 경우](images/task2-wrong.png)

*비교: Su(1/60.61)를 사슬 맨 뒤에 둔 경우. 달은 x = 60.3에 그대로 남아 ±1 화면 밖으로 사라지고, 원점에는 지구만 보인다.*

- **맨 앞:** `M = S · (Rz · T · Rz · Su)`. 정점을 먼저 제자리로 옮긴 다음 마지막에 S가 적용되므로, **위치(이동 성분)와 크기가 함께** 1/60.61로 줄어듭니다. 행렬로 보면 S·[R | t] = [kR | k·t]라서 이동 벡터 t도 k배가 됩니다. 달은 60.34 → 0.9955로 옵니다.
- **맨 뒤:** `M = (Rz · T · Rz · Su) · S`. S가 정점에 **가장 먼저** 적용되어 메시만 원점에서 작아지고, 그 뒤의 T(60.34, 0, 0)는 그대로 적용됩니다. 행렬로 보면 [R | t]·S = [R·k | t]라서 이동 성분 t는 바뀌지 않습니다. 그래서 **위치는 그대로이고 크기만 60배 작아지며, 달은 x = 60.3, 곧 화면 밖에 남습니다**(위 캡처). 지구는 원래 원점에 있어서 차이가 없어 보이는 것뿐입니다.

정리하면, "장면 전체(세계 좌표)"를 바꾸는 변환은 가장 왼쪽, 곧 마지막에 적용되는 자리에 두어야 합니다.

---

## Task 3 — 보는 사람을 위한 표현

![Task 3](images/task3.png)

*거리는 로그로 압축하고 ISS 크기는 과장한 표현. 왼쪽 아래의 읽는 법 상자에 무엇을 바꿨는지 적어 두었다.*

### Q1. 실제 비율이 정보 전달에 알맞은가?

**알맞지 않다고 판단했습니다.** Task 1, 2의 캡처처럼 실제 비율에서는:

- 달이 보이도록 화면을 잡으면 지구는 몇 픽셀, 달은 점 하나, **ISS는 아예 보이지 않습니다**. "지구·달·위성"을 보여 주는 장면인데 셋 중 하나가 없습니다.
- ISS 궤도는 지표에서 0.066 R⊕ 위라서, 확대해도 **지구 표면에 붙어 있는 것**처럼 보입니다.
- 화살표로 확인한 "지구를 향하는 방향"도 너무 작아서 읽을 수 없습니다.

실제 비율은 "우주는 거의 비어 있고 달은 아주 멀다"는 **한 가지 사실을 강하게 보여 주는 데는** 좋습니다. 하지만 세 물체의 관계(무엇이 어디를 어떻게 도는가)를 전달하는 데는 맞지 않습니다.

### Q2. 제안한 표현: 거리 로그 압축 + 위성 크기 과장 + 읽는 법 표시

1. **거리 로그 압축.** 지표에서의 높이 h(단위 R⊕)를 아래 식으로 바꿔 화면 거리를 정했습니다.

   d′ = 1 + log₁₀(1 + h / 0.01)

   | 물체 | 실제 높이 h | 실제 중심 거리 | 표현 거리 d′ |
   |---|---|---|---|
   | ISS | 420/6371 = 0.0659 | 1.066 | **1.880** |
   | 달 | 60.336 − 1 = 59.34 | 60.336 | **4.773** |

   - 기준 0.01 R⊕(≈ 64 km)로 나눈 것은 ISS 고도처럼 작은 값도 지표에서 눈에 띄게 떨어뜨리기 위해서입니다.
   - 단조 증가 함수이므로 **"ISS가 달보다 가깝다"는 순서는 유지**됩니다.
   - 도구의 식에는 log가 없어서 계산한 결과를 T의 값으로 넣었습니다.

2. **ISS 크기 과장.** Su(`0.06`)로 전체 폭 5.2 × 0.06 = 0.31 R⊕(약 2,000 km)가 되게 했습니다. 실제(3.29 × 10⁻⁶)의 약 **18,000배**입니다.
3. **지구와 달의 크기는 실제 비율(0.2727) 그대로** 두었습니다. 거리와 위성 크기만 바꾸고, 바꾸지 않아도 읽히는 것은 사실대로 두어 왜곡을 줄였습니다.
4. **읽는 법 표시.** 로그 압축에서는 선형 축척 막대가 의미가 없으므로, `task3.html` 왼쪽 아래에 **어떤 값을 어떻게 바꿨는지 적은 상자**를 추가했습니다. 내보낸 코드에서 추가한 부분은 이 `<div id="legend">` 하나뿐입니다.

변환 입력값 (축 범위 x, y, z = 6):

| 물체 | M1 | M2 | M3 | M4 | M5 |
|---|---|---|---|---|---|
| 지구 | (단위행렬) | | | | |
| 달 | Rz(`18*t`) | T(`4.773`, 0, 0) | Rz(`180`) | Su(`1737.4/6371`) | |
| ISS | Rx(`51.64`) | Rz(`360*t`) | T(`1.880`, 0, 0) | Rz(`180`) | Su(`0.06`) |

사슬 구조(공전 회전 · 이동 · 180° 회전 · 크기)는 Task 1과 같아서, 공전 중에도 지구를 향하는 성질은 그대로 유지됩니다.

### Q3. 얻는 것과 잃는 것

**얻는 것**

- 세 물체가 한 화면에 모두 보이고, 각각의 공전과 ISS 궤도의 기울기(51.64°)가 눈에 보입니다.
- 화살표로 "달과 위성이 늘 지구를 향한다"는 관계를 확인할 수 있습니다.
- 가까운 쪽과 먼 쪽의 순서, 지구와 달의 크기 비율은 사실 그대로입니다.

**잃는 것**

- **거리 비율이 사라집니다.** 실제 높이 비(ISS : 달)는 약 1 : 900인데 화면에서는 0.88 : 3.77 ≈ 1 : 4.3입니다. 이 그림만 보면 "달은 지구 몇 개 거리에 있다"고 오해할 수 있습니다(실제로는 지구 약 30개가 들어가는 거리).
- **위성 크기가 거짓입니다.** ISS가 수천 km 크기처럼 보입니다.
- 로그 눈금은 일반인에게 직관적이지 않아서, **읽는 법 상자 없이는 오해하기 쉽습니다**.
- 시간 비율(공전 속도)도 실제가 아닙니다. Task 1부터 그렇습니다.

그래서 이 표현은 "관계와 구조"를 설명할 때 쓰고, "실제 크기감"을 보여 줄 때는 Task 1 화면을 함께 보여 주는 것이 좋다고 생각합니다.

---

## 파일 구성

```
week2/
├── week2.md            (이 보고서)
├── task1.html          (실험실 「실행 코드 내려받기」 결과)
├── task2.html
├── task3.html          (내려받은 코드 + 읽는 법 상자)
├── transforms1.json    (실험실 설정 JSON)
├── transforms2.json
├── transforms3.json
└── images/
    ├── task1.png
    ├── task2.png
    ├── task2-wrong.png (배율을 맨 뒤에 둔 비교용)
    └── task3.png
```

## 참고 자료

- NASA NSSDC, *Moon Fact Sheet* — https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
- NASA Science, *Moon Facts* — https://science.nasa.gov/moon/facts/
- NASA, *Space Station Facts and Figures* — https://www.nasa.gov/international-space-station/space-station-facts-and-figures/
- Wikipedia, *International Space Station* — https://en.wikipedia.org/wiki/International_Space_Station
- ESA, *ISS: International Space Station* — https://m.esa.int/Our_Activities/Human_Spaceflight/International_Space_Station/ISS_International_Space_Station
- satellitemap.space — https://satellitemap.space/
