import {axis,ball,box,dimension,disc,group,metal,pointArrow,profile,ring,rod,smooth} from './lesson-geometry.js';

export function firstPart({world,tag}) {
  const cutX=-.24,kerf=.08,inlet=-2.75;
  const collet=ring(world,[1.77,0,0],.76,.59,.36,metal.steel,true);
  const guide=ring(world,[-1.09,0,0],.84,.47,.135,metal.guide,true);
  box(guide,[0,-.78,-.06],[.8,.62,.86],metal.base);
  box(collet,[0,-.82,-.06],[.8,.57,.65],metal.base);
  const jaws=[-1,1].map(sign=>box(world,[1.77,sign*.43,-.015],[.47,.22,.24],metal.contact));
  const pin=group(world);
  profile(pin,[0,0,0],[[0,0],[0,.119],[1.66,.119],[1.66,.24],[2.45,.24],[2.45,0]],metal.wire);
  const continuous=rod(world,[0,0,0],[1,0,0],.119,metal.wire);
  const neck=rod(world,[cutX-kerf,0,0],[cutX,0,0],.119,metal.wire);
  const cutter=disc(world,[cutX-kerf/2,-.55,0],[[0,0],[.038,-.2],[.038,-.54],[-.038,-.54],[-.038,-.2]],.23,metal.point);
  const partMark=ball(pin,[2.07,.253,.04],.046,metal.point);
  tag('부시·선재',[-1.1,.54,0]);tag('콜릿 파지부',[1.77,.65,0]);tag('가상 핀',[1.04,.28,.05],pin);
  const seam=axis(world,[cutX-kerf/2,-.65,.03],[cutX-kerf/2,.62,.03]);
  return {title:'초품 시가공과 콜릿 확인',note:'가상 핀의 파지 위치와 동작 순서를 확인하는 모의 시가공입니다.',span:6.18,control:'시가공 진행',options:['파지부 정렬','파지부 어긋남'],initial:.28,
    pose(t,mode){
      const landing=mode?-1.0:cutX,travel=smooth(t/.45),grip=smooth((t-.45)/.18);
      const cut=mode?0:smooth((t-.64)/.18),separated=cut>=1,release=smooth((t-.83)/.08),out=smooth((t-.91)/.09);
      for(const [i,jaw] of jaws.entries())jaw.position.y=(i===0?-1:1)*(.43-.08*grip*(1-release));
      const fed=-1.48+(1.48+landing)*travel,stockEnd=fed-(cut>0?kerf:0);
      pin.position.x=fed+(mode?0:.35*out);
      pin.position.y=mode?0:-.29*out;
      continuous.position.x=(stockEnd+inlet)/2;continuous.scale.y=stockEnd-inlet;
      neck.visible=cut>0&&!separated;neck.scale.set(1-cut,1,1-cut);
      cutter.position.y=-.66+.66*cut*(1-release);partMark.visible=travel>.75;
      seam.visible=t>.52&&!mode;
      if(t<.45)return '핀에 해당하는 선재 끝이 콜릿으로 접근합니다.';
      if(mode)return '핀의 파지부가 콜릿에 닿지 않았습니다. 이 모의 시가공은 절단을 보류합니다.';
      if(t<.64)return '콜릿이 핀의 파지부를 잡습니다. 절단 날은 아직 떨어져 있습니다.';
      return separated?(out>0?'파지가 풀리고 분리된 초품을 확인합니다.':'핀을 잡은 채 절단을 마쳤습니다.'):'콜릿이 핀을 지지하는 동안 절단 날이 진입합니다.';
    }};
}

export function inspectPart({world,tag}) {
  const end=-2.0,shoulder=.56,nose=1.96,r=.30;
  profile(world,[0,0,0],[[end,0],[end,.26],[end+.07,r],[shoulder,r],[shoulder,.43],[nose-.07,.43],[nose,.37],[nose,0]],metal.wire);
  const defect=profile(world,[end,0,0],[[-.18,0],[-.13,.049],[0,.074],[0,0]],metal.point);
  const caliper=group(world),beam=box(caliper,[0,.83,-.15],[5.04,.16,.20],metal.guide);
  const jaws=[-1,1].map(sign=>{
    const jaw=group(caliper);
    box(jaw,[sign*.078,.48,.01],[.156,.79,.31],metal.steel);
    box(jaw,[sign*.069,.037,.01],[.138,.16,.30],metal.steel);
    return jaw;
  });
  const measure=dimension(world,[end,-.6,.25],[nose,-.6,.25]);
  const mark=ball(world,[end-.16,0,.054],.057,metal.point);
  tag('단차',[shoulder,.53,.02]);tag('중심 돌기',[-.17,.16,.05],defect);
  const mm=3;
  return {title:'가상 초품을 3D로 측정하기',note:'가상 치수입니다. 턱이 닿는 두 면과 재는 방향을 먼저 확인하세요.',view:[.13,.3,1],span:5.9,control:'측정 턱 접근',options:['전체 길이','단차 길이','외경','절단면 돌기'],initial:.29,
    pose(t,mode){
      const flaw=mode===3,radial=mode===2,left=radial?-r:end,right=radial?r:mode===1?shoulder:nose;
      const gap=.62*(1-t),reading=(right-left+2*gap)*mm;
      caliper.visible=measure.visible=!flaw;defect.visible=mark.visible=flaw;
      caliper.rotation.z=radial?Math.PI/2:0;caliper.position.set(radial?-1.02:0,0,0);
      beam.position.x=(left+right)/2;
      jaws[0].position.x=left-gap;jaws[1].position.x=right+gap;
      if(radial)pointArrow(measure,[-1.06,-r,.28],[-1.06,r,.28]);
      else pointArrow(measure,[left,-.57,.24],[right,-.57,.24]);
      if(flaw)return '절단 끝면의 가운데에서 튀어나온 돌기입니다. 바깥 모서리의 버와 위치가 다릅니다.';
      return `가상 눈금 ${reading.toFixed(2)} mm · ${t>.995?'두 턱이 닿았습니다.': '두 턱이 아직 측정면에 닿지 않았습니다.'}`;
    }};
}
