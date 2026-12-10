/* Original educational geometry. No measured D2 dimensions or assembly tolerances. */
import { mountStraightener } from './straightener.js';
import { mountOperator } from './operator.js';
(() => {
'use strict';
const parts=[
['coil','코일 소재·거치대','긴 선재를 감아 두고 기계에 공급합니다.','감긴 소재와 가공부로 이어지는 선을 찾으세요.','거치대 모양·방향은 일반화했습니다. 실제 공급 동선은 호기별 확인이 필요합니다.','리슨트 PDF 14 · ESCO 브로슈어 PDF 2'],
['straight','교정 장치','코일에서 풀린 소재의 굽음을 바로잡는 기능입니다.','선재가 장치의 중심을 통과합니다.','케이싱·입출구를 구분했습니다. 교정 장치의 내부 배치와 이 호기에 적용되는 부품은 추가 대조가 필요합니다.','ESCO 공식 소개 · 브로슈어 PDF 2'],
['feed','소재 이송','가공 위치로 소재를 보내는 기능입니다.','소재를 사이에 둔 이송 롤러의 관계를 보세요.','롤러 표현은 2020 CNC 브로슈어 기준의 단순화입니다. 구형·개조형의 이송 구동은 확인 필요합니다.','ESCO 브로슈어 PDF 2'],
['guide','가이드 부시','가공부 가까이에서 가는 소재를 안내하고 지지합니다.','공구 바로 앞의 작은 관을 찾으세요.','구멍·틈새·장착 형상은 실제 치수가 아닙니다.','ESCO 브로슈어 PDF 2'],
['head','회전 공구 헤드','소재 둘레를 도는 공구를 지지합니다.','회전 보기에서 헤드와 공구가 함께 도는지 보세요.','베어링·구동부·공구 진입 기구는 생략했습니다.','ESCO 공식 소개 · 리슨트 PDF 14'],
['tools','두 절삭 공구','소재 주위를 돌면서 절삭하는 공구입니다.','서로 마주 보게 배치한 주황색 날을 찾으세요.','두 공구는 2020 D2 CNC 자료 기준입니다. 날 형상·상대 각도·진입량은 개념 표현입니다.','ESCO D2/D5 CNC 2020 PDF 1'],
['counter','카운터 콜릿','절단 시 완성될 쪽의 부품을 잡는 기능입니다.','공구 반대편에서 가공물을 받는 관을 보세요.','벌어진 조각 사이로 핀이 들어가고 조각이 모여 몸통을 잡습니다. 분할 수와 이동량은 학습용입니다.','리슨트 PDF 14 · ESCO 브로슈어 PDF 2'],
['product','가공물·배출 방향','공구와 카운터 콜릿 사이가 가공물 쪽입니다.','소재, 가공 위치, 배출 쪽을 차례대로 짚어보세요.','가상 원통 핀입니다. 회사 제품·도면·공차를 사용하지 않았습니다.','ESCO 브로슈어 PDF 2 · 기능 도식'],
['base','본체·받이','주요 모듈을 지지하는 본체와 가공부 아래 받이를 표시했습니다.','지지 구조와 소재가 지나가는 높이를 구분하세요.','일반 상자 형상입니다. D2 주물 형상·내부 구동·오일 회로·방호 구조는 미확인입니다.','교육용 배치 · 실제 외형 미확인'],
['stock','축 둘레로 돌지 않는 소재','공구 헤드가 소재 둘레를 회전하는 것이 핵심입니다.','금색 선재는 회전 시연에서도 축 둘레로 돌지 않습니다.','축 방향 이송과 파지·절단 관계를 학습용으로 나눠 보여줍니다. 실제 캠 위상은 재현하지 않습니다.','리슨트 PDF 14 · ESCO 공식 브로슈어']
];
const colors={metal:'#a6b9bc',green:'#88bca7',gold:'#d9b56a',tool:'#ed9977',base:'#4b6875',dark:'#29434e'};
const study = globalThis.EscoFrontStudy;
const turning = globalThis.D2TurningStudy;
const practice = turning ?? (study?.practice ? study : null);
const initialView = new URLSearchParams(location.search).get('view');
const fieldInlet = !study && !practice && initialView === 'inlet';
// D2 starts with the photographed inlet. The explorer can exchange its two roller banks for ARD.
const photoInlet = !study;
// Seen from the operator side in the site photos the wire runs right → left; D2 3D views use that mirror image.
const mirror = !study ? -1 : 1;
const demo = !study && !turning;
const bar = globalThis.D2Cycle;
const wireRadius=study?.stockRadii.r0??bar.geo.r0;
const guideBore=photoInlet?bar.geo.guideBore:study?wireRadius+.015:.17;
// Long guide bush (manual-based head): its wall wraps the wire bore and fits inside the hollow head spindle.
const bushOuter=Math.max(.16,guideBore+.03),bushNose=guideBore+.01;
// The D5 automatic demo shares the D2 axial profile (turned zone, neck, cut gap) and adds a blind bore at the front end.
const profileD5 = !!study && !study.practice;
// Parts redrawn from the local ESCO D2 spare part list (PDF page numbers in the part notes). D5 keeps its own model.
const manualHead = true;
// The cam D2 carries its counter collet on an upright plate; the standard CNC example keeps its sliding unit.
const plateCollet = !study && !turning?.cnc;
if (photoInlet) {
  const index = parts.findIndex(([id]) => id === 'straight');
  parts[index] = ['straight',fieldInlet?'사진 속 선재 입구':'선재 입구·교정 롤러','릴에서 온 선재가 패드 홀더를 지나 두 롤러 열 사이로 들어갑니다.',
    '첫째 열은 세운 판에 달려 선재 위아래에, 둘째 열은 눕힌 판에 달려 선재 양옆에 번갈아 놓입니다.',
    '현장 사진에서 보이는 순서·방향·롤러 수(열마다 7개)만 옮겼습니다. 패드의 정확한 용도, 각 롤러의 구동 여부, 조정 방법과 치수는 확인이 필요합니다. 릴에서 풀린 선재는 두 롤러 열과 이송부를 지나는 동안 같은 지름을 유지합니다.',
    '현장 사진(릴·패드 홀더·두 롤러 열) · 외관 대조'];
  parts[index][2]='릴에서 온 선재가 선재 닦개 상자를 지나 두 롤러 열 사이로 들어갑니다.';
  parts[index][3]='닦개 상자의 두 칸(구리 수세미·펠트)과 소재 끝 스위치를 찾으세요. 첫째 열은 세운 판에 달려 선재 위아래에, 둘째 열은 눕힌 판에 달려 선재 양옆에 번갈아 놓입니다.';
  parts[index][4]='닦개 상자의 두 칸, 뒤로 열리는 뚜껑, 손잡이 나사, 소재 끝 스위치(S7)는 부품표 도면 D2-38-Mp 336/1(“Boîte essuie-fil”)과 현장 사진이 서로 맞아 옮겼습니다. 한 칸은 도면에 구리 수세미(Paille de cuivre)로 적혀 있습니다. 패드 규격, 스위치가 움직이는 거리, 롤러 열의 구동 여부·조정 방법·치수는 확인이 필요합니다. 부품표의 표준 교정기 ARD는 모터·벨트로 도는 회전자와 교정 조로 이루어진 형식(2~3쪽 항목)이라, 두 롤러 열은 현장 사진을 따랐습니다. 선재는 릴에서 날까지 같은 지름으로 그렸습니다.';
  parts[index][5]='현장 사진 · 부품표 PDF 51쪽 D2-38-Mp 336/1 · 2~3·16쪽';
}
if (manualHead) {
  const at = id => parts.findIndex(([key]) => key === id);
  if(!study)parts[at('coil')][4]='세운 릴과 거치대는 현장 사진을 따른 일반 형상입니다. 부품표 14쪽의 수평 릴 D2-x-Mp 335는 선택 사양이며 이 모형에 쓰지 않았습니다. 실제 공급 동선은 호기별 확인이 필요합니다.';
  if(!study)parts[at('coil')][5]='현장 사진 · 부품표 PDF 14쪽 · 리슨트 PDF 14';
  parts[at('feed')]=['feed','소재 이송·기어 박스','이송 롤러가 선재를 가공 위치로 보냅니다. 롤러는 뒤쪽 기어 박스에 달려 있습니다.','두 롤러 사이의 선재와, 롤러 뒤 기어 박스 옆면의 둥근 변환 기어 덮개를 보세요.',
    '부품표 16쪽은 그룹 a를 “기어 박스와 소재 이송 장치”로, 7쪽은 V홈 이송 롤러를 예비 부품으로 적습니다. 17~19쪽 기어 박스 도면 D2-a-Mp 173/1에는 상자 아래 V벨트 풀리와 이송축 D2-a-Mp 205(22쪽)가 있습니다. 상자 크기, 롤러 지름, 덮개 위치는 학습용입니다. 개조 호기의 이송 구동은 확인이 필요합니다.',
    '부품표 PDF 7·16·17~19·22쪽 · ESCO 브로슈어 PDF 2'];
  parts[at('guide')]=['guide','가이드 부시','원뿔 끝을 가진 긴 관이 회전 헤드의 속빈 축을 지나 날 바로 앞까지 선재를 받칩니다.','확대 창 단면에서 헤드 속을 지나 날 평면 바로 앞에서 끝나는 관을 찾으세요.',
    '부품표 4쪽 Fig.17~19는 가이드 부시를 원뿔 끝의 긴 관으로, 49쪽 헤드 단면은 가운데가 빈 축으로 그립니다. 두 도면을 맞춰 관이 헤드 축을 지나도록 배치했습니다. 끝 위치와 날까지의 간격, 고정 방식은 확인이 필요합니다. 부시 품번은 선재 지름 범위마다 다릅니다(4쪽).',
    '부품표 PDF 4·49쪽'];
  parts[at('head')]=['head','회전 공구 헤드','벨트로 도는 척(mandrin)이 선재 둘레를 돌며 앞면의 두 공구대를 함께 돌립니다.','헤드 덮개의 원형 창 안에서 척 앞면의 공구대 길과 뒤쪽 V벨트 풀리를 보세요. 덮개 옆 볼 손잡이 레버의 역할은 추정입니다(‘부품의 근거와 표현 범위’ 참고).',
    '척 단면 D2-r-Mp 71/3(“Mandrin normal rap. 1:3”, 49쪽), 헤드 덮개 D2-g-Mp 117/1a(27쪽), 12쪽 설명의 구동 벨트를 근거로 외형을 만들었습니다. ‘헤드 속 레버’ 보기에서는 원뿔 밀대가 롤러(2×D2-r-1876)를 밀어 레버(D2-r-Mp 199/1·2)가 공구대를 움직이는 연결을 단면으로 볼 수 있습니다. 49쪽 A-A에서 레버는 앞면과 나란한 면에서 도는데, 모형은 같은 연결 순서를 공구의 축 방향 단면 안에 펼쳐 그렸습니다. 움직임 비율은 보기 쉽게 정했고 도면 제목의 비율 표기는 해석하지 않았습니다. 밀대를 미는 뒤쪽 추력 링과 복귀 스프링, 벨트 경로는 확인이 필요합니다. 덮개 옆 볼 레버의 역할(추정 — 부품표에는 기능 설명이 없음): 27쪽의 D2-g-Mp 182/1(반대편 183)은 덮개 옆을 가로지르는 둥근 막대를 무는 세로 조임 나사에 붙어 있어, 덮개나 그 막대에 단 부속을 고정하는 조임 레버로 보입니다. 같은 도면의 측면 단면에는 공구 끝을 중심에 맞추는 데 쓰는 것으로 보이는 뾰족한 지침 팔(D2-g-Mp 128·169·170)이 있습니다. 16쪽 그룹 g 이름의 ‘공구 조작 레버’는 캠 움직임을 헤드 안 밀대로 전하는 별도 부품으로 보이며 모형에 그리지 않았습니다. 덮개 옆 레버는 모형에서 움직이지 않습니다. 역할이 분명한 레버는 헤드 안의 파란 레버(D2-r-Mp 199/1·2)뿐이며, 공구대를 중심 쪽으로 밉니다.',
    '부품표 PDF 12·16·27·49쪽 · ESCO 공식 소개'];
  parts[at('base')]=['base','받침대·받이','모터·보조축·벨트가 든 받침대와 가공부 아래 받이입니다.','헤드 풀리에서 받침대 안으로 내려가는 벨트와 앞면 조작반을 찾으세요.',
    '받침대 도면 D2-l-Mp 106/c(36~40쪽)는 안쪽의 모터와 보조축 풀리, 위로 올라가는 벨트를 보여 줍니다. 도면의 받침대 정면은 거의 정사각형입니다. 모형의 긴 받침대와 문 배치는 공정 순서를 펼쳐 보이기 위한 학습용입니다. 조작반은 37쪽 그림의 버튼 개수만 따랐습니다.',
    '부품표 PDF 36~40쪽 · 교육용 배치'];
}
if (plateCollet) {
  const at = parts.findIndex(([key]) => key === 'counter');
  parts[at]=['counter','카운터 콜릿·받침판','세로 받침판이 콜릿 홀더를 선재 축에 맞춰 붙들고, 콜릿 조각이 핀 머리를 잡습니다.','받침판 위·아래의 볼 손잡이 레버(역할은 추정, ‘부품의 근거와 표현 범위’ 참고), 홀더 위 손잡이 나사, 받침판 뒤쪽 냉각 호스 분배 블록을 찾으세요. 확대 창과 아래 단면에서는 앞쪽 절반을 잘라 조각과 핀 사이 틈을 보여 줍니다.',
    '받침판 D2-f-Mp 168/a(26쪽, 그룹 f “Counter-collet carrier plate”)의 세로 판·홀더·레버·호스 배치를 단순화했습니다. 콜릿 4조각과 움직이는 양은 학습용입니다. 레버 역할(추정 — 부품표에는 기능 설명이 없음): 위 볼 레버(D6-3-268/2)는 판 꼭대기의 한쪽이 갈라진 블록과 mm·inch 눈금 다이얼(D4-t-1971) 옆에 있어, 다이얼로 맞춘 위치를 잠그는 조임 레버로 보입니다. 아래 볼 레버(D2-f-2910)는 두 번째 눈금 다이얼(D4-t-1972) 근처에서 판 속으로 들어가는 ㄱ자 레버로, 두 번째 조정을 잠그거나 셋업 때 콜릿을 손으로 여는 레버로 보입니다. 매 사이클 핀을 잡고 놓는 일은 기계 쪽 기구가 하므로(8쪽 콜릿 닫힘용 테이퍼 슬리브), 두 레버는 셋업용 손잡이일 가능성이 큽니다. 모형에서는 움직이지 않으며, 실제 기능은 현장 담당자나 운전 설명서로 확인해야 합니다. CNC 실습의 이동형 콜릿은 2020 브로슈어 기준이라 이 받침판을 쓰지 않습니다.',
    '부품표 PDF 8·16·26쪽 · 리슨트 PDF 14 · ESCO 브로슈어 PDF 2'];
}
if (demo) {
  const at = id => parts.findIndex(([key]) => key === id);
  parts[at('tools')] = ['tools','외경 바이트와 절단 날','회전 헤드에 달린 두 날입니다. 주황색 외경 바이트가 바깥지름을 깎고, 보라색 절단 날이 핀을 끊습니다.',
    '두 날은 같은 날 평면에서 반지름 방향으로만 들어가고 나옵니다. 축 방향 위치는 선재 이송이 정합니다.',
    '공구대의 원통 자루와 날을 나사 두 개로 무는 발은 부품표 50쪽 D2-r-Mp 198/1·2를 따랐습니다. 실제 공구대는 헤드 안 레버로 움직이는데, 모형은 공구대를 날과 함께 반지름 방향으로 옮겨 단순화했습니다. 두 날의 역할 배정, 날끝 모양, 진입량은 학습용입니다.',
    '부품표 PDF 49·50쪽 · ESCO D2/D5 CNC 2020 PDF 1'];
  parts[at('product')] = ['product','가공물·배출 방향','날 평면과 카운터 콜릿 사이에서 핀이 만들어집니다.','머리(원래 지름) → 깎인 몸통 → 절단면 순서로 핀을 짚어 보세요.','가상 머리 달린 핀입니다. 회사 제품·도면·공차를 사용하지 않았습니다.','ESCO 브로슈어 PDF 2 · 기능 도식'];
}
if (study) study.describeParts(parts);
const cycle = study?.cycle ?? globalThis.D2Cycle;
const stageCount = cycle.stages.length;
const modelKey = practice?.modelKey ?? study?.modelKey ?? 'd2'; let storyTime=0,storyPlaying=false,storyState=cycle.at(0),storySpeed=1,lastStage=-1;
let operator=null,inlet=null;
const objects=[];let current='head',mode='overview',yaw=-.55*mirror,pitch=.4,zoom=1,spread=0,spin=0,running=false,frame=0,lastTime=0,dirty=true;
const origin={coil:[-8,4,0],straight:[-4.6,4,0],feed:[-2.8,4,0],guide:[-.8,4,0],head:[.6,4,0],tools:[1.2,4,0],counter:[3.4,4,0],product:[2.2,4,0],base:[0,1.5,0],stock:[-3,4,0]};
if (study) Object.assign(origin, study.anchors);
if (turning) turning.describeParts(parts,origin);
function mesh(id,name,vertices,faces,color){const part={id,name,vertices,faces,color,rgb:parseInt(color.slice(1),16)};objects.push(part);return part;}
const shapes=globalThis.MachineShapes;
function form(id,name,center,shape,color,axis='x'){
  const vertices=shape.vertices.map(v=>shapes.orient(v,axis).map((n,i)=>n+center[i]));
  mesh(id,name,vertices,shape.faces,color);
}
function box(id,name,c,s,color){const v=[];for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1])v.push([c[0]+x*s[0]/2,c[1]+y*s[1]/2,c[2]+z*s[2]/2]);mesh(id,name,v,[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]],color);}
function tube(id,name,c,length,outer,inner,color,axis='x',segments=32){const v=[];for(const x of [-length/2,length/2])for(const radius of [outer,inner])for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,p=[x,radius*Math.cos(a),radius*Math.sin(a)];v.push(axis==='x'?[c[0]+p[0],c[1]+p[1],c[2]+p[2]]:[c[0]+p[1],c[1]+p[2],c[2]+p[0]]);}const f=[];for(let i=0;i<segments;i++){const n=(i+1)%segments;f.push([i,n,2*segments+n,2*segments+i],[segments+n,segments+i,3*segments+i,3*segments+n],[n,i,segments+i,segments+n],[2*segments+i,2*segments+n,3*segments+n,3*segments+i]);}mesh(id,name,v,f,color);}
// Closed meshes for the manual-based parts, wound outward so section views can fill their cut faces.
// Angles run from +z toward +y around the wire axis. outline(a) is the outer edge seen from the opening.
function holedPlate(id,name,[cx,cy,cz],thickness,hole,outline,color,n=48){
  const v=[],f=[];
  for(let k=0;k<n;k++){const a=2*Math.PI*k/n,c=Math.cos(a),s=Math.sin(a),r=outline(a);
    for(const x of [cx+thickness/2,cx-thickness/2])v.push([x,cy+r*s,cz+r*c],[x,cy+hole*s,cz+hole*c]);}
  for(let k=0;k<n;k++){const A=4*k,B=4*((k+1)%n);f.push([A,A+1,B+1,B],[A+2,B+2,B+3,A+3],[A,B,B+2,A+2],[A+1,A+3,B+3,B+1]);}
  return mesh(id,name,v,f,color);
}
function arcShell(id,name,[x0,x1],[cy,cz],ro,ri,a0,a1,color,m=40){
  const v=[],f=[];
  for(let k=0;k<=m;k++){const a=a0+(a1-a0)*k/m,c=Math.cos(a),s=Math.sin(a);
    for(const x of [x1,x0])v.push([x,cy+ro*s,cz+ro*c],[x,cy+ri*s,cz+ri*c]);}
  for(let k=0;k<m;k++){const A=4*k,B=A+4;f.push([A,A+1,B+1,B],[A+2,B+2,B+3,A+3],[A,B,B+2,A+2],[A+1,A+3,B+3,B+1]);}
  f.push([0,2,3,1],[4*m,4*m+1,4*m+3,4*m+2]);
  return mesh(id,name,v,f,color);
}
// Radial distance to the edge of a box or a circle that contains the opening's centre (u = z, v = y).
const exitBox=(a,u0,u1,v0,v1)=>{const c=Math.cos(a),s=Math.sin(a);return Math.min(c>1e-9?u1/c:c<-1e-9?u0/c:Infinity,s>1e-9?v1/s:s<-1e-9?v0/s:Infinity);};
const exitCircle=(a,cu,cv,r)=>{const c=Math.cos(a),s=Math.sin(a),b=c*cu+s*cv;return b+Math.sqrt(Math.max(0,b*b-(cu*cu+cv*cv-r*r)));};
function rod(id,name,p0,p1,r,color,sides=12){
  const d=p1.map((v,i)=>v-p0[i]),L=Math.hypot(...d),u=d.map(v=>v/L),ref=Math.abs(u[1])<.9?[0,1,0]:[1,0,0];
  const w=[u[1]*ref[2]-u[2]*ref[1],u[2]*ref[0]-u[0]*ref[2],u[0]*ref[1]-u[1]*ref[0]],wl=Math.hypot(...w);
  for(let i=0;i<3;i++)w[i]/=wl;
  const q=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  const shape=shapes.turned([[0,0],[0,r],[L,r],[L,0]],sides);
  return mesh(id,name,shape.vertices.map(([x,y,z])=>p0.map((p,i)=>p+x*u[i]+y*q[i]+z*w[i])),shape.faces,color);
}
function ball(id,name,c,r,color){
  return form(id,name,c,shapes.turned(Array.from({length:9},(_,i)=>[-r*Math.cos(Math.PI*i/8),r*Math.sin(Math.PI*i/8)]),16),color);
}
// Open swept tube for belts and hoses.
function sweep(id,name,points,r,color,n=8){
  const vertices=[],faces=[];
  points.forEach((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const t=b.map((v,k)=>v-a[k]),tl=Math.hypot(...t),ref=Math.abs(t[1]/tl)<.9?[0,1,0]:[1,0,0];
    const w=[t[1]*ref[2]-t[2]*ref[1],t[2]*ref[0]-t[0]*ref[2],t[0]*ref[1]-t[1]*ref[0]],wl=Math.hypot(...w);
    const q=[(w[1]*t[2]-w[2]*t[1])/wl/tl,(w[2]*t[0]-w[0]*t[2])/wl/tl,(w[0]*t[1]-w[1]*t[0])/wl/tl];
    for(let k=0;k<n;k++){const g=2*Math.PI*k/n,c=r*Math.cos(g),s=r*Math.sin(g);vertices.push(p.map((v,j)=>v+c*w[j]/wl+s*q[j]));
      if(i){const m=(k+1)%n;faces.push([(i-1)*n+k,(i-1)*n+m,i*n+m,i*n+k]);}}
  });
  return mesh(id,name,vertices,faces,color);
}
const bezier=(p0,p1,p2,p3,steps=16)=>Array.from({length:steps+1},(_,i)=>{const t=i/steps,u=1-t;return p0.map((_,k)=>u*u*u*p0[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t*t*t*p3[k]);});
// Display units are arbitrary; functional ordering is intentional, distances are not machine measurements.
form('base','abstract_cabinet',[0,1.45,0],shapes.housing(11,2.9,3.6,.22),colors.base);
box('base','work_tray',[0,3,0],[11.5,.22,4.2],colors.metal);
box('base','tray_back_lip',[0,3.28,-2],[11.5,.4,.14],colors.base);
box('base','tray_front_lip',[0,3.28,2],[11.5,.4,.14],colors.base);
for(const x of [-4.8,4.8])for(const z of [-1.3,1.3])box('base','foot',[x,.12,z],[.65,.24,.65],colors.dark);
box('coil','reel_stand',[-8,1.8,0],[.4,3.6,.55],colors.base);box('coil','reel_foot',[-8,.15,0],[2.3,.3,2.5],colors.base);
tube('coil','reel_hub',[-8,3.05,0],1.2,.28,.12,colors.metal,'z');
for(const y of [2,4.1])box('coil','reel_support',[-8,y,-.55],[2.7,.12,.12],colors.metal);
if (photoInlet) {
  // Site photos: reel → hinged two-pocket pad holder on the body's end wall → upright roller bank → flat roller bank.
  // In the photos the pad holder is about 1.4 times as long as one roller bank. Pocket contents are drawn as seen, not as a function.
  box('straight','inlet_bed',[-4.32,3.39,0],[1.8,.5,.9],colors.base);
  box('straight','inlet_back_wall',[-4.32,3.83,-.4],[1.8,.4,.1],colors.base);
  box('straight','inlet_end_wall',[-5.18,4-wireRadius-.23,0],[.08,.44,.9],colors.base);
  box('straight','inlet_base',[-4.33,3.69,0],[1.7,.10,.64],colors.base);
  box('straight','pad_holder_bracket',[-5.45,3.6,0],[.42,.26,.3],colors.base);
  // Wire-wiping box D2-38-Mp 336/1 (spare part list PDF p.51): copper-wool pocket on the reel side, felt pocket after it,
  // hinged lid with a knurled screw, entry and exit bushes, and the material-end switch S7 with a feeler resting on the wire.
  form('straight','pad_holder',[-5.61,4-wireRadius-.17,0],shapes.housing(.8,.22,.46,.03),colors.green);
  box('straight','wiper_pocket_wall',[-5.62,4-wireRadius-.035,0],[.04,.07,.4],colors.green);
  box('straight','open_pad_lid',[-5.61,4.10,-.22],[.8,.49,.06],colors.green);
  form('straight','wiper_lid_knob',[-5.61,4.16,-.39],shapes.turned([[0,0],[0,.11],[.08,.11],[.08,.06],[.14,.06],[.14,0]],16),colors.dark,'z');
  for(const x of [-6.03,-5.2])tube('straight',x<-5.6?'wiper_entry_bush':'wiper_exit_bush',[x,4,0],.08,wireRadius+.035,wireRadius+.008,colors.dark);
  box('straight','wiper_end_switch',[-5.86,3.86,.27],[.2,.13,.07],colors.dark);
  rod('straight','wiper_end_feeler',[-5.97,4.13,.25],[-5.97,4+wireRadius+.012,.02],.012,colors.metal,8);
  for (const [x,color] of [[-5.81,'#b87b4d'],[-5.41,'#cabb90']]) {
    box('straight','lower_pad',[x,4-wireRadius-.03,0],[.34,.06,.35],color);
    box('straight','lid_pad',[x,4.13,-.17],[.34,.35,.05],color);
  }
  const roller = shapes.turned([[-.09,.027],[-.09,.085],[-.06,.098],[.06,.098],[.09,.085],[.09,.027],[-.09,.027]],20);
  box('straight','upright_roller_mount',[-4.77,3.95,-.115],[.70,.43,.05],colors.dark);
  box('straight','flat_roller_mount',[-3.97,3.85,0],[.70,.12,.43],colors.dark);
  for(let i=0;i<7;i++){
    const offset = (i%2===0?-1:1)*(.098+wireRadius);
    form('straight','upright_bank_roller',[-5.07+i*.10,4+offset,0],roller,colors.metal,'z');
    form('straight','flat_bank_roller',[-4.27+i*.10,4,offset],roller,colors.metal,'y');
  }
  form('stock','inlet_wire',[0,4,0],shapes.turned([[bar.geo.inletStart,wireRadius],[bar.geo.inletEnd,wireRadius]],bar.geo.wireSides),colors.gold);
} else {
  form('straight','straightener_support',[-4.6,3.24,0],shapes.housing(1.64,.32,1.60),colors.base);
  tube('straight','straightener_outer_body',[-4.6,4,0],1.6,.75,.2,colors.green);
  for(const x of [-5.42,-3.78])tube('straight','straightener_end', [x,4,0],.12,.83,.2,colors.metal);
  for(const x of [-4.95,-4.25])tube('straight','casing_band',[x,4,0],.10,.79,.75,colors.metal);
  for(const x of [-5.5,-3.7])tube('straight','wire_entry_exit',[x,4,0],.20,.31,.17,colors.metal);
}
if(manualHead){
  // Gear box and stock feeding device, group a (D2-a-Mp 173/1, PDF p.17-19): the feed rollers sit on its face.
  form('feed','feed_gearbox',[-2.8,4,-.85],shapes.housing(1.25,1.8,.8,.06),colors.base);
  form('feed','feed_change_gear_cover',[-3.5,4.35,-.85],shapes.turned([[0,0],[0,.34],[.05,.36],[.08,.33],[.08,0]],28),colors.base);
  for(const y of [3.56,4.44])form('feed','feed_axle_rear',[-2.8,y,-.375],shapes.turned([[-.075,0],[-.075,.1],[.075,.1],[.075,0]],16),colors.metal,'z');
}else box('feed','feed_support',[-2.8,3.6,-.48],[1.05,1.4,.2],colors.base);
// Size the V groove so each flank is tangent to the round stock at the feed nip.
const flankSlope=2/3;
const grooveRoot=photoInlet ? .44-wireRadius*Math.hypot(1,flankSlope) : .30;
const grooveHalfWidth=(.40-grooveRoot)/flankSlope;
for(const y of [3.56,4.44])form('feed','feed_roller',[-2.8,y,0],shapes.turned([
  [-.30,.10],[-.30,.39],[-.27,.40],[-grooveHalfWidth,.40],[0,grooveRoot],[grooveHalfWidth,.40],[.27,.40],[.30,.39],[.30,.10],[-.30,.10]
]),colors.metal,'z');
form('guide','guide_support',[-.8,3.53,0],shapes.housing(.56,.48,.86),colors.base);
// Guide bushes are long tubes with a conical nose (PDF p.4 Fig.17-19); the head spindle is hollow (p.49).
if(manualHead)form('guide','guide_bush',[0,4,0],shapes.turned([[-1.15,guideBore],[-1.15,bushOuter],[.98,bushOuter],[1.22,bushNose],[1.22,guideBore],[-1.15,guideBore]],32),colors.metal);
else tube('guide','guide_bush',[-.8,4,0],.7,.3,guideBore,colors.metal);
if(manualHead){
  // Tool head (chuck) D2-r-Mp 71/3, PDF p.49: belt-driven hollow spindle, body and front face with the tool slide.
  // The body is hollow like section B-B: a chamber behind the face holds the plunger, roller and lever.
  form('head','rotating_chuck_body',[0,4,0],shapes.turned([[-.30,.2],[-.30,.40],[-.27,.43],[.20,.43],[.24,.88],[.30,1.0],[.88,1.0],[.94,.95],[.96,.62],[.96,.2],[.90,.2],[.90,.82],[.30,.82],[.30,.38],[-.05,.38],[-.05,.2],[-.30,.2]],40),colors.metal);
  for(const sign of [1,-1])box('head','rotating_face_slide',[1.005,4+sign*.61,0],[.09,.74,.42],'#688491');
  for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;form('head','rotating_face_screw',[.96,4+.8*Math.sin(a),.8*Math.cos(a)],shapes.turned([[0,0],[0,.045],[.03,.045],[.03,0]],10),colors.dark);}
  form('head','rotating_drive_pulley',[0,4,0],shapes.turned([[-.27,.22],[-.27,.66],[-.24,.70],[-.21,.53],[-.18,.70],[-.15,.70],[-.12,.53],[-.09,.70],[-.06,.66],[-.06,.22],[-.27,.22]],36),'#688491');
  // Drive belts run down into the base (head drive belts: PDF p.12 note; base pulleys and belt: p.39).
  for(const x of [-.21,-.12]){
    const arc=Array.from({length:17},(_,i)=>{const a=Math.PI*i/16;return [x,4+.56*Math.sin(a),.56*Math.cos(a)];});
    sweep('base','head_drive_belt',[[x,2.55,.56],[x,3.3,.56],...arc,[x,3.3,-.56],[x,2.55,-.56]],.032,colors.dark,8);
  }
  // Tool head cover D2-g-Mp 117/1a, PDF p.27: arched guard with a round window around the chuck and a lever with a ball handle.
  holedPlate('head','head_guard_plate',[.62,4,0],.1,1.1,a=>Math.max(exitBox(a,-1.38,1.38,-.89,.3),exitCircle(a,0,0,1.42)),colors.base);
  arcShell('head','head_guard_hood',[.02,.57],[4,0],1.42,1.33,-.18,Math.PI+.18,colors.base);
  form('head','head_guard_lever_boss',[.67,4.88,1.18],shapes.turned([[0,0],[0,.13],[.12,.13],[.12,0]],16),colors.base);
  rod('head','head_guard_lever',[.73,4.88,1.18],[.73,5.08,1.86],.035,colors.metal);
  ball('head','head_guard_lever_ball',[.73,5.11,1.95],.11,colors.dark);
}else{
box('head','head_stationary_support',[.3,3.5,-.7],[1.1,.9,.3],colors.base);
tube('head','rotating_carrier',[.6,4,0],.55,1.05,.43,colors.green);
}
if(turning) turning.buildHolders(box,colors,form);
else for(const sign of [-1,1]){
// Tool holders D2-r-Mp 198/1 and 198/2 (PDF p.50): a round stem and a foot that clamps the bit with two screws.
// The holder rides in the face slide and moves radially with its bit (simplified from the lever drive).
const job=sign>0?'turn':'part',span=sign>0?[1.10,1.54]:[1.18,1.46];
for(const [name,c,size] of [['rotating_holder_slider',[1.07,4+sign*.61,0],[.14,.38,.34]],['rotating_holder_foot',[(span[0]+span[1])/2,4+sign*.64,0],[span[1]-span[0],.16,.2]]]){
  box('head',name,c,size,colors.metal);objects.at(-1).follow=job;
}
form('head','rotating_holder_stem',[1.10,4+sign*.64,0],shapes.turned([[0,0],[0,.07],[.10,.07],[.10,0]],14),colors.metal);objects.at(-1).follow=job;
for(const x of [span[0]+.09,span[1]-.09]){
  form('head','rotating_holder_screw',[x,4+sign*.72,0],shapes.turned([[0,0],[0,.035],[sign*.05,.035],[sign*.05,0]],10),colors.dark,'y');
  objects.at(-1).follow=job;
}
// Lever linkage inside the head (PDF p.49): an axial plunger with a cone lifts a roller (2xD2-r-1876) on a rocking
// lever (D2-r-Mp 199/1, 199/2), and the lever's front end moves the tool holder. Section A-A shows the lever swinging in a
// plane parallel to the face; here the same chain is laid out in the tool's axial plane so the cut-away views show it.
form('head','rotating_link_plunger',[0,4+sign*.30,0],shapes.turned([[-.10,0],[-.10,.055],[.28,.055],[.30,.12],[.3175,.12],[.5875,.03],[.62,.03],[.62,0]],18),'#8fbce8');
objects.at(-1).link={job,side:sign,kind:'plunger'};
box('head','rotating_link_lever',[.79,4+sign*.435,0],[.58,.07,.09],'#5c8fc9');objects.at(-1).link={job,side:sign,kind:'lever'};
form('head','rotating_link_roller',[.52,4+sign*.435,-.035],shapes.turned([[0,0],[0,.045],[.07,.045],[.07,0]],14),colors.dark,'z');
objects.at(-1).link={job,side:sign,kind:'lever'};
form('head','rotating_link_pin',[.70,4+sign*.435,-.07],shapes.turned([[0,0],[0,.03],[.14,.03],[.14,0]],12),colors.metal,'z');
// Turning tool on top, parting blade below. Outlines are in (axial, radial-from-tip) and share one plane.
const outline=sign>0?bar.geo.turningTool:bar.geo.partingBlade,n=outline.length,v=[];
for(const z of [-.06,.06])for(const [a,q] of outline)v.push([bar.geo.plane+a,4+sign*(.135+q),z]);
const f=[outline.map((_,i)=>n-1-i),outline.map((_,i)=>n+i)];
for(let i=0;i<n;i++){const k=(i+1)%n;f.push([i,k,n+k,n+i]);}
mesh('tools',sign>0?'turning_tool':'parting_blade',v,f,sign>0?colors.tool:'#a99cf0');
}
if (study) {
  study.buildFront({box,tube,mesh,form,colors});
} else {
  if(plateCollet){
    // Counter-collet carrier plate D2-f-Mp 168/a (PDF p.26): an upright plate holds the collet holder on the wire axis,
    // with a knurled clamp screw, two ball-handled levers and coolant hoses to a distributor block below.
    const g=turning??bar.geo,end=g.jawMouth+g.jawLength;
    const holderRadius=demo?.31:.21;
    tube('counter','counter_holder_sleeve',[end+.295,4,0],.65,holderRadius,demo?.29:.15,colors.metal);
    if(demo)form('counter','counter_actuating_sleeve',[g.jawMouth,4,0],shapes.turned(bar.camCollet.sleeveProfile,bar.camCollet.sleeveSides),colors.metal);
    holedPlate('counter','counter_carrier_plate',[end+.27,4,0],.26,holderRadius,a=>Math.max(exitBox(a,-.42,.42,-.89,1.55),exitCircle(a,.22,.05,.62)),colors.base);
    form('counter','counter_clamp_knob',[end+.06,4.21,0],shapes.turned([[0,0],[0,.06],[.12,.06],[.12,.13],[.24,.13],[.24,0]],18),colors.dark,'y');
    rod('counter','counter_lever_top',[end+.27,5.5,0],[end+.27,5.92,0],.035,colors.metal);
    ball('counter','counter_lever_top_ball',[end+.27,5.98,0],.1,colors.dark);
    rod('counter','counter_lever_low',[end+.42,3.62,.28],[end+.64,3.34,.66],.035,colors.metal);
    ball('counter','counter_lever_low_ball',[end+.67,3.30,.71],.1,colors.dark);
    // Hoses run down the back of the plate so they never cover the collet in the front views.
    box('counter','counter_support_coolant_block',[end+.3,3.32,-1.02],[.38,.22,.3],colors.metal);
    for(const [k,dx] of [[0,.2],[1,.34]])sweep('counter','counter_support_hose_'+k,bezier([end+dx,4.38,-.48],[end+dx,4.4,-1.05],[end+dx-.04,3.9,-1.12],[end+dx-.04,3.43,-1.02]),.026,colors.dark,8);
  }else{
  box('counter','counter_support',[3.8,3.37,0],[1.45,.34,1.35],colors.base);
  tube('counter','counter_collet_outer',[3.4,4,0],1.15,.5,.15,colors.green);
  }
  if(turning) turning.buildWire(mesh,colors.gold);
}
// Demo bar: rings sit at fixed material coordinates; radius and x follow the shared cycle state.
function lathe(id,name,mus,first,last,tail=[]){
  const n=bar.geo.wireSides,v=[],f=[],rows=[[mus[0],first],...mus.map(mu=>[mu,1]),...(last===null?[]:[[mus.at(-1),last]]),...tail];
  for(const [mu,unit,bore] of rows)for(let i=0;i<n;i++){const a=2*Math.PI*i/n,p=[mu,4+unit*Math.cos(a),unit*Math.sin(a)];if(bore)p.bore=bore;v.push(p);}
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const k=(i+1)%n;f.push([(j-1)*n+i,(j-1)*n+k,j*n+k,j*n+i]);}
  mesh(id,name,v,f,colors.gold);objects.at(-1).bar=name==='work_pin';objects.at(-1).profile=true;
}
if(demo){const {pin,stock}=bar.rings();lathe('stock','work_stock',stock,0,1);lathe('product','work_pin',pin,1,0);}
else if(profileD5){
  // The pin's front face opens into the drilled hole: lip, wall end (shoulder) and conical floor follow the drill.
  const {pin,stock}=bar.rings(),front=bar.frontMu;
  lathe('stock','work_stock',stock,0,1);
  lathe('product','work_pin',pin,1,null,[[front,1,'lip'],[front,1,'shoulder'],[front,0,'floor']]);
}
else if(study){
tube('product','cut_neck',[1.285,4,0],.07,.13,.001,colors.gold);
tube('stock','following_stock',[2.92,4,0],3.2,.13,.001,colors.gold);
}
if (!study) box('product','abstract_collection_tray',[turning?5.25:4.9,3.22,.5],[turning?1.82:.9,.12,1.7],colors.gold);
if(demo)form('stock','non_rotating_wire',[0,4,0],shapes.turned([[bar.geo.inletEnd,wireRadius],[-1,wireRadius]],bar.geo.wireSides),colors.gold);
if(profileD5)form('stock','non_rotating_wire',[0,4,0],shapes.turned([[-5.62,wireRadius],[-1,wireRadius]],bar.geo.wireSides),colors.gold);
else if(study)tube('stock','non_rotating_wire',[(-5.62+1.25)/2,4,0],1.25+5.62,wireRadius,.001,colors.gold,'x',20);
// Recognizable external features only; no invented internal drive train.
if(!manualHead)for(let i=0;i<6;i++){const a=i*Math.PI/3;box('head','rotating_face_fastener_'+i,[.9,4+.87*Math.cos(a),.87*Math.sin(a)],[.07,.09,.09],colors.dark);}
// Control panel on the base (D2-n-Mp 519/1a, PDF p.37): six round elements and an emergency stop. Functions are not labelled.
if(manualHead){
  box('base','control_panel_box',[3.3,2.0,1.9],[1.05,.82,.14],colors.dark);
  [['#3fae62',3.02,2.24],['#e8eef0',3.3,2.24],['#2f72d6',3.58,2.24],['#d94141',3.02,1.98],['#e3c341',3.3,1.98],['#e8eef0',3.58,1.98]].forEach(([color,x,y],k)=>form('base','control_button_'+k,[x,y,1.97],shapes.turned([[0,0],[0,.065],[.045,.065],[.045,0]],14),color,'z'));
  form('base','control_estop',[3.3,1.74,1.97],shapes.turned([[0,0],[0,.06],[.04,.06],[.05,.12],[.1,.12],[.1,0]],18),'#d33a2c','z');
}
for(const x of [-4,0,4]){box('base','cabinet_panel',[x,1.5,1.81],[3.4,2.1,.035],colors.dark);box('base','panel_handle',[x+1.05,1.5,1.86],[.09,.45,.12],colors.metal);}
if (!study) for(const x of (turning?[4.37,6.13]:[4.48,5.32]))box('product','collection_side',[x,3.38,.5],[.08,.32,1.7],colors.metal);
if (!study) box('product','collection_end',[turning?5.25:4.9,3.38,1.31],[turning?1.82:.9,.32,.08],colors.metal);
globalThis.EscoDetail.build({mesh,form,box,tube,colors,turning,study,fieldInlet:photoInlet,guideBore,bushOuter,manualHead,plateCollet});
const canvas=document.getElementById('view'),ctx=canvas.getContext('2d');const byId=id=>document.getElementById(id);let width=800,height=510,labels=[];
function transformed(v,o,fullAssembly=false){
const state=storyState;
if(o.name.startsWith('ard_'))return inlet.transform(v,o.name);
let [x,y,z] = (turning ?? study)?.transform(v,o,state) ?? v;
if(o.name==='illustrative_part'){
  x=1.32+(x-1.32)*state.advance+state.shift;
  const scale=study&&!state.shape?1:state.radius/.13;
  y=4+(y-4)*scale-state.drop;z*=scale;
}
if(o.name==='cut_neck'){y=4+(y-4)*state.neck/.13;z=z*state.neck/.13;}
if(!fullAssembly && study && mode==='process' && !isolated && o.name==='non_rotating_wire') x=Math.max(-1.4,x);
if(o.name==='following_stock')x=1.32+(x-1.32)*state.ejection;
if(o.profile&&v.bore)[x,y,z]=study.boreVertex(v,state,bar.place(bar.frontMu,state,true));
else if(o.profile){
  const r=bar.radius(v[0],state);
  x=Math.max(-1,bar.place(v[0],state,o.bar));
  y=4+(v[1]-4)*r-(o.bar?state.drop:0);z=v[2]*r;
}
if(demo&&o.name==='counter_actuating_sleeve')x+=bar.camCollet.sleeveOffset(state.grip);
if(!study&&o.name.startsWith('collet_jaw_')){
  const angle=Number(o.name.slice(-1))*Math.PI/2,opening=(1-state.grip)*bar.geo.jawOpen;
  y+=opening*Math.cos(angle);z+=opening*Math.sin(angle);
}
const tips=state.turnTip!==undefined;
if(o.id==='tools'){const sign=Math.sign(y-4);y+=sign*((tips?(o.name==='turning_tool'?state.turnTip:state.partTip):state.tool)-.135);}
if(o.follow&&tips){const sign=o.follow==='turn'?1:-1;y+=sign*((o.follow==='turn'?state.turnTip:state.partTip)-.135);}
if(o.link&&tips){
  // Infeed s moves the plunger 1.5 s forward; its 1:3 cone lifts the roller s/2; the 1:2 lever moves the holder s inward.
  // These display ratios are chosen for visibility; the drawing's ratio note (rap. 1:3) was not interpreted.
  // The D5 tools rest farther out; clamping keeps the plunger inside the head chamber.
  const s=Math.max(-.05,.135-(o.link.job==='turn'?state.turnTip:state.partTip)),side=o.link.side;
  if(o.link.kind==='plunger')x+=1.5*s;
  else{
    const th=side*Math.asin(Math.max(-1,Math.min(1,(.075-s)/.36))),px=.70,py=4+side*.435,dx=x-px,dy=y-py;
    x=px+dx*Math.cos(th)-dy*Math.sin(th);y=py+dx*Math.sin(th)+dy*Math.cos(th);
  }
}
// The head-lever inspection view holds the head with its tools vertical so the axial section keeps showing the linkage.
const turn=(!fullAssembly&&detail==='lever')?0:spin;
const rotates=o.name.startsWith('rotating_')||o.id==='tools';if(rotates){const a=y-4,b=z;y=4+a*Math.cos(turn)-b*Math.sin(turn);z=a*Math.sin(turn)+b*Math.cos(turn);}
if(operator?.active){
  if(o.name.startsWith('op_'))return operator.transform([x,y,z],o.name,state);
}
if(o.name==='feed_roller'||o.name==='roller_witness'){const cy=v[1]>4?4.44:3.56;const a=x+2.8,b=y-cy,angle=(state.feedTravel+(operator?.active?operator.rollOffset:0))/.4*(cy>4?1:-1)*(turning||operator?.active?1:-1);x=-2.8+a*Math.cos(angle)-b*Math.sin(angle);y=cy+a*Math.sin(angle)+b*Math.cos(angle);}
if(operator?.active&&operator.rollLift&&v[1]>4&&['feed_roller','roller_witness','roller_bearing_cap','roller_axle','feed_axle_rear'].includes(o.name))y+=operator.rollLift;
if(!fullAssembly&&spread&&!o.wireSurface&&o.id!=='base'&&o.id!=='stock'){x+=origin[o.id][0]*spread*.45;y+=spread*.7;}
return [x,y,z];}
const surface = new globalThis.D2DepthSurface();
const numberOf = new Map(parts.map(([id],i)=>[id,i+1]));
let isolated = false, detail='',boreView=false;
function showDetail(key){detail=key;for(const b of document.querySelectorAll('[data-detail]'))b.setAttribute('aria-pressed',String(b.dataset.detail===key));const note=document.querySelector('.lever-note');if(note)note.hidden=key!=='lever';}
// The D2 practice carries its own tool holders without the head linkage.
if(turning)document.querySelector('[data-detail="lever"]')?.remove();
const outsideFocus = (study||turning) ? ['coil','base','feed','straight'] : ['coil','base'];
let center = [-1.9,2.55,0], viewScale = 1;
let cosYaw, sinYaw, cosPitch, sinPitch;

function frameCamera() {
  cosYaw=Math.cos(yaw); sinYaw=Math.sin(yaw);
  cosPitch=Math.cos(pitch); sinPitch=Math.sin(pitch);
  if(operator?.active){
    const camera=operator.camera;
    center=camera.center;viewScale=Math.min(width/camera.span,height/(camera.span*.56))*zoom;
    return;
  }
  center=mode==='overview'?[-2,2.55,0]:(study?.focusCenter ?? (turning?[2.3,4,0]:[.5,4,0]));
  let span=mode==='overview'?17.7+spread*6:11+spread*3;
  if(detail&&!isolated){
    center=detail==='cut'?[1.13,4,0]:detail==='lever'?[.55,4,0]:study?[3.88,4.14,-.08]:[3.10+(storyState.jawOffset??0),4,0];
    const span=detail==='cut'?3.35:detail==='lever'?2.35:study?4.45:2.8;
    viewScale=Math.min(width/span,height/(span*.70))*zoom;
    return;
  }
  if(isolated) {
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const o of objects) {
      if(!visible(o)) continue;
      for(const vertex of o.vertices) {
        const p=transformed(vertex,o);
        for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}
      }
    }
    if(Number.isFinite(min[0])){
      center=min.map((v,k)=>(v+max[k])/2);
      span=Math.max(1.5,Math.hypot(...max.map((v,k)=>v-min[k]))*1.12);
    }
  }
  if(isolated){
    viewScale=Math.min(width/span,height/span)*zoom;
    return;
  }
  // Project the enclosing box onto both screen axes, including the depth term.
  // At normal zoom the machine fits after any orbit, even when its long axis is vertical.
  const overview=mode==='overview';
  const sx=overview?(study?17.4:16.4)+spread*6.8:(turning?8.4:study?8.6:10.5)+spread*3;
  const sy=(overview?(study?.height ?? 5.3):3.2)+spread;
  const sz=overview?4.5:(study?.focusDepth ?? 3.5);
  const projectedWidth=Math.abs(sx*cosYaw)+Math.abs(sz*sinYaw);
  const projectedHeight=Math.abs(sy*cosPitch)+Math.abs(sx*sinYaw*sinPitch)+Math.abs(sz*cosYaw*sinPitch);
  viewScale=.92*Math.min(width/projectedWidth,height/projectedHeight)*zoom;
}

function project(v) {
  const x=mirror*(v[0]-center[0]),y=v[1]-center[1],z=v[2]-center[2];
  const lateral=x*cosYaw+z*sinYaw, back=-x*sinYaw+z*cosYaw;
  return [width/2+lateral*viewScale,height*.51-(y*cosPitch-back*sinPitch)*viewScale,
          y*sinPitch+back*cosPitch];
}

// Light follows the camera. Derive a face normal in camera space from the projected edges.
function faceColor(points, rgb, selected) {
  const [a,b,c]=points;
  const u=[(b[0]-a[0])/viewScale,(a[1]-b[1])/viewScale,b[2]-a[2]];
  const v=[(c[0]-a[0])/viewScale,(a[1]-c[1])/viewScale,c[2]-a[2]];
  const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
  return shapes.shade(rgb,nx,ny,nz,selected);
}
function partOwner(o){return o.name==='practice_pin'&&!storyState.separated?'stock':o.id;}
function visible(o){if(inlet&&!inlet.allows(o.name))return false;if(o.name.startsWith('op_'))return !!operator?.active;if(turning && !turning.visible(o,storyState))return false;if(storyState.mount && study?.practiceMotion.removable(o) && storyState.mount[o.id]==='none')return false;if(o.name==='illustrative_part'&&storyState.advance===0)return false;if(o.name==='cut_neck'&&(storyState.stage<2||storyState.neck<=.001))return false;if(o.name==='following_stock'&&storyState.ejection===0)return false;if(isolated)return partOwner(o)===current||(current==='straight'&&o.name==='inlet_wire');return mode==='overview'||!outsideFocus.includes(o.id);}

function drawLabels(){
  const targets=new Map();
  parts.forEach(([id],i)=>{
    if(!byId('numbers').checked && id!==current) return;
    targets.set(i+1,project(transformed(origin[id],{id,name:'label'})));
  });
  const anchors=surface.anchors(targets);
  const hint=byId('pick-hint');
  const guidance=anchors.has(numberOf.get(current))
    ? '드래그로 돌리고, 보이는 부품을 눌러 이름을 확인하세요.'
    : '선택한 부품이 이 시야에 보이지 않습니다. ‘이 부품만 보기’를 누르면 가운데에서 볼 수 있습니다.';
  if(hint.textContent!==guidance) hint.textContent=guidance;
  labels=[];
  const indices=[...anchors.keys()].sort((a,b)=>Number(b===numberOf.get(current))-Number(a===numberOf.get(current)));
  for(const index of indices){
    const anchor=anchors.get(index);
    const selected=index===numberOf.get(current);
    for(const [dx,dy] of [[0,-31],[0,30],[-30,-22],[30,22],[-46,0],[46,0],[0,-60],[0,60]]){
      const x=Math.max(16,Math.min(width-16,anchor.x+dx));
      const y=Math.max(22,Math.min(height-17,anchor.y+dy));
      if(labels.some(p=>Math.hypot(p.x-x,p.y-y)<30))continue;
      ctx.strokeStyle='#afc9c4';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(x,y);ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,13,0,2*Math.PI);ctx.fillStyle=selected?'#cbecac':'#163038';ctx.fill();ctx.stroke();
      ctx.fillStyle=selected?'#142b21':'#fff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(index),x,y);
      labels.push({x,y,id:parts[index-1][0]});break;
    }
  }
}

function draw(){
  if(!width||!height)return;
  frameCamera();
  if(operator?.active)operator.frame(width,height);
  const sample=Math.max(1,1.35/(devicePixelRatio||1));surface.begin(width*sample,height*sample);surface.scale*=sample;
  for(const object of objects){
    if(!visible(object))continue;
    if(object.name==='op_inset'&&!operator.inset)continue;
    let geometry=object;
    if((boreView&&((object.id==='guide'&&object.name!=='guide_support')||
       (object.id==='counter'&&!object.name.includes('support'))))||
       (detail==='lever'&&!isolated&&(object.id==='head'||object.id==='guide'))){
      object.section??=shapes.section(object,0);
      geometry=object.section;
    }
    const projection=operator?.active&&(object.name==='op_wheel'||object.name==='op_inset')?operator.projectWheel:project;
    const vertices=geometry.vertices.map(p=>projection(transformed(p,object)));
    const id=partOwner(object),owner=(operator?.active?operator.owner(object.name):undefined)??numberOf.get(id);
    for(let f=0;f<geometry.faces.length;f++){
      const points=geometry.faces[f].map(i=>vertices[i]);
      const marked=object.marks&&geometry.faces[f].every(i=>object.marks[i]);
      const color=faceColor(points,f>=geometry.capStart?(object.link?object.rgb:0xe0a477):marked?0xffe4ad:object.rgb,!operator?.active&&id===current);
      for(let k=1;k+1<points.length;k++)surface.triangle(points[0],points[k],points[k+1],color,owner);
    }
  }
  shapes.backdrop(ctx,width,height,v=>project(v),mode==='overview'&&!isolated?-.06:center[1]-1.55);
  surface.blit(ctx,width,height);
  if(operator?.active){operator.labels(storyState);return;}
  if(!isolated)drawFlowMarkers();
  drawLabels();
}
function select(id){current=id;byId('part-picker').value=id;const p=parts.find(p=>p[0]===id),i=parts.indexOf(p);byId('name').textContent=`${i+1}. ${p[1]}`;byId('description').textContent=p[2];byId('look').textContent=p[3];byId('uncertain').textContent=p[4];byId('source').textContent='근거: '+p[5];byId('evidence').textContent=id==='base'?'외형 미확인 · 도식화':'기능 근거 있음 · 형상 단순화';dirty=true;}
function isolate(enabled){
  isolated=enabled;if(enabled)showDetail('');
  byId('isolate').setAttribute('aria-pressed',String(enabled));
  byId('isolate').textContent=enabled?'함께 보기':'이 부품만 보기';
  zoom=1;dirty=true;
}
function choosePart(id){
  pauseStory();stopHead();
  if(mode==='process'&&outsideFocus.includes(id))setMode('overview');
  select(id);
  practice?.onPartPicked?.(id);
}
for(const [i,part] of parts.entries()){
  byId('part-picker').add(new Option((i+1)+'. '+part[1],part[0]));
}
byId('part-picker').onchange=e=>choosePart(e.target.value);
byId('isolate').onclick=()=>{pauseStory();isolate(!isolated);};
byId('numbers').onchange=()=>dirty=true;
function setMode(m){showDetail('');isolate(false);mode=m;zoom=1;byId('overview').setAttribute('aria-pressed',String(m==='overview'));byId('process').setAttribute('aria-pressed',String(m==='process'));if(m==='process'&&outsideFocus.includes(current))select('head');dirty=true;}
byId('overview').onclick=()=>setMode('overview');function focusProcess(){
  setMode('process');
  if(study){yaw=.57;pitch=.32;}
  if(turning){yaw=-.35*mirror;pitch=.24;}
}
for(const b of document.querySelectorAll('[data-detail]'))b.onclick=()=>{
  const key=b.dataset.detail,wasActive=detail===key;
  focusProcess();if(wasActive)return;
  showDetail(key);yaw=(key==='cut'?-.54:key==='lever'?-.12:.64)*mirror;pitch=key==='lever'?.16:.28;
  select(key==='cut'||key==='lever'?'head':study?'carrier':'counter');
};
function setBore(enabled){
  boreView=enabled;document.querySelector('[data-bore]').setAttribute('aria-pressed',String(enabled));
  document.querySelector('.bore-note').hidden=!enabled;dirty=true;
}
document.querySelector('[data-bore]').onclick=()=>{
  if(!boreView&&!detail&&!isolated)document.querySelector('[data-detail="pickup"]').click();
  setBore(!boreView);
};
byId('process').onclick=focusProcess;byId('reset').onclick=()=>{setBore(false);setMode('overview');yaw=-.55*mirror;pitch=.4;zoom=1;spread=0;byId('explode').value='0';dirty=true;};byId('front').onclick=()=>{yaw=0;pitch=0;dirty=true;};byId('top').onclick=()=>{yaw=0;pitch=1.45;dirty=true;};byId('left').onclick=()=>{yaw-=.2;dirty=true;};byId('right').onclick=()=>{yaw+=.2;dirty=true;};function zoomBy(n){zoom=Math.max(.5,Math.min(3,zoom*n));dirty=true;}byId('zoomin').onclick=()=>zoomBy(1.15);byId('zoomout').onclick=()=>zoomBy(1/1.15);byId('explode').oninput=e=>{spread=Number(e.target.value);dirty=true;};byId('next').onclick=()=>choosePart(parts[(parts.findIndex(p=>p[0]===current)+1)%parts.length][0]);
byId('rotate').onclick=()=>{pauseStory();running=!running;byId('rotate').setAttribute('aria-pressed',String(running));byId('rotate').textContent=running?'회전 멈추기':'헤드 회전 보기';byId('motion-note').textContent=running?'헤드와 공구의 회전만 느리게 시연합니다. 실제 회전수·가공 주기·절단 동작을 재현하지 않습니다.':'회전 시연을 멈췄습니다. 소재의 축 방향 이송은 별도 운동입니다.';dirty=true;};
let drag=null;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.007;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag.y)*.007));drag.x=e.clientX;drag.y=e.clientY;dirty=true;});canvas.addEventListener('pointerup',e=>{if(!operator?.active&&drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<7){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=labels.find(p=>Math.hypot(x-p.x,y-p.y)<20);const owner=surface.owner[surface.indexAt(x,y)];if(hit)choosePart(hit.id);else if(owner)choosePart(parts[owner-1][0]);}drag=null;});canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY>0?.92:1.08);},{passive:false});canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;if(e.key==='ArrowUp')pitch=Math.min(1.45,pitch+.12);if(e.key==='ArrowDown')pitch=Math.max(-1.45,pitch-.12);if(['+','='].includes(e.key))zoomBy(1.1);if(e.key==='-')zoomBy(.9);dirty=true;});
byId('export').onclick=()=>{let offset=1,text='# '+modelKey.toUpperCase()+' functional study model. Arbitrary units. Not measured CAD.\n# Unexploded static geometry. Import with Y forward/up conversion as appropriate.\n';for(const o of objects){if((inlet&&!inlet.allows(o.name))||o.name.startsWith('op_')||o.name==='following_stock'||(o.wireSurface&&!turning.visible(o,storyState)))continue;text+=`o ${o.id}_${o.name}\n`;for(const p of o.vertices){const v=o.profile||o.wireSurface||o.name.startsWith('ard_')?transformed(p,o,true):p;text+=`v ${v[0]} ${-v[2]} ${v[1]}\n`;}for(const f of o.faces)text+='f '+f.map(i=>i+offset).join(' ')+'\n';offset+=o.vertices.length;}const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download=modelKey+'-functional-study.obj';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);byId('status').textContent='OBJ를 저장했습니다. Blender에서 Wavefront OBJ로 가져오세요. Z축이 위이며 단위는 임의입니다.';};
new ResizeObserver(()=>{const r=canvas.getBoundingClientRect();width=r.width;height=r.height;const dpr=Math.min(Math.max(1.35,devicePixelRatio||1),2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);dirty=true;}).observe(canvas);
document.addEventListener('visibilitychange',()=>lastTime=0);
function pauseStory(){storyPlaying=false;byId('play').textContent='전체 흐름 재생';byId('play').setAttribute('aria-pressed','false');}
function stopHead(){running=false;byId('rotate').textContent='헤드 회전 보기';byId('rotate').setAttribute('aria-pressed','false');}
function seek(t){if(isolated)isolate(false);lastStage=-1;pauseStory();stopHead();spread=0;byId('explode').value='0';storyTime=t;updateStory();}
function updateStory(){
storyState=cycle.at(storyTime);if(!operator?.active)spin=storyState.headAngle;const state=storyState;
let step=cycle.stages[state.stage];
if(state.stage===1&&inlet){
  const straight=parts.find(p=>p[0]==='straight');
  step={name:inlet.rotary?'회전식 교정':'교정 · 현장 입구',part:'straight',text:straight[2],observe:straight[3]};
}
byId('timeline').value=String(storyTime);byId('progress-text').textContent=`${Math.round(storyTime/stageCount*100)}%`;
if(lastStage!==state.stage){lastStage=state.stage;
byId('camera-step').textContent=`공정 ${state.stage+1} / ${stageCount} · ${step.name}`;
byId('previous-stage').disabled=state.stage===0;
byId('next-stage').disabled=state.stage===stageCount-1;
byId('stage-title').textContent=`${state.stage+1} / ${stageCount} · ${step.name}`;byId('stage-text').textContent=step.text;byId('stage-observe').textContent=step.observe;document.querySelectorAll('#stage-buttons button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.stage)));if(!operator?.active){if(mode==='process' && outsideFocus.includes(step.part))setMode('overview');select(step.part);}}
byId('feed-state').textContent=state.stage===2||state.ejection>0?'소재: 직선 이송':'소재: 회전 없음';
byId('grip-state').textContent=state.grip>.98?'콜릿: 파지':state.grip>.01?'콜릿: 개폐 중':'콜릿: 열림';
byId('part-state').textContent=state.separated?'부품: 소재에서 분리됨':'부품: 소재와 연결됨';
byId('motion-note').textContent='학습용 흐름 · 금색 소재는 축 둘레로 돌지 않습니다. 밝은 점은 경로를 따라가는 흐름 표식입니다.';
if(study) study.drawSection(state); else if(demo) drawBarSection(state); else drawSection(state);
dirty=true;
}
cycle.stages.forEach((step,i)=>{const b=document.createElement('button');b.textContent=`${i+1}. ${step.name}`;b.onclick=()=>seek(i+.001);byId('stage-buttons').append(b);});
byId('play').onclick=()=>{if(storyPlaying){pauseStory();return;}if(isolated)isolate(false);if(mode==='process'&&storyTime<1)setMode('overview');lastStage=-1;stopHead();spread=0;byId('explode').value='0';if(storyTime>=stageCount)storyTime=0;storyPlaying=true;byId('play').textContent='흐름 일시정지';byId('play').setAttribute('aria-pressed','true');};
byId('previous-stage').onclick=()=>seek(Math.max(0,storyState.stage-1)+.001);
byId('next-stage').onclick=()=>seek(Math.min(stageCount-1,storyState.stage+1)+.001);
byId('restart').onclick=()=>seek(0);
byId('timeline').oninput=e=>seek(Number(e.target.value));
byId('speed').onchange=e=>storySpeed=Number(e.target.value);
const oldExplode=byId('explode').oninput;byId('explode').oninput=e=>{pauseStory();oldExplode(e);};
function drawSection(s){
const x=242+s.shift*80,y=130+s.drop*80,len=s.advance*116,r=s.radius*100;
const noseGap=22-s.grip*12;const tipY=130-s.tool*100;
const neck=s.neck*100;const chip=s.cutting?Array.from({length:7},(_,i)=>{const a=(s.u*3+i*.17)%1;return `<rect x="${252+60*a}" y="${145+60*a}" width="5" height="3" fill="#b9cbcd" transform="rotate(${i*30} ${252+60*a} ${145+60*a})"/>`;}).join(''):'';
byId('cut-scene').innerHTML=`
<line x1="24" y1="130" x2="680" y2="130" stroke="#5a737e" stroke-dasharray="6 5"/>
<rect x="30" y="117" width="207" height="26" fill="#d9b56a"/>
<rect x="145" y="96" width="62" height="19" fill="#91a9ae"/><rect x="145" y="145" width="62" height="19" fill="#91a9ae"/>
${neck>.05&&s.stage>=2?`<rect x="237" y="${130-neck}" width="7" height="${neck*2}" fill="#d9b56a"/>`:''}
${len>0?`<rect x="${x}" y="${y-r}" width="${len}" height="${r*2}" rx="2" fill="#e4c47f" stroke="#ffdf98"/>`:''}
${s.ejection>0?`<rect x="237" y="117" width="${5+s.shift*80}" height="26" fill="#be9a52"/>`:''}
<rect x="350" y="78" width="123" height="27" rx="5" fill="#4f7b68"/>
<rect x="350" y="155" width="123" height="27" rx="5" fill="#4f7b68"/>
<rect x="350" y="${130-noseGap-15}" width="22" height="15" fill="${s.grip>.98?'#c7e8a0':'#88bca7'}"/>
<rect x="350" y="${130+noseGap}" width="22" height="15" fill="${s.grip>.98?'#c7e8a0':'#88bca7'}"/>
<path d="M 231 ${tipY-28} H 253 V ${tipY-8} L 242 ${tipY} L 231 ${tipY-8} Z" fill="#ed9977"/>
<path d="M 231 180 H 253 V 166 L 242 158 L 231 166 Z" fill="#ed9977" opacity=".5"/>
<path d="M 495 190 V 214 H 671 V 190" fill="#334d58" stroke="#a6b9bc" stroke-width="4"/>
${chip}<text x="30" y="35" class="legend-name">소재</text>
<text x="145" y="66" class="legend-name">가이드</text><text x="220" y="35" class="legend-name">공구</text><text x="355" y="50" class="legend-name">카운터 콜릿</text><text x="540" y="240" class="legend-name">부품 받이</text>
<text x="30" y="236" class="legend-name">${s.separated?'절단 완료 → 다음 소재가 밀어냄':'소재는 회전하지 않음 →'}</text>`;
// All inserted values are local deterministic numbers and fixed Korean strings.

}
// Axial section of the same demo state: bar outline, the two tool tips and the collet segments.
function drawBarSection(s){
const g=bar.geo,X=x=>30+(x+.6)*155,R=170,Y=r=>130-r*R,f=n=>n.toFixed(1);
const {pin,stock}=bar.rings();
const outline=(mus,onPin)=>{
  const top=mus.map(mu=>[X(Math.max(-1,bar.place(mu,s,onPin))),bar.radius(mu,s),onPin?s.drop*R:0]);
  return top.map(([x,r,d])=>f(x)+','+f(130-r*R+d)).concat(top.reverse().map(([x,r,d])=>f(x)+','+f(130+r*R+d))).join(' ');
};
const removed=[];
if(s.turn){for(const mu of pin){const r=bar.radius(mu,s);if(r<g.r0-1e-4)removed.push([X(bar.place(mu,s,true)),r]);}}
const ghost=removed.length?`<path d="M${f(removed[0][0])} ${f(Y(g.r0))}H${f(removed.at(-1)[0])}M${f(removed[0][0])} ${f(260-Y(g.r0))}H${f(removed.at(-1)[0])}" stroke="#ffcf8a" stroke-dasharray="4 3"/>`:'';
const tool=(outline,sign,tip,color)=>'<polygon fill="'+color+'" points="'+outline.map(([a,q])=>f(X(g.plane+a))+','+f(130-sign*(tip+q)*R)).join(' ')+'"/>';
const open=(1-s.grip)*g.jawOpen*R,jx=X(g.jawMouth),jw=g.jawLength*155;
const jaw=sign=>`<rect x="${f(jx)}" y="${f(sign>0?Y(g.r0)-open-34:130+g.r0*R+open)}" width="${f(jw)}" height="34" fill="${s.grip>.98?'#9ee0b4':'#88bca7'}"/>`;
byId('cut-scene').innerHTML=`
<line x1="24" y1="130" x2="696" y2="130" stroke="#5a737e" stroke-dasharray="6 5"/>
<rect x="${f(X(-1.15))}" y="${f(Y(.3))}" width="${f(.7*155)}" height="${f((.3-g.guideBore)*R)}" fill="#91a9ae"/><rect x="${f(X(-1.15))}" y="${f(130+g.guideBore*R)}" width="${f(.7*155)}" height="${f((.3-g.guideBore)*R)}" fill="#91a9ae"/>
<polygon points="${outline(stock,false)}" fill="#c99b4f"/><polygon points="${outline(pin,true)}" fill="#ecc57a" stroke="#ffdf98" stroke-width=".8"/>${ghost}
<rect x="${f(jx+jw)}" y="${f(Y(.5))}" width="${f(1.15*155)}" height="${f((.5-.15)*R)}" fill="#4f7b68"/><rect x="${f(jx+jw)}" y="${f(130+.15*R)}" width="${f(1.15*155)}" height="${f((.5-.15)*R)}" fill="#4f7b68"/>
${jaw(1)}${jaw(-1)}
${tool(g.turningTool,1,s.turnTip,'#ed9977')}${tool(g.partingBlade,-1,s.partTip,'#a99cf0')}
<path d="M 495 236 V 252 H 671 V 236" fill="none" stroke="#a6b9bc" stroke-width="4"/>
<text x="30" y="35" class="legend-name">소재</text><text x="${f(X(-1.1))}" y="66" class="legend-name">가이드</text>
<text x="${f(X(g.plane)-40)}" y="28" class="legend-name">외경 바이트</text><text x="${f(X(g.plane)-30)}" y="250" class="legend-name">절단 날</text>
<text x="${f(jx)}" y="${f(Y(.5)-10)}" class="legend-name">카운터 콜릿</text><text x="560" y="226" class="legend-name">부품 받이</text>
<text x="30" y="236" class="legend-name">${s.separated?'절단 완료 · 핀은 콜릿 쪽':'소재는 회전하지 않음 →'}</text>`;
// All inserted values are local deterministic numbers and fixed Korean strings.
}
function drawFlowMarkers(){
if(!turning&&(storyState.stage<=2||storyState.ejection>0)){const travel=storyState.stage<2?storyTime*1.7:storyState.feedTravel;for(let i=0;i<8;i++){const x=-7.8+((i*1.08+travel)%8.6),p=project([x,4,wireRadius+.02]);if(surface.depth[surface.indexAt(p[0],p[1])]>p[2]+.03)continue;ctx.beginPath();ctx.arc(p[0],p[1],3.2,0,Math.PI*2);ctx.fillStyle='#fff0bd';ctx.fill();}}
if(storyState.cutting){for(let i=0;i<6;i++){const a=(storyState.u*2+i*.16)%1,p=project([1.4+a*.6,3.8-a*.6,.35+a*.8]);if(surface.depth[surface.indexAt(p[0],p[1])]>p[2]+.03)continue;ctx.fillStyle='#d8e3dc';ctx.fillRect(p[0],p[1],4,2);}}
}
if(byId('cam-angle')) byId('cam-angle').oninput=e=>{const deg=Number(e.target.value),a=deg*Math.PI/180,cy=120-18*Math.cos(a);byId('cam-disc').setAttribute('cx',String(90+18*Math.sin(a)));byId('cam-disc').setAttribute('cy',String(cy));byId('cam-follower').setAttribute('transform',`translate(0 ${cy-40-65})`);byId('cam-value').textContent=`${deg}°`;};
byId('cam-angle')?.dispatchEvent(new Event('input'));
let studio;
function tick(t){const dt=lastTime?Math.min((t-lastTime)/1000,.1):0;lastTime=t;
if(operator?.active&&!document.hidden){operator.tick(dt);spin=(spin+dt*1.65)%(2*Math.PI);dirty=true;}
if(storyPlaying&&!document.hidden){const end=studio?.endTime??stageCount;storyTime=Math.min(end,storyTime+dt*storySpeed/5);updateStory();if(storyTime>=end){if(!studio?.endTime&&byId('repeat').checked){storyTime=0;updateStory();}else pauseStory();}}
if(inlet?.tick(document.hidden?0:dt,storyState))dirty=true;
if(running&&!document.hidden){spin+=dt*.7;dirty=true;}if(dirty){draw();dirty=false;}studio?.frame(storyState,spin,dt,storyPlaying);frame=requestAnimationFrame(tick);}
byId('timeline').max=String(stageCount);
if(practice){
  focusProcess();
  practice.startPractice({
    render(pose){storyState=pose;spin=pose.headAngle;dirty=true;},
    selectPart(id){if(isolated)isolate(false);select(id);},
  });
}else if(study){
  const initial=study.initUI(()=>storyState.stage,()=>{focusProcess();seek(4);byId('play').click();});
  storyTime=initial;
}
if(!practice){select(current);updateStory();}
if(!study && !practice && initialView==='head'){
  const lever=new URLSearchParams(location.search).get('detail')==='lever';
  document.querySelector(lever?'[data-detail="lever"]':'[data-detail="cut"]').click();
  byId('rotate').closest('details').open=true;
}
if(fieldInlet){
  byId('intro').textContent='현장 사진에서 보이는 선재 입구를 확대한 모형입니다. 전체 배치에서 입구 다음에 이어지는 이송·가공부는 기존 학습 모형으로 표시합니다.';
  byId('inlet-link').textContent='D2 공통 구조 보기 →';
  byId('inlet-link').href='index.html';
  seek(1);
  isolate(true);
  yaw=-.12*mirror; pitch=.61;
}
const studioLink=byId('studio-link');
if(studioLink){
  const url=new URL(location.href);
  if(study){url.searchParams.delete('mode');url.searchParams.delete('step');url.searchParams.delete('pin');}
  url.searchParams.set('view','studio');studioLink.href=url.href;
  const drillLink=byId('drill-link');
  if(drillLink){const drill=new URL(url);drill.searchParams.set('view','drill');drillLink.href=drill.href;}
  const drillView=study&&!practice&&initialView==='drill';
  if(drillView||initialView==='studio'&&!(study&&practice)){
    const loadStudio=drillView?import('../d5/drill-studio.js'):import('./studio.js');
    loadStudio.then(async module=>{
      studio=await module.mountStudio({objects,cycle,turning,study,transformed,mirror,seek,play:()=>byId('play').click()});
    }).catch(()=>{
      const link=drillView?drillLink:studioLink;
      link.textContent='3D 다중 화면을 열 수 없어 기본 탐색기를 표시합니다.';
      if(study){link.href='#cut-title';seek(5.61);}
    });
  }
}
if(demo&&(!initialView||initialView==='operate')&&byId('operate')){
  let previous;
  operator=mountOperator({
    canvas,cycle,project,tube,rod,ball,box,mesh,
    pick:(x,y)=>surface.owner?.[surface.indexAt(x,y)],
    enter(){
      previous={storyTime,yaw,pitch,zoom,mode,current,isolated,detail,boreView,spread};
      pauseStory();stopHead();setMode('overview');spread=0;byId('explode').value='0';labels=[];
    },
    camera(camera,cut){
      yaw=camera.yaw;pitch=camera.pitch;zoom=1;setBore(cut);dirty=true;
    },
    pose(t){if(t!==storyTime){storyTime=t;updateStory();}else dirty=true;},
    leave(){
      setMode(previous.mode);showDetail(previous.detail);setBore(previous.boreView);select(previous.current);
      isolate(previous.isolated);yaw=previous.yaw;pitch=previous.pitch;zoom=previous.zoom;spread=previous.spread;
      byId('explode').value=String(spread);lastStage=-1;storyTime=previous.storyTime;updateStory();select(previous.current);
    },
  });
  inlet=mountStraightener({
    tube,box,arcShell,rod,parts,
    redraw(){dirty=true;},
    changed(){
      const index=parts.findIndex(p=>p[0]==='straight');
      byId('part-picker').options[index].text=parts[index][1];
      if(storyState.stage===1){lastStage=-1;updateStory();}
      if(current==='straight')select(current);
      dirty=true;
    },
    focus(){
      if(operator.active){operator.focus('inlet');return;}
      setMode('overview');select('straight');isolate(true);yaw=.14;pitch=.22;
    },
  });
  if(initialView==='operate')operator.enter();
  const rotor=new URLSearchParams(location.search).get('inlet')==='rotor';
  inlet.choose(rotor?'rotor':'field');
  if(rotor&&operator.active)operator.focus('inlet');
}
frame=requestAnimationFrame(tick);window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
window.addEventListener('pageshow',event=>{if(event.persisted){lastTime=0;dirty=true;frame=requestAnimationFrame(tick);}});
})();
