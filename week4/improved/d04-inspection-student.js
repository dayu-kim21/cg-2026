/* ============================================================================
   개선 버전 — "지점을 고르면 읽기 좋은 곳으로 데려다주고, 지금 어디인지 잃지 않게"

   사용자 : 시설을 처음 보는 점검자 (3D 조작에 익숙하지 않음)
   목표   : ① 여섯 표지를 확대·회전 씨름 없이 읽는다 (명판 가독성)
            ② 지금 보는 곳이 건물 어디인지, 무엇을 아직 안 봤는지 안다 (위치 파악·누락 방지)
            ③ O1·O2 를 축에 맞춘 직교 뷰에서 같은 배율로 비교한다

   기능 (기존 트랙볼은 그대로 두고 그 위에 얹었다)
     1. 지점 목록·이전/다음 → 그 표지 앞 "읽기 좋은 거리"로 부드럽게 이동
        - target = 표지 중심, eye = 표지 정면 법선 방향으로 거리 d, up = +y
        - d 는 표지 크기와 FOV 로 계산 (표지 높이가 화면의 32% 가 되도록)
        - 도착하면 트랙볼 회전 중심이 그 표지가 된다 → 돌려 봐도 대상이 화면에 남는다
     2. "명판 읽기 / 주변 보기" 두 단계 시점 (주변 보기 = 거리 4배 + 조금 위에서)
     3. 오른쪽 위 전체 지도(위에서 본 직교 투영) — 현재 카메라 위치·방향, 각 지점, 확인 여부
        지도의 지점 표시를 클릭해도 이동한다
     4. O1 전면 / O2 오른쪽 측면 직교 뷰 + 0.5 m 격자 + 마우스 십자선 + 클릭으로 기준선 고정
        두 대상이 한 화면·한 배율에 들어오므로 그대로 비교할 수 있다
     5. 지점별 "확인함" 체크와 진행 표시 (n/8)

   이 파일과 index.html 만 바꿨고, 모델·렌더러·트랙볼 파일은 baseline 과 같다.
   ============================================================================ */
(() => {
  'use strict';
  const viewer = window.InspectionViewer;
  if (!viewer) return;
  const { canvas, model, controls } = viewer;
  const state = controls.state;

  /* ── 작은 벡터·쿼터니언 도구 (controls.js 와 같은 규칙: [x, y, z, w]) ── */
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const scl = (a, s) => a.map(v => v * s);
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const len = a => Math.hypot(...a);
  const qmul = (a, b) => [
    a[3]*b[0] + a[0]*b[3] + a[1]*b[2] - a[2]*b[1],
    a[3]*b[1] - a[0]*b[2] + a[1]*b[3] + a[2]*b[0],
    a[3]*b[2] + a[0]*b[1] - a[1]*b[0] + a[2]*b[3],
    a[3]*b[3] - a[0]*b[0] - a[1]*b[1] - a[2]*b[2]];
  const qnorm = q => { const n = Math.hypot(...q) || 1; return q.map(v => v / n); };
  const qrot = (q, v) => qmul(qmul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
  function slerp(a, b, t) {
    let d = a[0]*b[0] + a[1]*b[1] + a[2]*b[2] + a[3]*b[3];
    if (d < 0) { b = b.map(v => -v); d = -d; }           // 짧은 쪽으로 돈다
    if (d > 0.9995) return qnorm(lerp(a, b, t));
    const th = Math.acos(d), s = Math.sin(th);
    return a.map((v, i) => (v * Math.sin((1 - t) * th) + b[i] * Math.sin(t * th)) / s);
  }
  // 카메라 오프셋 방향을 yaw(좌우)·pitch(위에서 내려다보는 각)로 만든다.
  // controls.camera() 는 eye = target + rotate(q, [0,0,distance]) 이므로
  // q 가 +z 를 (sin yaw·cos pitch, sin pitch, cos yaw·cos pitch) 로 보내면 된다.
  const qYawPitch = (yaw, pitch) =>
    qnorm(qmul([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(-pitch / 2), 0, 0, Math.cos(-pitch / 2)]));

  /* ── 관찰 지점 정보 ── */
  const tasks = model.tasks;                               // P1~P6, O1, O2
  const byId = id => model.boxes.find(b => b.id === id);
  function groupBounds(group) {                            // 비교 대상 묶음의 경계 상자
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const b of model.boxes) if (b.group === group)
      for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], b.position[i] - b.size[i] / 2); max[i] = Math.max(max[i], b.position[i] + b.size[i] / 2); }
    return { min, max, center: lerp(min, max, 0.5) };
  }
  const ORTHO = {
    O1: { group: 'comparison-front', label: '전면 직교 뷰 — +z 에서 −z 방향, 화면 가로 = x, 세로 = y', axisH: 'x', axisV: 'y' },
    O2: { group: 'comparison-side',  label: '오른쪽 측면 직교 뷰 — +x 에서 −x 방향, 화면 가로 = z(왼쪽이 +z), 세로 = y', axisH: 'z', axisV: 'y' },
  };
  for (const c of model.comparisons) {
    const o = ORTHO[c.id], b = groupBounds(o.group);
    o.dir = c.viewDirection;                               // 카메라가 바라보는 방향
    o.center = b.center;
    // 세로 범위: 비교 묶음 전체가 들어오도록 (위아래 25% 여유). 두 대상이 같은 화면에 있으므로 배율이 같다.
    o.half0 = (b.max[1] - b.min[1]) / 2 * 1.25;
    o.yaw = Math.atan2(-o.dir[0], -o.dir[2]);              // 카메라는 -dir 쪽에 선다
  }

  /* ── 상태 ── */
  const FILL = 0.32;              // 표지 높이가 화면 높이의 32% 가 되게
  const ui = { current: -1, level: 'read', mode: 'free', checked: new Set(), anim: null,
               ortho: null, mouse: null, guides: [], isolate: true };

  /* 직교 비교 뷰에서는 시선 방향으로 멀리 떨어진 다른 구조물이 겹쳐 보인다
     (예: O2 측면 뷰에서 본관 2층의 파란 제어함이 장치 A 와 같은 색으로 겹침).
     그래서 비교 뷰에 있는 동안만 비교 묶음과 바닥(site) 외의 모델을 숨긴다.
     숨긴 상태는 화면에 표시하고, 체크를 끄거나 비교 뷰를 나가면 바로 복원한다. */
  const HIDE_GROUPS = ['structure', 'furniture', 'roof', 'equipment', 'entry'];
  function applyHidden() {
    viewer.hidden.clear();
    if (ui.mode === 'ortho' && ui.isolate) HIDE_GROUPS.forEach(g => viewer.hidden.add(g));
    const box = host.querySelector('#g-isolate'); if (box) box.checked = ui.isolate;
  }

  function aspect() { return canvas.width / Math.max(1, canvas.height); }

  // 표지를 읽기 좋은 거리: 화면 높이 H(d) = 2·d·tan(fov/2) 에서 표지 높이가 FILL 비율이 되게.
  // 표지가 가로로 길면 폭 기준(화면 폭의 60%)도 함께 보고 더 먼 쪽을 고른다.
  function readingDistance(sign) {
    const t = Math.tan(state.fov * Math.PI / 360);
    const dH = sign.size[1] / (FILL * 2 * t);
    const dW = sign.size[0] / (0.6 * 2 * t * aspect());
    return Math.max(dH, dW, 0.35);
  }

  // 지점 하나의 카메라 목적지 (트랙볼 상태로 표현: target / distance / rotation)
  function poseFor(task, level) {
    if (ORTHO[task.id]) {
      const o = ORTHO[task.id];
      // 직교 뷰로 들어가기 직전의 원근 시점 — 같은 방향, 비슷한 크기로 보이는 거리
      return { target: o.center, distance: o.half0 / Math.tan(state.fov * Math.PI / 360), rotation: qYawPitch(o.yaw, 0) };
    }
    const d = readingDistance(task);
    if (level === 'context') return { target: task.position, distance: d * 4, rotation: qYawPitch(task.yaw, 0.32) };
    return { target: task.position, distance: d, rotation: qYawPitch(task.yaw, 0.14) };
  }

  /* ── 부드러운 이동 — 멀리 갈 때는 잠깐 뒤로 물러났다 들어간다(벽을 뚫고 지나가지 않도록) ── */
  function flyTo(pose, onDone) {
    const from = { target: [...state.target], distance: state.distance, rotation: [...state.rotation] };
    const travel = len(sub(pose.target, from.target));
    const bump = travel > 1 ? Math.min(18, 4 + travel * 0.9) : 0;
    ui.anim = { from, to: pose, bump, t0: performance.now(), dur: 650 + Math.min(900, travel * 60), onDone };
  }
  function stepAnim(now) {
    const a = ui.anim; if (!a) return;
    let t = Math.min(1, (now - a.t0) / a.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // ease-in-out
    state.target = lerp(a.from.target, a.to.target, e);
    state.distance = a.from.distance + (a.to.distance - a.from.distance) * e + a.bump * Math.sin(Math.PI * e);
    state.rotation = qnorm(slerp(a.from.rotation, a.to.rotation, e));
    if (t >= 1) { ui.anim = null; a.onDone && a.onDone(); }
  }

  function exitOrtho() { if (ui.mode === 'ortho') { ui.mode = 'free'; ui.ortho = null; ui.guides = []; applyHidden(); } }

  function select(i, level = 'read') {
    if (i < 0 || i >= tasks.length) return;
    exitOrtho();
    ui.current = i; ui.level = level;
    const task = tasks[i];
    const pose = poseFor(task, level);
    if (ORTHO[task.id]) {
      ui.mode = 'approach';
      flyTo(pose, () => {
        const o = ORTHO[task.id];
        ui.mode = 'ortho';
        ui.ortho = { id: task.id, center: [...o.center], half: o.half0 };
        ui.guides = [];
        applyHidden();
      });
    } else {
      ui.mode = 'focus';
      flyTo(pose);
    }
    state.actions++;
    refreshPanel();
  }
  function goHome() {
    exitOrtho(); ui.anim = null; ui.mode = 'free'; ui.current = -1;
    refreshPanel();
  }

  /* ── 패널 UI ── */
  const host = document.querySelector('#student-ui');
  host.innerHTML = `
    <section class="guide">
      <h2>관찰 안내 <span id="g-progress"></span></h2>
      <div class="g-list" id="g-list"></div>
      <div class="g-row"><button class="btn" id="g-prev" type="button">◀ 이전</button><button class="btn" id="g-next" type="button">다음 ▶</button></div>
      <div class="g-current" id="g-current">지점을 고르면 그 표지를 읽기 좋은 위치로 이동합니다.</div>
      <div class="g-row"><button class="btn" id="g-read" type="button">명판 읽기</button><button class="btn" id="g-context" type="button">주변 보기</button></div>
      <div class="g-row"><button class="btn g-check" id="g-check" type="button">✔ 이 지점 확인함</button></div>
      <div class="g-row g-ortho" id="g-ortho-tools" hidden><button class="btn" id="g-clear" type="button">기준선 지우기</button><button class="btn" id="g-reset-zoom" type="button">배율 처음대로</button></div>
      <label class="g-iso" id="g-iso-row" hidden><input type="checkbox" id="g-isolate" checked> 비교 대상만 보기 (뒤쪽 건물·장치 숨김)</label>
      <p class="g-keys">단축키: N 다음 · P 이전 · R 명판 읽기 · C 주변 보기 · Enter 확인 · Esc/Home 전체 보기</p>
    </section>`;
  const $ = s => host.querySelector(s);
  tasks.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'g-item'; b.dataset.i = i;
    b.innerHTML = `<span class="g-id">${t.id}</span><span class="g-name">${t.name}</span><span class="g-mark"></span>`;
    b.addEventListener('click', () => select(i));
    $('#g-list').appendChild(b);
  });
  $('#g-prev').addEventListener('click', () => select(ui.current <= 0 ? tasks.length - 1 : ui.current - 1));
  $('#g-next').addEventListener('click', () => select((ui.current + 1) % tasks.length));
  $('#g-read').addEventListener('click', () => ui.current >= 0 && select(ui.current, 'read'));
  $('#g-context').addEventListener('click', () => ui.current >= 0 && select(ui.current, 'context'));
  $('#g-check').addEventListener('click', toggleCheck);
  $('#g-clear').addEventListener('click', () => { ui.guides = []; state.actions++; });
  $('#g-isolate').addEventListener('change', e => { ui.isolate = e.target.checked; applyHidden(); state.actions++; });
  $('#g-reset-zoom').addEventListener('click', () => { if (ui.ortho) { const o = ORTHO[ui.ortho.id]; ui.ortho.center = [...o.center]; ui.ortho.half = o.half0; state.actions++; } });
  document.querySelector('#home').addEventListener('click', goHome);   // 기존 전체 보기 버튼도 모드를 끝낸다

  function toggleCheck() {
    if (ui.current < 0) return;
    const id = tasks[ui.current].id;
    ui.checked.has(id) ? ui.checked.delete(id) : ui.checked.add(id);
    state.actions++;
    refreshPanel();
  }
  function refreshPanel() {
    $('#g-progress').textContent = `확인 ${ui.checked.size}/${tasks.length}`;
    host.querySelectorAll('.g-item').forEach(b => {
      const t = tasks[+b.dataset.i];
      b.classList.toggle('on', +b.dataset.i === ui.current);
      b.classList.toggle('done', ui.checked.has(t.id));
      b.querySelector('.g-mark').textContent = ui.checked.has(t.id) ? '✔' : '';
    });
    const t = tasks[ui.current];
    $('#g-current').innerHTML = t
      ? `<b>${t.id} ${t.name}</b><br>${t.task}` + (ORTHO[t.id] ? '<br><small>휠: 확대·축소 · 드래그: 이동 · 클릭: 기준선 고정</small>' : '<br><small>드래그하면 이 표지를 중심으로 돌아갑니다.</small>')
      : '지점을 고르면 그 표지를 읽기 좋은 위치로 이동합니다.';
    $('#g-check').textContent = t && ui.checked.has(t.id) ? '↺ 확인 취소' : '✔ 이 지점 확인함';
    $('#g-check').disabled = !t;
    const ortho = t && ORTHO[t.id];
    $('#g-read').disabled = !t || ortho; $('#g-context').disabled = !t || ortho;
    $('#g-ortho-tools').hidden = !ortho;
    $('#g-iso-row').hidden = !ortho;
  }
  refreshPanel();

  canvas.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'n') select((ui.current + 1) % tasks.length);
    else if (k === 'p') select(ui.current <= 0 ? tasks.length - 1 : ui.current - 1);
    else if (k === 'r' && ui.current >= 0) select(ui.current, 'read');
    else if (k === 'c' && ui.current >= 0) select(ui.current, 'context');
    else if (k === 'enter') toggleCheck();
    else if (k === 'escape') { goHome(); controls.home(); }
    else if (e.key === 'Home') goHome();
  });

  /* ── 겹쳐 그리는 2D 캔버스 (지도 표시·격자·십자선·안내 글) ── */
  const overlay = document.createElement('canvas');
  overlay.className = 'overlay';
  canvas.parentElement.appendChild(overlay);
  const ctx = overlay.getContext('2d');

  // 지도 영역 (CSS 픽셀, 왼쪽 위 원점)
  const B = model.bounds;
  const MAP = { cx: (B.min[0] + B.max[0]) / 2, cz: (B.min[2] + B.max[2]) / 2,
                halfZ: (B.max[2] - B.min[2]) / 2 * 1.08 };
  function mapRect() {
    const r = canvas.getBoundingClientRect();
    // 직교 비교 뷰에서는 비교 대상의 위쪽 모서리를 가리지 않도록 작게 줄여 오른쪽 아래로 옮긴다
    const ortho = ui.mode === 'ortho';
    const w = Math.round(ortho ? Math.min(220, Math.max(140, r.width * 0.18)) : Math.min(340, Math.max(170, r.width * 0.27)));
    const h = Math.round(w / 1.5);
    return { x: r.width - w - 10, y: ortho ? r.height - h - 30 : 10, w, h };
  }
  // 위에서 본 직교 투영: eye 는 위(+y), up = −z → 화면 위쪽이 건물 뒤(−z), 아래쪽이 건물 앞(+z)
  function mapToScreen(p, m) {
    const halfX = MAP.halfZ * m.w / m.h;
    return [m.x + m.w / 2 + (p[0] - MAP.cx) / halfX * m.w / 2,
            m.y + m.h / 2 + (p[2] - MAP.cz) / MAP.halfZ * m.h / 2];
  }

  // 직교 비교 뷰의 월드 ↔ 화면 (CSS 픽셀). O1: 가로 = x, O2: 가로 = −z
  function orthoAxes(id) { return id === 'O1' ? { h: [1, 0, 0], v: [0, 1, 0] } : { h: [0, 0, -1], v: [0, 1, 0] }; }
  function orthoToScreen(p) {
    const r = canvas.getBoundingClientRect(), o = ui.ortho, ax = orthoAxes(o.id);
    const pxPerM = (r.height / 2) / o.half;
    const d = sub(p, o.center);
    return [r.width / 2 + (d[0]*ax.h[0] + d[1]*ax.h[1] + d[2]*ax.h[2]) * pxPerM,
            r.height / 2 - (d[0]*ax.v[0] + d[1]*ax.v[1] + d[2]*ax.v[2]) * pxPerM];
  }
  function screenToOrtho(sx, sy) {     // 화면 → (가로축 값, 세로축 값) 월드 좌표
    const r = canvas.getBoundingClientRect(), o = ui.ortho, pxPerM = (r.height / 2) / o.half;
    const u = (sx - r.width / 2) / pxPerM, v = -(sy - r.height / 2) / pxPerM;
    if (o.id === 'O1') return { h: o.center[0] + u, v: o.center[1] + v };
    return { h: o.center[2] - u, v: o.center[1] + v };   // O2 가로축은 z (왼쪽이 +z)
  }

  /* ── 입력: 지도 클릭, 직교 뷰의 휠·드래그·클릭 ──
     부모 요소에서 capture 단계로 먼저 받아, 필요할 때만 트랙볼로 가지 않게 막는다. */
  const vp = canvas.parentElement;
  let orthoDrag = null;
  vp.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = mapRect();
    if (x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) {          // 지도 위
      e.stopPropagation(); e.preventDefault();
      let best = -1, bd = 18;
      tasks.forEach((t, i) => { const s = mapToScreen(t.position, m), d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) select(best);
      return;
    }
    if (ui.mode === 'ortho') {
      e.stopPropagation(); e.preventDefault();
      orthoDrag = { x: e.clientX, y: e.clientY, c: [...ui.ortho.center], moved: false };
    }
  }, true);
  window.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ui.mouse = (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) ? [e.clientX - r.left, e.clientY - r.top] : null;
    if (!orthoDrag || !ui.ortho) return;
    const dx = e.clientX - orthoDrag.x, dy = e.clientY - orthoDrag.y;
    if (Math.hypot(dx, dy) > 3) orthoDrag.moved = true;
    const mPerPx = ui.ortho.half / (r.height / 2), ax = orthoAxes(ui.ortho.id);
    ui.ortho.center = orthoDrag.c.map((v, i) => v - dx * mPerPx * ax.h[i] + dy * mPerPx * ax.v[i]);
  });
  window.addEventListener('pointerup', e => {
    if (!orthoDrag || !ui.ortho) { orthoDrag = null; return; }
    if (!orthoDrag.moved) {                                     // 클릭 = 기준선 고정
      const r = canvas.getBoundingClientRect(), w = screenToOrtho(e.clientX - r.left, e.clientY - r.top);
      ui.guides.push(w); if (ui.guides.length > 6) ui.guides.shift();
    }
    state.actions++;
    orthoDrag = null;
  });
  vp.addEventListener('wheel', e => {
    if (ui.mode !== 'ortho') return;
    e.stopPropagation(); e.preventDefault();
    ui.ortho.half = Math.max(0.3, Math.min(12, ui.ortho.half * Math.exp(e.deltaY * 0.001)));
    state.actions++;
  }, { capture: true, passive: false });

  /* ── 그리기 ── */
  viewer.render = v => {
    stepAnim(performance.now());
    const W = canvas.width, H = canvas.height;
    // ① 주 화면
    if (ui.mode === 'ortho') {
      const o = ui.ortho, dir = ORTHO[o.id].dir;
      v.drawView({ eye: sub(o.center, scl(dir, 60)), target: o.center, up: [0, 1, 0],
                   orthographic: true, halfHeight: o.half, near: 1, far: 140 }, [0, 0, W, H]);
    } else {
      v.drawView(controls.camera(), [0, 0, W, H]);
    }
    // ② 전체 지도 (위에서 본 직교 투영, 자기 화면 비율 사용)
    const dpr = W / Math.max(1, canvas.getBoundingClientRect().width), m = mapRect();
    const mx = Math.round(m.x * dpr), my = Math.round(H - (m.y + m.h) * dpr), mw = Math.round(m.w * dpr), mh = Math.round(m.h * dpr);
    const saved = [...v.hidden]; v.hidden.clear();          // 지도는 숨김과 관계없이 건물 전체를 보여 준다
    v.drawView({ eye: [MAP.cx, 60, MAP.cz], target: [MAP.cx, 0, MAP.cz], up: [0, 0, -1],
                 orthographic: true, halfHeight: MAP.halfZ, near: 1, far: 100 }, [mx, my, mw, mh]);
    saved.forEach(h => v.hidden.add(h));
    drawOverlay(dpr, m);
  };

  function drawOverlay(dpr, m) {
    const r = canvas.getBoundingClientRect();
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (overlay.width !== w || overlay.height !== h) { overlay.width = w; overlay.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.font = '12px system-ui, sans-serif';

    if (ui.mode === 'ortho') drawOrthoGuides(r);

    // 지도 테두리·표시
    ctx.strokeStyle = '#1b2430'; ctx.lineWidth = 1.5; ctx.strokeRect(m.x + .5, m.y + .5, m.w, m.h);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(m.x, m.y + m.h, m.w, 18);
    ctx.fillStyle = '#1b2430'; ctx.fillText('전체 지도 · 위에서 본 모습 · 아래쪽이 건물 앞(+z)', m.x + 4, m.y + m.h + 13);
    // 현재 카메라 위치와 시선
    if (ui.mode !== 'ortho') {
      const cam = controls.camera(), e = mapToScreen(cam.eye, m), t = mapToScreen(cam.target, m);
      ctx.strokeStyle = '#d62f2f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(t[0], t[1]); ctx.stroke();
      ctx.fillStyle = '#d62f2f'; ctx.beginPath(); ctx.arc(e[0], e[1], 5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(t[0], t[1], 3, 0, 7); ctx.fill();
    } else {
      const o = ui.ortho, c = mapToScreen(o.center, m), dir = ORTHO[o.id].dir, e = mapToScreen(sub(o.center, scl(dir, 4)), m);
      ctx.strokeStyle = '#d62f2f'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    tasks.forEach((t, i) => {
      const s = mapToScreen(t.position, m), done = ui.checked.has(t.id), cur = i === ui.current;
      ctx.fillStyle = done ? '#1f9d55' : cur ? '#2f6fde' : '#ffffff';
      ctx.strokeStyle = '#1b2430'; ctx.lineWidth = cur ? 2.5 : 1;
      ctx.beginPath(); ctx.arc(s[0], s[1], cur ? 9 : 7.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = done || cur ? '#fff' : '#1b2430'; ctx.font = 'bold 9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(t.id, s[0], s[1] + 3); ctx.textAlign = 'left'; ctx.font = '12px system-ui, sans-serif';
    });

    // 왼쪽 위 상태 글
    const t = tasks[ui.current];
    let line1 = '전체 보기 · 자유 회전 (회전 중심 = 건물)';
    if (t && ui.mode === 'ortho') line1 = `${t.id} ${t.name} · ${ORTHO[t.id].label}`;
    else if (t) line1 = `${t.id} ${t.name} · ${ui.level === 'read' ? '명판 읽기' : '주변 보기'} · 회전 중심 = 이 표지`;
    const line2 = `확인 ${ui.checked.size}/${tasks.length}` + (ui.mode === 'ortho'
      ? ` · 직교 투영 · 화면 세로 ${(ui.ortho.half * 2).toFixed(2)} m` + (viewer.hidden.size ? ' · 숨김: 비교 대상 외 건물·장치 (패널 체크 해제로 복원)' : ' · 숨김 없음')
      : ` · 원근 투영 FOV ${state.fov}° · 거리 ${state.distance.toFixed(2)} m`);
    ctx.font = '13px system-ui, sans-serif';
    const tw = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 16;
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(10, 10, tw, 44);
    ctx.fillStyle = '#1b2430'; ctx.fillText(line1, 18, 28); ctx.fillStyle = '#4a5563'; ctx.fillText(line2, 18, 46);
  }

  function drawOrthoGuides(r) {
    const o = ui.ortho, pxPerM = (r.height / 2) / o.half;
    const step = o.half > 3 ? 1 : o.half > 1.2 ? 0.5 : 0.1;
    const a = screenToOrtho(0, r.height), b = screenToOrtho(r.width, 0);
    const hMin = Math.min(a.h, b.h), hMax = Math.max(a.h, b.h);
    ctx.lineWidth = 1; ctx.font = '11px ui-monospace, monospace';
    // 세로축(y) 격자 = 수평선
    for (let yv = Math.ceil(a.v / step) * step; yv <= b.v; yv += step) {
      const sy = r.height / 2 - (yv - o.center[1]) * pxPerM;
      ctx.strokeStyle = 'rgba(30,40,60,.18)'; ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(r.width, sy); ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,60,.7)'; ctx.fillText(`y ${yv.toFixed(step < 1 ? 1 : 0)}`, 4, sy - 2);
    }
    // 가로축 격자 = 수직선 (O1: x, O2: z)
    for (let hv = Math.ceil(hMin / step) * step; hv <= hMax; hv += step) {
      const p = o.id === 'O1' ? [hv, o.center[1], o.center[2]] : [o.center[0], o.center[1], hv];
      const sx = orthoToScreen(p)[0];
      ctx.strokeStyle = 'rgba(30,40,60,.18)'; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, r.height); ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,60,.7)'; ctx.fillText(`${ORTHO[o.id].axisH} ${hv.toFixed(step < 1 ? 1 : 0)}`, sx + 2, r.height - 6);
    }
    // 고정한 기준선
    ctx.strokeStyle = '#d62f2f'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
    for (const g of ui.guides) {
      const sy = r.height / 2 - (g.v - o.center[1]) * pxPerM;
      const sx = orthoToScreen([o.id === 'O1' ? g.h : o.center[0], o.center[1], o.id === 'O1' ? o.center[2] : g.h])[0];
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(r.width, sy); ctx.moveTo(sx, 0); ctx.lineTo(sx, r.height); ctx.stroke();
    }
    ctx.setLineDash([]);
    // 마우스 십자선과 좌표
    if (ui.mouse && !orthoDrag) {
      const [x, y] = ui.mouse, w = screenToOrtho(x, y);
      ctx.strokeStyle = 'rgba(47,111,222,.9)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(r.width, y); ctx.moveTo(x, 0); ctx.lineTo(x, r.height); ctx.stroke();
      const label = `${ORTHO[o.id].axisH} ${w.h.toFixed(2)} m · y ${w.v.toFixed(2)} m`;
      ctx.font = '12px ui-monospace, monospace';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x + 8, y + 8, tw, 18);
      ctx.fillStyle = '#1b2430'; ctx.fillText(label, x + 13, y + 21);
    }
    // 축척 막대 1 m
    ctx.fillStyle = '#1b2430'; ctx.fillRect(14, r.height - 30, pxPerM, 4);
    ctx.font = '12px system-ui, sans-serif'; ctx.fillText('1 m', 14, r.height - 36);
  }

  window.InspectionGuide = { select, goHome, ui };          // 시험·캡처용
})();
