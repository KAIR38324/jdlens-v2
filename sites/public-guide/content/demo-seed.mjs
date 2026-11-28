export const REFERENCE='2026-10-29T12:00:00.000Z';
const day=86400000;
const date=offset=>new Date(Date.parse(REFERENCE)+offset*day).toISOString();
export function createDemoSeed(){
 const companies=['星序智能','青禾云图','澄川科技','栖木软件','见山数字','远帆协作','知行云端','白鲸数据','拾光设计','鹿鸣科技','序川工业','墨池网络','晨屿教育','禾谷零售','云岚机器人','松间产品','原点低碳','西窗生活','向北系统','溪桥供应链'];
 const roles=['产品经理','B端产品经理','AI产品经理','平台产品经理','商业化产品经理','数据产品经理'];
 const sources=['招聘平台','公司官网','员工内推','校园招聘','招聘会'];
 const statuses=[...Array(5).fill('saved'),...Array(18).fill('applied'),...Array(9).fill('assessment'),...Array(14).fill('interview'),...Array(4).fill('offer'),...Array(8).fill('rejected'),...Array(2).fill('withdrawn')];
 return statuses.map((status,i)=>{
  const age=status==='saved'||status==='applied'?1+i*7%63:status==='assessment'?5+i*11%64:status==='interview'?8+i*5%70:12+i*9%65;
  const applied=date(-age),created=date(-age-2);
  const events=[{type:'created',status:'saved',at:created,note:'建立岗位记录，保存职位要求与来源。'}];
  const change=(s,offset,note)=>events.push({type:'status_changed',status:s,at:new Date(Date.parse(applied)+offset*day).toISOString(),note});
  if(status!=='saved')change('applied',0,'已投递定向简历，记录本次投递版本。');
  if(['assessment','interview','offer'].includes(status)||status==='rejected'&&i%3!==0)change('assessment',2,'收到测评邀请，已完成准备清单。');
  if(['interview','offer'].includes(status)||status==='rejected'&&i%2===0){change('interview',5,'进入业务面试，准备项目复盘与岗位问题。');events.push({type:'interview',status:null,at:new Date(Date.parse(applied)+6*day).toISOString(),note:'完成一轮业务面试，记录回答与待补充材料。'});}
  if(status==='offer')change('offer',9,'收到Offer，待核对岗位职责和录用条件。');
  if(status==='rejected')change('rejected',10,'收到本轮结果，保留记录并整理复盘。');
  if(status==='withdrawn')change('withdrawn',7,'个人计划调整，主动撤回本次投递。');
  const ongoing=['applied','assessment','interview'].includes(status);
  const nextTitle=status==='interview'?'业务二面 · 项目复盘':status==='assessment'?'完成在线测评':'跟进简历进展';
  return {id:'demo-'+String(i+1).padStart(3,'0'),company:companies[i%companies.length],role:roles[(i+Math.floor(i/20))%roles.length],city:['上海','杭州','深圳','北京','郑州'][i%5],source:sources[(i*3+Math.floor(i/5))%5],priority:['高','中','中','低'][i%4],resume:['产品经理_通用版','B端产品_项目强化版','AI产品_定向版'][i%3],salary:[18+i%6,25+i%7].join('–')+'K / 月',status,appliedAt:status==='saved'?null:applied,createdAt:created,events,next:ongoing?{at:date((i%8)-2),title:nextTitle}:null,tags:[['SaaS','协同工具'],['AI应用','工作流'],['供应链','业务中台'],['数据分析','增长'],['平台产品','数字化']][i%5],description:'本岗位为虚构演示：负责用户需求调研、流程设计与产品迭代，协同设计和研发推进交付，以业务指标与用户反馈验证效果。',note:i%2?'下一次沟通重点：结合最近一个项目说明需求取舍、关键指标与复盘。':'简历已突出业务调研、跨团队协作与落地结果，面试前回看职位要求。'};
 });
}
