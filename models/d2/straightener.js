// D2L01, 07 and 08. The available length on the explorer's bed is schematic.
const fieldParts=new Set(['inlet_base','upright_roller_mount','flat_roller_mount','upright_bank_roller','flat_bank_roller']);
const steel='#b0c4ca',dark='#344e59',brass='#e7b05a',green='#81b8a3';
const axis=-4.29;
const ramp=(x,start,end)=>Math.min(1,Math.max(0,(x-start)/(end-start)));

function build({tube,box,arcShell,rod}) {
  const ring=(name,x,len,r,bore,color)=>tube('straight',name,[x,4,0],len,r,bore,color);
  box('straight','ard_bed',[-4.36,3.19,0],[1.68,.25,1.25],dark);
  for(const z of [-.37,.37])box('straight','ard_rail',[-4.36,3.35,z],[1.58,.08,.12],steel);
  box('straight','ard_slide',[axis,3.45,0],[1.19,.12,.90],green);
  for(const x of [axis-.53,axis+.53]){
    box('straight','ard_slide',[x,3.59,0],[.105,.23,.52],green);
    ring('ard_slide',x,.10,.425,.317,green);
    ring('ard_rotor',x,.12,.31,.16,steel);
  }
  for(const sign of [-1,1]){
    box('straight','ard_rotor',[axis,4+sign*.254,0],[1.02,.087,.24],steel);
    for(let i=0;i<9;i++)tube('straight','ard_rotor',[axis+.10*(i-4),4+sign*.254,.123],.016,.022,.008,dark,'z',10);
  }
  // Four through-bored supports rotate with the cage. The middle shoe is open below.
  for(const [i,offset] of [-.39,-.20,.20,.39].entries()){
    const x=axis+offset,sign=i%2?-1:1;
    ring('ard_rotor',x,.075,.104,.058,steel);
    box('straight','ard_rotor',[x,4+sign*.158,0],[.085,.14,.10],green);
    tube('straight','ard_rotor',[x,4+sign*.14,.062],.032,.032,.011,dark,'z',12);
  }
  arcShell('straight','ard_shoe',[axis-.05,axis+.05],[4,0],.116,.052,0,Math.PI,brass,16);
  box('straight','ard_shoe',[axis,4.18,0],[.10,.16,.085],brass);
  tube('straight','ard_rotor',[axis,4.254,.14],.062,.065,.021,brass,'z');
  ring('ard_bush',-3.625,.092,.146,.058,steel);
  for(const sign of [-1,1])box('straight',sign>0?'ard_upper':'ard_lower',[-3.435,4+sign*.10,0],[.058,.1,.14],brass);
  // The motor is behind the slide. The broad pulley spans the model stroke.
  tube('straight','ard_motor',[-4.45,4,-.96],.94,.29,.01,dark);
  tube('straight','ard_motor',[-5.016,4,-.96],.19,.25,.01,steel);
  ring('ard_pulley',-4.99,.22,.25,.08,dark);
  ring('ard_rotor',axis-.626,.20,.12,.063,steel);
  for(const sign of [-1,1])rod('straight','ard_belt',[-5,4+sign*.25,0],[-5,4+sign*.25,-.96],.026,brass);
  arcShell('straight','ard_cover',[-5.13,-3.68],[4,0],.51,.479,0,Math.PI,'#65897d',30);
}

export function mountStraightener(api) {
  build(api);
  const bar=document.createElement('div');
  bar.className='inlet-switch';
  bar.innerHTML=`<label>선재 입구 <select aria-label="선재 입구 구성"><option value="field">현장 사진 · 롤러 두 열</option><option value="rotor">MasterTask · 회전식 교정기</option></select></label>
    <button type="button">입구 확대</button><button type="button" hidden>덮개 닫기</button>
    <button type="button" hidden>로터 돌리기</button><button type="button" hidden>조 정면 보기</button><span></span>`;
  document.querySelector('.camera-head').after(bar);
  const picker=bar.querySelector('select'),note=bar.querySelector('span');
  const [focus,cover,run,align]=bar.querySelectorAll('button');
  let rotary=false,closed=false,motor=false,phase=0,travel=0,hold=0;
  const original=api.parts.find(p=>p[0]==='straight');
  const field=original.slice();
  const rotor=['straight','회전식 직선 교정기','선재 둘레로 로터와 네 고정 조가 함께 회전합니다. 중앙의 과굴곡 조가 소재에 굽힘을 줍니다.',
    '소재를 잡고 슬라이드가 릴 쪽으로 후진한 뒤, 물림을 풀고 복귀합니다.',
    '조의 위치와 행정, 구동비는 학습용 예시입니다. 선재의 굽힘량은 생략했습니다.','MasterTask D2L01·07·08, D2 부품표 2~3쪽'];
  function setMotor(on){
    motor=on;
    run.textContent=on?'로터 멈추기':'로터 돌리기';
    run.setAttribute('aria-pressed',String(on));
    api.redraw();
  }
  function choose(value){
    rotary=value==='rotor';picker.value=value;
    original.splice(0,original.length,...(rotary?rotor:field));
    cover.hidden=run.hidden=align.hidden=!rotary;
    phase=0;closed=false;cover.textContent='덮개 닫기';
    setMotor(false);
    note.textContent=rotary?'':'현장 사진에 보이는 두 열입니다. 전체 교정 방식은 확인이 필요합니다.';
    api.changed();
  }
  picker.onchange=()=>{choose(picker.value);api.focus();};
  focus.onclick=api.focus;
  run.onclick=()=>setMotor(!motor);
  align.onclick=()=>{
    phase=0;closed=false;cover.textContent='덮개 닫기';
    setMotor(false);api.focus();
  };
  cover.onclick=()=>{closed=!closed;cover.textContent=closed?'덮개 열기':'덮개 닫기';api.redraw();};
  return {
    choose,get rotary(){return rotary;},
    allows(name){
      if(fieldParts.has(name))return !rotary;
      if(name.startsWith('ard_'))return rotary&&(name!=='ard_cover'||closed);
      return true;
    },
    tick(dt,s){
      if(!rotary)return false;
      if(motor)phase=(phase+dt*2.2)%(Math.PI*2);
      // The clamp closes before the return stroke and releases before recovery.
      // Use the no-feed interval of the existing teaching cycle.
      const t=s.stage===1?s.u:(s.t-4)/2;
      hold=ramp(t,0,.1)-ramp(t,.53,.63);
      travel=ramp(t,.12,.52)-ramp(t,.65,.98);
      const status=t>=.12&&t<.52?'소재 고정 · 슬라이드 후진':hold>0?'출구 조 물림·해제':travel>0?'물림 해제 · 슬라이드 복귀':'출구 조 열림';
      if(note.textContent!==status)note.textContent=status;
      return motor;
    },
    transform([x,y,z],name){
      if(name==='ard_upper'||name==='ard_lower')y+=Math.sign(y-4)*.078*(1-hold);
      if(name==='ard_slide'||name==='ard_rotor'||name==='ard_shoe')x-=.137*travel;
      if(name==='ard_shoe')y+=.028*(1-hold);
      if(name==='ard_rotor'||name==='ard_shoe'){
        const a=y-4,c=Math.cos(phase),s=Math.sin(phase);
        return [x,4+a*c-z*s,a*s+z*c];
      }
      return [x,y,z];
    },
  };
}
