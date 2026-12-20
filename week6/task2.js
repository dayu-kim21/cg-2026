/* 6주차 실습 2 — 조석 고정 행성 「케라트-7b」
 *
 * 설정: 항성 쪽으로 늘 같은 면을 향한 채 공전하는 암석 행성(조석 고정).
 *   원인 1 (태양계 장면과 연결) — 항성 광도
 *       광도를 올리면 항성이 커지고 밝아지며, 행성의 "항성을 바라보는 면"이 녹아
 *       매끈한 흑요석 유리 평원이 항성 직하점에서부터 넓어진다.            → 마스크 1
 *   원인 2 (독립) — 모래 폭풍 누적
 *       폭풍이 쌓일수록 적도 띠에서부터 고운 먼지가 덮여 거칠고 밋밋해진다.  → 마스크 2
 *   우선순위: 먼지를 먼저 덮고, 그 위를 유리화가 덮는다 (녹은 곳에는 먼지가 남지 않는다).
 *
 * 실습 1(task1.js)의 PBR 직접광·ARM·normal map·환경 반사 계산을 그대로 옮기고,
 * 큐브 대신 UV 구 + 모델 행렬, 그리고 스스로 빛나는 항성을 더했다.
 */
(() => {
'use strict';
const cv=document.querySelector('#cv'), gl=D.context(cv); if(!gl)return;
const M4=D.M4;

const VS=`#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
uniform mat4 uVP, uModel;
out vec3 vP, vN, vLocal; out vec2 vUV;
void main(){
  vec4 world = uModel * vec4(aPos, 1.0);
  vP = world.xyz;                                   // 조명은 월드 좌표에서
  vN = mat3(transpose(inverse(uModel))) * aNormal;  // 법선 행렬 (5주차)
  vLocal = aPos;                                    // 마스크는 로컬 좌표에서 → 공전·자전해도 무늬가 표면에 붙는다
  vUV = aUV;
  gl_Position = uVP * world;
}`;

const FS=`#version 300 es
precision highp float;
const float PI=3.14159265;
in vec3 vP, vN, vLocal; in vec2 vUV; out vec4 outColor;
uniform sampler2D uColor, uNormal, uARM, uEnv;
uniform vec3  uEye, uStarPos, uStarColor, uSunLocal;   // uSunLocal: 행성 로컬 좌표에서 본 항성 방향
uniform float uPower, uAmbient, uEnvPower, uNormalStrength;
uniform float uLum, uDust;                             // 두 원인 (0~1)
uniform int   uView;                                   // 0 최종 · 1 기본 표면 · 2 마스크1 · 3 마스크2
uniform bool  uEmissive;
uniform vec2  uTile;

vec3 srgbToLinear(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c)); }
vec3 linearToSrgb(vec3 c){ return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c)); }

// ── 실습 1 의 직접광 PBR 그대로 ──
vec3 directPBR(vec3 N,vec3 V,vec3 L,vec3 base,float rough,float metal,vec3 light){
  vec3 H=normalize(V+L);
  float nl=max(dot(N,L),0.0), nv=max(dot(N,V),0.0), nh=max(dot(N,H),0.0), vh=max(dot(V,H),0.0);
  float a=rough*rough, a2=a*a, den=nh*nh*(a2-1.0)+1.0;
  float D=a2/max(PI*den*den,1e-6);
  float k=(rough+1.0)*(rough+1.0)/8.0;
  float G=(nl/(nl*(1.0-k)+k))*(nv/(nv*(1.0-k)+k));
  vec3 F0=mix(vec3(0.04),base,metal), F=F0+(1.0-F0)*pow(1.0-vh,5.0);
  vec3 kd=(1.0-F)*(1.0-metal);
  return (kd*base/PI + D*G*F/max(4.0*nl*nv,1e-4))*nl*light;
}

// ── 마스크 경계를 자연스럽게 흔들 값 잡음 (3주차에서 쓴 방식) ──
float h3(vec3 p){ p=fract(p*vec3(.1031,.1137,.1279)); p+=dot(p,p.zyx+31.17); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float s=0.0,a=0.5; for(int k=0;k<4;k++){ s+=a*vnoise(p); p=p*2.03+1.7; a*=0.5; } return s; }

// ── 마스크 1: 항성 광도 → 항성을 바라보는 면이 녹아 유리화 ──
//   s = 이 지점이 항성 직하점에 얼마나 가까운가 (1 = 직하점, 0 = 명암 경계, -1 = 반대편)
//   광도가 클수록 경계 b 가 1 → 0.15 로 내려와 녹는 원이 넓어진다
float glassMask(vec3 P, float lum){
  float s = dot(normalize(P), uSunLocal) + 0.10*(fbm(P*3.0)-0.5);   // 경계를 들쭉날쭉하게
  float b = mix(1.05, 0.15, lum);
  return smoothstep(b-0.05, b+0.05, s);
}
// ── 마스크 2: 모래 폭풍 누적 → 적도 띠에서부터 먼지가 덮임 ──
//   바람에 늘어진 무늬(경도 방향으로 길게) + 적도일수록 잘 쌓임. 누적이 클수록 문턱 t 가 낮아진다
float dustMask(vec3 P, float dust){
  vec3 n = normalize(P);
  float streak = fbm(vec3(n.x*1.6, n.y*7.0, n.z*1.6) + 4.0);         // y 를 촘촘히 → 가로로 긴 줄무늬
  float v = 0.55*streak + 0.45*(1.0-abs(n.y));                      // 적도 쪽에 유리하게
  float t = mix(1.02, 0.18, dust);
  return smoothstep(t-0.04, t+0.04, v);
}

void main(){
  if (uEmissive) { outColor = vec4(linearToSrgb(vec3(1.0)-exp(-uStarColor)), 1.0); return; }   // 광도가 낮으면 주황, 높으면 흰빛

  vec2 uv = vUV*uTile;
  vec3 N = normalize(vN), V = normalize(uEye-vP), L = normalize(uStarPos-vP);

  // 바탕 지형: 실습 1 의 돌 PBR 맵
  vec3  base  = srgbToLinear(texture(uColor,uv).rgb);
  vec3  arm   = texture(uARM,uv).rgb;
  float ao = arm.r, rough = max(arm.g,0.045), metal = arm.b;

  float m1 = glassMask(vLocal, uLum);
  float m2 = dustMask(vLocal, uDust);
  if (uView == 1) { m1 = 0.0; m2 = 0.0; }                          // 기본 표면 비교용
  if (uView == 2) { outColor = vec4(vec3(m1),1.0); return; }        // 진단: 마스크 1 흑백
  if (uView == 3) { outColor = vec4(vec3(m2),1.0); return; }        // 진단: 마스크 2 흑백

  // 마스크 → 재질 (먼지 먼저, 유리가 덮어씀)
  base  = mix(base,  vec3(0.62,0.48,0.32), m2);   // 고운 황토색 먼지
  rough = mix(rough, 0.95,                 m2);   // 먼지는 아주 거칠다 → 하이라이트가 퍼져 사라짐
  base  = mix(base,  vec3(0.035,0.03,0.04), m1);  // 흑요석 유리: 거의 검정
  rough = mix(rough, 0.12,                 m1);   // 매끈 → 작고 날카로운 하이라이트, 환경이 비친다
  ao    = mix(ao, 1.0, max(m1,m2));               // 덮인 곳은 틈새 그늘이 사라진다

  // normal map: 먼지는 요철을 묻고, 녹은 유리는 평평하다
  float ns = uNormalStrength * (1.0-0.85*m2) * (1.0-m1);
  if (ns > 0.0) {
    vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 du1=dFdx(uv), du2=dFdy(uv);
    vec3 T=cross(dp2,N)*du1.x+cross(N,dp1)*du2.x, B=cross(dp2,N)*du1.y+cross(N,dp1)*du2.y;
    float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-8));
    vec3 mapN=texture(uNormal,uv).xyz*2.0-1.0; mapN.xy*=ns;
    N=normalize(mat3(T*inv,B*inv,N)*normalize(mapN));
  }

  vec3 color = directPBR(N,V,L,base,rough,metal,uStarColor*uPower);
  vec3 F0 = mix(vec3(0.04),base,metal);
  color += uAmbient*ao*(base*(1.0-metal)*(1.0-F0)+F0);
  vec3 R = reflect(-V,N);
  vec2 envUV = vec2(atan(R.z,R.x)/(2.0*PI)+0.5, asin(clamp(R.y,-1.0,1.0))/PI+0.5);
  color += uEnvPower*ao*srgbToLinear(textureLod(uEnv,envUV,rough*7.0).rgb)*F0;

  // 항성 직하점 근처의 유리는 아직 식지 않아 붉게 빛난다 (emission — 주변을 비추지는 않는다)
  float s = dot(normalize(vLocal), uSunLocal);
  color += m1 * smoothstep(0.93, 1.0, s) * vec3(1.6,0.35,0.06) * uLum * 0.9;   // 직하점 바로 근처만

  color = max(color,vec3(0.0)); color = color/(1.0+color);
  outColor = vec4(linearToSrgb(color),1.0);
}`;

const prog=D.program(gl,VS,FS),U=D.uniforms(gl,prog,[
 'uVP','uModel','uEye','uStarPos','uStarColor','uSunLocal','uPower','uAmbient','uEnvPower','uNormalStrength',
 'uLum','uDust','uView','uEmissive','uTile','uColor','uNormal','uARM','uEnv']);
const sphere=D.upload(gl,D.revolution(D.profiles.sphere(1,64),128));   // UV 가 있는 구

// 텍스처 (실습 1 과 같은 로더) — 바탕은 돌 맵
const jobs=[];let failed=false;
function load(name){
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 jobs.push(new Promise(resolve=>{const img=new Image();img.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  resolve();
 };img.onerror=()=>{failed=true;resolve();};
 img.src='assets/week06/'+name+(name.endsWith('_arm')?'.png':'.jpg');}));
 return tex;
}
const rock=['rock_boulder_dry_Diffuse','rock_boulder_dry_nor_gl','rock_boulder_dry_arm'].map(load);
const envTex=load('studio_small_09_tonemapped');
Promise.all(jobs).then(()=>{document.querySelector('#status').textContent=failed?'텍스처 로딩 실패: HTTP 서버와 파일 경로 확인':'텍스처 로딩 완료';});

document.querySelector('#ui').innerHTML='';
const S=D.UI('#ui',[
 {id:'lum',label:'원인 1 · 항성 광도 (%)',min:0,max:100,step:1,value:50},
 {id:'dust',label:'원인 2 · 모래 폭풍 누적 (%)',min:0,max:100,step:1,value:50},
 {id:'view',type:'select',label:'보기',value:'0',options:[
   {value:'0',label:'최종 (두 원인 적용)'},{value:'1',label:'기본 표면 (마스크 끔)'},
   {value:'2',label:'마스크 1 — 유리화 (흑백)'},{value:'3',label:'마스크 2 — 먼지 (흑백)'}]},
 {id:'orbit',type:'check',label:'공전 (조석 고정이라 같은 면이 항성을 향함)',value:true},
 {id:'focus',type:'check',label:'행성 가까이 보기 (표면 비교용)',value:false},
 {id:'normal',label:'normal 강도',min:0,max:8,step:.1,value:3},
 {id:'env',label:'환경맵 반사 세기',min:0,max:3,step:.1,value:0.8},
]);

const cam=D.orbit(cv,{dist:8.5,pitch:.42,yaw:1.62,min:2,max:20});
document.querySelector('#reset').onclick=()=>{cam.dist=8.5;cam.yaw=1.62;cam.pitch=.42;};
const view=M4.create(),proj=M4.create(),vp=M4.create();
let angle=0.9,last=performance.now();
window.__task2={S,cam,setAngle:a=>{angle=a;}};       // 캡처·시험용

function rotY(a,v){const c=Math.cos(a),s=Math.sin(a);return [c*v[0]+s*v[2],v[1],-s*v[0]+c*v[2]];}

D.loop(()=>{
 const now=performance.now(), dt=Math.min(0.05,(now-last)/1000); last=now;
 if(S.orbit) angle += dt*0.15;
 D.fit(cv);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0.01,0.012,0.025,1);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

 const lum=S.lum/100, dust=S.dust/100;
 // 태양계 장면: 항성은 원점, 행성은 반지름 4.5 궤도
 const R=4.5, planetPos=[R*Math.cos(angle),0,-R*Math.sin(angle)];
 // 조석 고정: 자전각 = 공전각 → 로컬 +x 가 늘 항성을 향한다
 let model=M4.create(); M4.translate(model,model,planetPos); M4.rotateY(model,model,angle+Math.PI);
 const sunLocal=rotY(-(angle+Math.PI),[-planetPos[0]/R,0,-planetPos[2]/R]);   // 월드 → 로컬 (역회전)
 // 광도 → 항성 크기·색·밝기를 함께 바꾼다 (장면 변수와 마스크 1 이 같은 값을 쓴다)
 const starColor=[1.0+2.2*lum, 0.62+1.1*lum, 0.30+0.55*lum];
 const starR=0.45+0.55*lum;

 // 카메라는 공전을 따라간다: 「항성 쪽 방향」을 기준으로 cam.yaw 만큼 돌아선 자리에서
 // 행성과 항성 사이(행성 쪽 62%)를 바라본다 → 공전 중에도 낮·밤 경계와 항성이 같은 구도로 보인다
 const k=S.focus?1.0:0.62, target=[planetPos[0]*k,0,planetPos[2]*k];   // 가까이 보기: 행성 중심을 바라봄
 const yawSave=cam.yaw; cam.yaw=Math.atan2(-planetPos[0],-planetPos[2])+yawSave;
 const distSave=cam.dist; if(S.focus) cam.dist=Math.min(cam.dist,3.4);
 const eye=cam.eye(target); cam.yaw=yawSave; cam.dist=distSave;
 M4.lookAt(view,eye,target,[0,1,0]);M4.perspective(proj,Math.PI/4,cv.width/cv.height,.05,100);M4.multiply(vp,proj,view);
 gl.useProgram(prog);
 gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);
 gl.uniform3fv(U.uStarPos,[0,0,0]);gl.uniform3fv(U.uStarColor,starColor);gl.uniform3fv(U.uSunLocal,sunLocal);
 gl.uniform1f(U.uPower,2.2);gl.uniform1f(U.uAmbient,0.03);gl.uniform1f(U.uEnvPower,S.env);gl.uniform1f(U.uNormalStrength,S.normal);
 gl.uniform1f(U.uLum,lum);gl.uniform1f(U.uDust,dust);gl.uniform1i(U.uView,+S.view);gl.uniform2fv(U.uTile,[4,2]);
 [...rock,envTex].forEach((tex,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U[['uColor','uNormal','uARM','uEnv'][i]],i);});
 gl.bindVertexArray(sphere.vao);

 // 행성
 gl.uniform1i(U.uEmissive,0);gl.uniformMatrix4fv(U.uModel,false,model);
 gl.drawElements(gl.TRIANGLES,sphere.count,gl.UNSIGNED_SHORT,0);
 // 항성 (자체발광)
 const sm=M4.create();M4.scale(sm,sm,[starR,starR,starR]);
 gl.uniform1i(U.uEmissive,1);gl.uniformMatrix4fv(U.uModel,false,sm);
 gl.drawElements(gl.TRIANGLES,sphere.count,gl.UNSIGNED_SHORT,0);
 gl.bindVertexArray(null);
});
})();
