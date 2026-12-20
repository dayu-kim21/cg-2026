/* 8주차 통합 시연 — 같은 장면(별·행성·공전 위성·관측실)을 두 방식으로 그린다.
 *   ① 래스터화: 구 메시 → 정점 셰이더(P·V·M) → 래스터화·보간 → 프래그먼트에서 같은 조명 공식
 *   ② Ray tracing: 픽셀마다 카메라 광선 → 구 교차 → 같은 조명 공식 + 그림자 광선
 * 재질·조명 공식은 두 방식이 같고, "보이는 표면을 찾는 방법"과 "가림을 아는지"만 다르다.
 */
(() => {
  'use strict';
  const cv=document.querySelector('#cv'),gl=D.context(cv);
  if(!gl)return;
  const M4=D.M4;

  /* ---------- ② Ray tracing: 7주차 실습 1과 같은 셰이더 ---------- */
  const RAY_VS=`#version 300 es
  layout(location=0) in vec2 aPos;
  void main(){gl_Position=vec4(aPos,0.0,1.0);}`;
  const RAY_FS=`#version 300 es
  precision highp float;
  uniform vec2 uRes;
  uniform vec3 uEye;
  uniform int uShadow;
  uniform vec4 uBodies[3];   // xyz = 중심, w = 반지름
  uniform vec3 uColors[3];
  out vec4 outColor;

  // TODO 1 — 픽셀 좌표를 화면 중앙 (0,0) 기준으로 옮기고, 카메라의 forward·right·up 을 섞어 방향을 만든다.
  //          1.7 은 forward 쪽 비중 → 클수록 시야각이 좁아진다.
  vec3 cameraRay(vec2 pixel,vec3 eye){
    vec2 uv=(2.0*pixel-uRes)/uRes.y;               // 세로 -1~1, 가로는 화면 비율만큼
    vec3 target=vec3(0.0,0.0,-1.8);
    vec3 forward=normalize(target-eye);
    vec3 right=normalize(cross(forward,vec3(0.0,1.0,0.0)));
    vec3 up=cross(right,forward);
    return normalize(1.7*forward+uv.x*right+uv.y*up);
  }

  // TODO 2 — |ro + t·rd - center|² = r² 를 t 에 대한 2차식으로 풀어 가장 가까운 양수 근을 고른다.
  //          (b = 2·halfB 로 쓰면 근의 공식이 간단해진다.) 0.002 는 자기 표면을 다시 맞는 것을 막는 여유.
  float hitSphere(vec3 ro,vec3 rd,vec3 center,float radius){
    vec3 oc=ro-center;
    float a=dot(rd,rd);
    float halfB=dot(oc,rd);
    float c=dot(oc,oc)-radius*radius;
    float disc=halfB*halfB-a*c;
    if(disc<0.0)return -1.0;                       // 판별식 < 0 → 구를 비껴감
    float root=sqrt(disc);
    float t=(-halfB-root)/a;                       // 가까운 근 (구 바깥에서 들어갈 때)
    if(t>0.002)return t;
    t=(-halfB+root)/a;                             // 먼 근 (구 안에서 시작한 광선)
    return t>0.002?t:-1.0;
  }

  float traceScene(vec3 ro,vec3 rd,out int hitId){
    float nearest=1e20;
    hitId=-1;
    for(int i=0;i<3;i++){
      float t=hitSphere(ro,rd,uBodies[i].xyz,uBodies[i].w);
      if(t>0.0&&t<nearest){nearest=t;hitId=i;}
    }
    // 넓은 관측실: 바닥(3)과 뒷벽(4)도 광선으로 직접 교차한다.
    if(abs(rd.y)>0.0001){
      float t=(-1.12-ro.y)/rd.y;
      vec3 p=ro+t*rd;
      if(t>0.002&&t<nearest&&abs(p.x)<3.0&&p.z> -4.5&&p.z<0.8){nearest=t;hitId=3;}
    }
    if(abs(rd.z)>0.0001){
      float t=(-4.5-ro.z)/rd.z;
      vec3 p=ro+t*rd;
      if(t>0.002&&t<nearest&&abs(p.x)<3.0&&p.y> -1.12&&p.y<1.85){nearest=t;hitId=4;}
    }
    return nearest;
  }

  vec3 surfaceColor(int id,vec3 p){
    if(id==1){
      float bands=0.76+0.24*sin(18.0*p.y+2.0*sin(4.0*p.x));
      return uColors[1]*bands;
    }
    if(id==3){
      float tile=mod(floor(p.x*3.0)+floor(p.z*3.0),2.0);
      return mix(vec3(0.13,0.18,0.24),vec3(0.56,0.63,0.69),tile);
    }
    if(id==4)return vec3(0.33,0.39,0.48);
    return uColors[id];
  }

  // TODO 3 — 교차점에서 별 쪽으로 그림자 광선을 한 번 더 쏜다.
  //          별보다 가까운 곳에서 다른 물체(위성·행성)를 만나면 직접광이 가려진 것 → 식.
  vec3 shade(vec3 ro,vec3 rd,float t,int id){
    if(id==0)return uColors[0];                                   // 별은 자체발광
    vec3 p=ro+t*rd;
    vec3 N=id==3?vec3(0.0,1.0,0.0):id==4?vec3(0.0,0.0,1.0):normalize(p-uBodies[id].xyz);
    vec3 toStar=uBodies[0].xyz-p;
    float lightDistance=length(toStar);
    vec3 L=toStar/lightDistance;
    float visible=1.0;
    if(uShadow==1){
      int blockerId;
      float blockerT=traceScene(p+N*0.004,L,blockerId);           // 표면에서 살짝 띄워 출발 (shadow acne 방지)
      if(blockerId>0&&blockerT<lightDistance-0.004)visible=0.0;    // 별(0)이 아닌 물체가 별보다 앞에 있으면 그림자
    }
    float diffuse=max(dot(N,L),0.0);
    float power=4.0/(1.0+0.18*lightDistance*lightDistance);       // 거리 감쇠
    float ambient=id==2?0.13:0.045;                               // 위성은 월식 때도 윤곽이 보이도록 조금 밝게
    return surfaceColor(id,p)*(ambient+visible*diffuse*power);
  }

  vec3 displayColor(vec3 c){return pow(c/(1.0+c),vec3(1.0/2.2));}
  void main(){
    vec3 ro=uEye;
    vec3 rd=cameraRay(gl_FragCoord.xy,ro);
    int id;
    float t=traceScene(ro,rd,id);
    if(id<0){
      float sky=0.5+0.5*rd.y;
      outColor=vec4(vec3(0.015,0.025,0.05)+sky*vec3(0.035,0.055,0.09),1.0);
      return;
    }
    outColor=vec4(displayColor(shade(ro,rd,t,id)),1.0);
  }`;
  const rayProg=D.program(gl,RAY_VS,RAY_FS);
  const RU=D.uniforms(gl,rayProg,['uRes','uEye','uShadow','uBodies','uColors']);
  const quad=gl.createVertexArray();gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);

  /* ---------- ① 래스터화: 같은 장면을 삼각형으로 ---------- */
  const RAS_VS=`#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNrm;
  uniform mat4 uP,uV,uM;
  out vec3 vWorld,vN;
  void main(){
    vec4 w=uM*vec4(aPos,1.0);
    vWorld=w.xyz;
    vN=mat3(uM)*aNrm;               // 균등 스케일·이동뿐이라 모델 행렬 3×3로 충분(정규화는 FS에서)
    gl_Position=uP*uV*w;            // 오른쪽부터: 모델 → 뷰 → 투영
  }`;
  const RAS_FS=`#version 300 es
  precision highp float;
  in vec3 vWorld,vN;
  uniform int uId;
  uniform vec3 uStar;
  uniform vec3 uColors[3];
  out vec4 outColor;
  vec3 surfaceColor(int id,vec3 p){
    if(id==1){float bands=0.76+0.24*sin(18.0*p.y+2.0*sin(4.0*p.x));return uColors[1]*bands;}
    if(id==3){float tile=mod(floor(p.x*3.0)+floor(p.z*3.0),2.0);return mix(vec3(0.13,0.18,0.24),vec3(0.56,0.63,0.69),tile);}
    if(id==4)return vec3(0.33,0.39,0.48);
    return uColors[id];
  }
  vec3 displayColor(vec3 c){return pow(c/(1.0+c),vec3(1.0/2.2));}
  void main(){
    if(uId==0){outColor=vec4(displayColor(uColors[0]),1.0);return;}   // 별: 자체발광
    vec3 N=normalize(vN);                                              // 보간된 법선은 다시 정규화
    vec3 toStar=uStar-vWorld;float d=length(toStar);vec3 L=toStar/d;
    float diffuse=max(dot(N,L),0.0);
    float power=4.0/(1.0+0.18*d*d);
    float ambient=uId==2?0.13:0.045;
    // 그림자 광선이 없다: 이 픽셀은 "별과 나 사이에 무엇이 있는지" 모른다 → 식이 생기지 않는다
    outColor=vec4(displayColor(surfaceColor(uId,vWorld)*(ambient+diffuse*power)),1.0);
  }`;
  const rasProg=D.program(gl,RAS_VS,RAS_FS);
  const AU=D.uniforms(gl,rasProg,['uP','uV','uM','uId','uStar','uColors']);
  const sphere=D.upload(gl,D.revolution(D.profiles.sphere(1,48),64));
  function quadMesh(p,n){                                   // 사각형 하나(정점 4개, 삼각형 2개)
    const pos=new Float32Array(p.flat()),nrm=new Float32Array([0,1,2,3].flatMap(()=>n));
    return D.upload(gl,{pos,nrm,idx:new Uint16Array([0,1,2,0,2,3])});
  }
  const floor=quadMesh([[-3,-1.12,0.8],[3,-1.12,0.8],[3,-1.12,-4.5],[-3,-1.12,-4.5]],[0,1,0]);
  const wall =quadMesh([[-3,-1.12,-4.5],[3,-1.12,-4.5],[3,1.85,-4.5],[-3,1.85,-4.5]],[0,0,1]);

  /* ---------- 장면: 7주차와 같은 배치 ---------- */
  const bodies=new Float32Array([-2.10,1.00,0.70,0.42, 0.45,-0.12,-2.00,0.78, 0,0,0,0.29]);
  const colors=new Float32Array([4.0,2.7,0.8, 0.50,0.71,0.95, 0.82,0.85,0.88]);
  const delta=[bodies[0]-bodies[4],bodies[1]-bodies[5],bodies[2]-bodies[6]];
  const dl=Math.hypot(...delta),starward=delta.map(v=>v/dl);
  const sl=Math.hypot(starward[0],starward[2]),sideways=[starward[2]/sl,0,-starward[0]/sl];
  function updateMoon(deg){                                  // 0°: 별 쪽(일식), 180°: 반대쪽(월식)
    const a=deg*Math.PI/180;
    for(let i=0;i<3;i++)bodies[8+i]=bodies[4+i]+1.50*(Math.cos(a)*starward[i]+Math.sin(a)*sideways[i]);
  }

  const S=D.UI('#ui',[
    {id:'mode',type:'select',label:'그리는 방식',value:'1',options:[
      {value:'0',label:'① 래스터화 (삼각형 → 픽셀)'},
      {value:'1',label:'② Ray tracing (픽셀 → 광선)'}]},
    {id:'shadow',type:'check',label:'그림자 광선 (ray tracing)',value:true},
    {id:'orbit',label:'위성 공전 위치',min:0,max:360,step:1,value:0,fmt:v=>`${Math.round(v)}°`},
    {id:'split',type:'check',label:'화면 반씩 나눠 비교',value:false}
  ]);
  const cam=D.orbit(cv,{dist:5.8,yaw:-0.20,pitch:0.20,min:3.8,max:9});
  const TARGET=[0,0,-1.8];
  const FOVY=2*Math.atan(1/1.7);                             // ray 셰이더의 1.7과 같은 세로 시야각(약 61°)

  const orbitInput=document.querySelector('.ctl[data-id="orbit"] input');
  const orbitVal=document.querySelector('.ctl[data-id="orbit"] .val');
  const playBtn=document.querySelector('#play');let playing=false;
  function setOrbit(d){S.orbit=(d+360)%360;orbitInput.value=Math.round(S.orbit);orbitVal.textContent=`${Math.round(S.orbit)}°`;}
  orbitInput.addEventListener('input',()=>{playing=false;playBtn.textContent='공전 재생';});
  document.querySelector('#solar').onclick=()=>{playing=false;playBtn.textContent='공전 재생';setOrbit(0);cam.yaw=-0.20;cam.pitch=0.20;cam.dist=5.8;};
  document.querySelector('#lunar').onclick=()=>{playing=false;playBtn.textContent='공전 재생';setOrbit(180);cam.yaw=1.22;cam.pitch=0.28;cam.dist=5.8;};
  playBtn.onclick=()=>{playing=!playing;playBtn.textContent=playing?'공전 일시정지':'공전 재생';};

  const P=M4.create(),V=M4.create(),M=M4.create();
  function drawRaster(eye){
    M4.perspective(P,FOVY,cv.width/cv.height,0.1,50);
    M4.lookAt(V,eye,TARGET,[0,1,0]);
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0.032,0.052,0.095,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(rasProg);
    gl.uniformMatrix4fv(AU.uP,false,P);gl.uniformMatrix4fv(AU.uV,false,V);
    gl.uniform3f(AU.uStar,bodies[0],bodies[1],bodies[2]);gl.uniform3fv(AU.uColors,colors);
    for(let i=0;i<3;i++){                                    // 구 3개: T(중심) · S(반지름)
      M4.identity(M);M4.translate(M,M,[bodies[i*4],bodies[i*4+1],bodies[i*4+2]]);
      const r=bodies[i*4+3];M4.scale(M,M,[r,r,r]);
      gl.uniformMatrix4fv(AU.uM,false,M);gl.uniform1i(AU.uId,i);
      gl.bindVertexArray(sphere.vao);gl.drawElements(gl.TRIANGLES,sphere.count,gl.UNSIGNED_SHORT,0);
    }
    M4.identity(M);gl.uniformMatrix4fv(AU.uM,false,M);
    gl.uniform1i(AU.uId,3);gl.bindVertexArray(floor.vao);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);
    gl.uniform1i(AU.uId,4);gl.bindVertexArray(wall.vao);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  }
  function drawRay(eye){
    gl.useProgram(rayProg);
    gl.uniform2f(RU.uRes,cv.width,cv.height);gl.uniform3fv(RU.uEye,eye);
    gl.uniform1i(RU.uShadow,S.shadow?1:0);gl.uniform4fv(RU.uBodies,bodies);gl.uniform3fv(RU.uColors,colors);
    gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,6);gl.bindVertexArray(null);
  }
  function drawFrame(mode){
    const eye=cam.eye([0,0,-2]);
    gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.SCISSOR_TEST);
    if(!S.split){mode===0?drawRaster(eye):drawRay(eye);return;}
    const half=Math.floor(cv.width/2);                       // 왼쪽 절반 래스터화, 오른쪽 절반 ray tracing
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0,0,half,cv.height);drawRaster(eye);
    gl.scissor(half,0,cv.width-half,cv.height);drawRay(eye);
    gl.disable(gl.SCISSOR_TEST);
  }

  /* ---------- 두 방식 시간 비교 (동기화 포함, 20회 중앙값) ---------- */
  const px=new Uint8Array(4);
  function timeMode(mode){
    const saved=S.split;S.split=false;const t=[];
    drawFrame(mode);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);   // 준비 1회
    for(let i=0;i<20;i++){const a=performance.now();drawFrame(mode);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a);}
    S.split=saved;t.sort((x,y)=>x-y);return t[10];
  }
  document.querySelector('#measure').onclick=()=>{
    const r=timeMode(0),y=timeMode(1);lastKey='';
    document.querySelector('#result').textContent=`${cv.width}×${cv.height} · 래스터화 ${r.toFixed(2)} ms · ray tracing ${y.toFixed(2)} ms (그리기+동기화 20회 중앙값)`;
  };

  let lastKey='',visible=true;
  new IntersectionObserver(e=>{visible=e[0].isIntersecting;}).observe(cv);
  D.loop((now,dt)=>{
    if(!visible||document.hidden)return;
    if(playing)setOrbit(S.orbit+30*Math.min(dt,0.05));
    updateMoon(S.orbit);D.fit(cv,1);
    const key=[cv.width,cv.height,S.mode,S.shadow,S.split,S.orbit,cam.yaw,cam.pitch,cam.dist].join('|');
    if(key===lastKey)return;lastKey=key;
    drawFrame(Number(S.mode));
    const a=S.orbit,ev=a<18||a>342?'일식 위치':a>162&&a<198?'월식 위치':'식이 아닌 위치';
    const how=S.split?'왼쪽: 래스터화 · 오른쪽: ray tracing':S.mode==='0'?'래스터화 — 그림자 광선이 없어 식이 보이지 않습니다':(S.shadow?'ray tracing — 그림자 광선으로 가림을 확인합니다':'ray tracing — 그림자 광선을 끈 상태');
    document.querySelector('#status').textContent=`${ev} (${Math.round(a)}°) · ${how}`;
  });
})();
