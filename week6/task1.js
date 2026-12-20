/* 6주차 실습 1 — TODO 1~5 를 채운 완성본.
 * 시작 코드(회색 큐브 + Phong)에서 출발해 강의 9-1절의 단계대로 고쳤다.
 *   TODO 1  색 맵(sRGB) → 선형 base color
 *   TODO 2  Phong → D·F·G 직접광 PBR
 *   TODO 3  ARM 맵 → AO · roughness · metallic (위치별 재질)
 *   TODO 4  normal map + TBN → 조명에 쓰는 법선
 *   TODO 5  반사 방향으로 환경 파노라마 조회
 */
(() => {
'use strict';
const cv=document.querySelector('#cv'), gl=D.context(cv); if(!gl)return;
const VS=`#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
out vec3 vP,vN; out vec2 vUV;
void main(){vP=aPos;vN=aNormal;vUV=aUV;gl_Position=uVP*vec4(aPos,1.);}`;
const FS=`#version 300 es
precision highp float;
const float PI=3.14159265;
in vec3 vP,vN; in vec2 vUV; out vec4 outColor;
uniform sampler2D uColor,uNormal,uARM,uEnv;
uniform vec3 uEye,uLight,uTint;
uniform float uRough,uMetal,uNormalStrength,uPower,uAmbient,uEnvPower;

vec3 srgbToLinear(vec3 c){
 return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
}
vec3 linearToSrgb(vec3 c){
 return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
}

// TODO 2 — Cook-Torrance 직접광: (확산 + D·G·F / (4·nl·nv)) · nl · 빛 세기
vec3 directPBR(vec3 N,vec3 V,vec3 L,vec3 base,float rough,float metal){
 vec3 H = normalize(V + L);                         // 반사가 눈으로 오려면 미세면 법선이 H 여야 한다
 float nl = max(dot(N,L),0.0), nv = max(dot(N,V),0.0);
 float nh = max(dot(N,H),0.0), vh = max(dot(V,H),0.0);
 float a = rough*rough, a2 = a*a;                   // 화면에서 보이는 거칠기 변화가 고르도록 rough² 를 쓴다
 // D (GGX): 미세면 중 H 방향을 향한 비율 → 하이라이트의 "퍼짐"
 float den = nh*nh*(a2-1.0)+1.0;
 float D = a2 / max(PI*den*den, 1e-6);
 // G (Smith-Schlick): 미세면끼리 빛·시선을 가리는 정도 → 비스듬할수록 어두워짐
 float k = (rough+1.0)*(rough+1.0)/8.0;
 float G = (nl/(nl*(1.0-k)+k)) * (nv/(nv*(1.0-k)+k));
 // F (Schlick): 반사 비율. 유전체 정면 반사율 0.04, 금속은 자기 색으로 반사
 vec3 F0 = mix(vec3(0.04), base, metal);
 vec3 F = F0 + (1.0-F0)*pow(1.0-vh,5.0);
 // 반사되지 않은 빛만 확산되고, 금속은 확산이 없다
 vec3 kd = (1.0-F)*(1.0-metal);
 return (kd*base/PI + D*G*F/max(4.0*nl*nv,1e-4))*nl*uPower;
}

void main(){
 vec3 N=normalize(vN),V=normalize(uEye-vP),L=normalize(uLight);
 vec3 base=uTint;
 // TODO 1 — 색 맵은 sRGB 로 저장된 "색"이므로 조명 계산 전에 선형으로 바꾼다
 base = srgbToLinear(texture(uColor, vUV).rgb) * uTint;

 float rough=uRough,metal=uMetal,ao=1.0;
 // TODO 3 — ARM 은 숫자 데이터(R=AO, G=roughness, B=metallic). sRGB 변환을 하지 않는다
 vec3 arm = texture(uARM, vUV).rgb;
 ao = arm.r;
 rough = max(arm.g*uRough, 0.045);                  // 0 이면 D 가 발산하므로 하한
 metal = arm.b*uMetal;

 // TODO 4 — 접선 공간 법선(파란 맵)을 TBN 으로 월드 공간에 옮긴다.
 //          TBN 은 위치 vP 와 UV 의 화면 미분으로 만든다 (메시에 접선 데이터가 없어도 된다)
 if (uNormalStrength > 0.0) {
  vec3 dp1=dFdx(vP), dp2=dFdy(vP);
  vec2 du1=dFdx(vUV), du2=dFdy(vUV);
  vec3 T=cross(dp2,N)*du1.x+cross(N,dp1)*du2.x;
  vec3 B=cross(dp2,N)*du1.y+cross(N,dp1)*du2.y;
  float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-8));
  vec3 mapN=texture(uNormal,vUV).xyz*2.0-1.0;       // 0~1 → -1~1
  mapN.xy *= uNormalStrength;                        // 기울기만 키운다
  N=normalize(mat3(T*inv,B*inv,N)*normalize(mapN));
 }

 // TODO 2 — Phong 대신 PBR 직접광 + 상수 ambient (AO 는 간접광에만)
 vec3 color = directPBR(N,V,L,base,rough,metal);
 vec3 F0 = mix(vec3(0.04),base,metal);
 color += uAmbient * ao * (base*(1.0-metal)*(1.0-F0)+F0);

 // TODO 5 — 반사 방향 R 을 위도·경도로 바꿔 파노라마를 읽는다. 거칠수록 흐린 밉맵 단계
 vec3 reflected = reflect(-V,N);
 vec2 envUV = vec2(atan(reflected.z,reflected.x)/(2.0*PI)+0.5,
                   asin(clamp(reflected.y,-1.0,1.0))/PI+0.5);
 vec3 envColor = srgbToLinear(textureLod(uEnv,envUV,rough*7.0).rgb);
 vec3 envF0 = mix(vec3(0.04),base,metal);
 color += uEnvPower * ao * envColor * envF0;

 color=max(color,vec3(0.0));
 color=color/(1.0+color); // HDR → 표시 범위
 outColor=vec4(linearToSrgb(color),1.0);
}`;
const prog=D.program(gl,VS,FS),U=D.uniforms(gl,prog,[
 'uVP','uEye','uLight','uTint','uRough','uMetal','uNormalStrength','uPower','uAmbient','uEnvPower',
 'uColor','uNormal','uARM','uEnv'
]);
const mesh=D.upload(gl,D.cube(1.9));
const assets={wood_planks:['Diffuse','nor_gl','arm'],rusty_metal_04:['Diffuse','nor_gl','arm'],rock_boulder_dry:['Diffuse','nor_gl','arm']};
const textures={},jobs=[];let failed=false;
function load(name){
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 jobs.push(new Promise(resolve=>{const img=new Image();img.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  resolve();
 };img.onerror=()=>{failed=true;resolve();};
 img.src='assets/week06/'+name+(name.endsWith('_arm')?'.png':'.jpg');}));
 return tex;
}
for(const [asset,kinds] of Object.entries(assets))textures[asset]=kinds.map(kind=>load(asset+'_'+kind));
const envTex=load('studio_small_09_tonemapped');
Promise.all(jobs).then(()=>{document.querySelector('#status').textContent=failed?'텍스처 로딩 실패: HTTP 서버와 파일 경로 확인':'텍스처 로딩 완료 · TODO 1~5 구현 완료';});
document.querySelector('#ui').innerHTML='';
const S=D.UI('#ui',[
 {id:'material',type:'select',label:'재질 선택',value:'rusty_metal_04',options:[
  {value:'rusty_metal_04',label:'녹슨 금속'},{value:'wood_planks',label:'나무'},{value:'rock_boulder_dry',label:'돌'}]},
 {id:'rough',label:'roughness 배율',min:.05,max:1,step:.01,value:1},
 {id:'metal',label:'metallic 배율',min:0,max:1,step:.01,value:1},
 {id:'normal',label:'normal 강도',min:0,max:10,step:.1,value:5},
 {id:'power',label:'직접광 세기',min:0,max:8,step:.1,value:4},
 {id:'ambient',label:'상수 ambient',min:0,max:1,step:.01,value:.15},
 {id:'env',label:'환경맵 반사 세기',min:0,max:3,step:.1,value:1.5},
]);

const cam=D.orbit(cv,{dist:3.7,pitch:.15});document.querySelector('#reset').onclick=()=>{cam.dist=3.7;cam.yaw=0;cam.pitch=.15;};
const view=D.M4.create(),proj=D.M4.create(),vp=D.M4.create();
document.querySelector('#note').textContent='완성본: 색 맵 · PBR 직접광 · ARM · normal map · 환경 반사가 모두 들어 있습니다. 슬라이더로 각 단계를 끄고 켜 비교하세요.';
let visible=true;new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(cv);
D.loop(()=>{
 if(!visible||document.hidden)return;
 D.fit(cv);gl.viewport(0,0,cv.width,cv.height);D.clearColor(gl);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const eye=cam.eye([0,0,0]);D.M4.lookAt(view,eye,[0,0,0],[0,1,0]);D.M4.perspective(proj,Math.PI/4,cv.width/cv.height,.1,100);D.M4.multiply(vp,proj,view);
 gl.useProgram(prog);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);
 gl.uniform3fv(U.uLight,[.6,.7,1.]);gl.uniform3fv(U.uTint,[.6,.6,.6]);
 for(const [key,value] of Object.entries({uRough:S.rough,uMetal:S.metal,uNormalStrength:S.normal,uPower:S.power,uAmbient:S.ambient,uEnvPower:S.env}))gl.uniform1f(U[key],value);
 [...textures[S.material],envTex].forEach((tex,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(U[['uColor','uNormal','uARM','uEnv'][i]],i);
 });
 gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null);
});
})();
