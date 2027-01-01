type Request = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type Response = { setHeader(name: string, value: string): void; status(code: number): Response; json(value: unknown): void };
import { adminServices, requireUser } from './_lib/admin.js';

type HistoryItem = { title: string; score: number; total: number; weak: string[]; date: string; topicStats: { topic: string; attempted: number; correct: number }[] };
const text = (v: unknown, max = 100) => typeof v === 'string' ? v.trim().slice(0, max) : '';
function cleanHistory(value: unknown): HistoryItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-40).flatMap((item: any) => {
    if (!item || typeof item !== 'object') return [];
    const total = Number(item.total), score = Number(item.score);
    if (!Number.isInteger(total) || total <= 0 || total > 500 || !Number.isFinite(score)) return [];
    const weak = Array.isArray(item.weak) ? item.weak.slice(0,12).map((v: unknown) => text(v)).filter(Boolean) : [];
    const topicStats = Array.isArray(item.topicStats) ? item.topicStats.slice(0,30).flatMap((stat: any) => {
      const topic = text(stat?.topic), attempted = Math.max(0,Math.min(500,Math.trunc(Number(stat?.attempted)||0))), correct = Math.max(0,Math.min(attempted,Math.trunc(Number(stat?.correct)||0)));
      return topic && attempted ? [{topic,attempted,correct}] : [];
    }) : [];
    return [{title:text(item.title)||'Course',score:Math.max(0,Math.min(total,Math.trunc(score))),total,weak,date:text(item.date,40),topicStats}];
  });
}
function analyse(history: HistoryItem[], reviewQueue: any[]) {
  if (!history.length) return {hasData:false,message:'Complete a course exam or mock exam first. Gandalf will use your results to identify patterns rather than guess your weak areas.',overallPercent:null,attempts:0,trend:'not enough data',strengths:[],weakTopics:[],topicMastery:[],plan:[{day:'Today',focus:'Complete your first course exam',duration:'15–25 min'},{day:'Next session',focus:'Review the questions you missed',duration:'10–15 min'}],recommendations:[]};
  const totalScore=history.reduce((n,x)=>n+x.score,0), totalQuestions=history.reduce((n,x)=>n+x.total,0), percent=Math.round(100*totalScore/totalQuestions);
  const weakCounts=new Map<string,number>();
  for (const item of history) for (const topic of item.weak) weakCounts.set(topic,(weakCounts.get(topic)||0)+1);
  const totals=new Map<string,{attempted:number;correct:number;sessions:number;first:number;last:number}>();
  for (const item of history) for (const stat of item.topicStats) {
    const bucket=totals.get(stat.topic)||{attempted:0,correct:0,sessions:0,first:stat.correct/stat.attempted,last:0};
    bucket.attempted+=stat.attempted;bucket.correct+=stat.correct;bucket.sessions++;bucket.last=stat.correct/stat.attempted;totals.set(stat.topic,bucket);
  }
  const topicMastery=[...totals.entries()].map(([topic,b])=>{const accuracy=Math.round(100*b.correct/b.attempted);return {topic,accuracy,attempted:b.attempted,sessions:b.sessions,change:Math.round(100*(b.last-b.first)),level:accuracy>=85&&b.sessions>=2?'mastered':accuracy>=75?'strong':accuracy>=55?'developing':'needs work'};}).sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted);
  const weakTopics=[...weakCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([topic,misses])=>({topic,misses,priority:misses>=3?'high':'medium'}));
  const strengths:string[]=[];if(percent>=80)strengths.push('Strong overall accuracy');if(history.length>=2&&history.at(-1)!.score/history.at(-1)!.total>history[0].score/history[0].total)strengths.push('Your latest result improved');if(!weakTopics.length&&percent>=70)strengths.push('No recurring weak topics recorded');if(!strengths.length)strengths.push('You have a useful baseline to improve from');
  const trend=history.length<2?'one attempt recorded':history.at(-1)!.score/history.at(-1)!.total>history[0].score/history[0].total+0.03?'improving':history.at(-1)!.score/history.at(-1)!.total<history[0].score/history[0].total-0.03?'declining':'steady';
  const ranked:{priority:number;topic:string;reason:string}[]=[];
  for(const review of Array.isArray(reviewQueue)?reviewQueue.slice(0,30):[]){
    const topic=text(review?.topic);if(!topic)continue;
    const active=Array.isArray(review.misconceptions)?review.misconceptions.filter((x:any)=>x&&typeof x==='object'&&!x.masteredAt):[];
    const due=typeof review.due==='number'&&review.due<=Date.now();
    const repeats=active.reduce((n:number,x:any)=>n+Math.max(1,Math.min(20,Number(x.occurrences)||1)),0);
    const step=Math.max(0,Math.min(3,Math.trunc(Number(review.step)||0)));
    ranked.push({priority:(due?100:0)+Math.min(repeats,30)+Math.max(0,3-step)*3,topic,reason:active.length?active.length+' active recurring learning trap'+(active.length===1?'':'s'):due?'Scheduled review is due':'Revisit a scheduled topic'});
  }
  const recommendations:any[]=[];const seen=new Set<string>();
  for(const item of ranked.sort((a,b)=>b.priority-a.priority)){if(seen.has(item.topic.toLowerCase()))continue;seen.add(item.topic.toLowerCase());recommendations.push({topic:item.topic,reason:item.reason,priority:/due|recurring/i.test(item.reason)?'high':'medium'});if(recommendations.length===3)break;}
  for(const item of topicMastery){if(recommendations.length>=3)break;if(item.accuracy<75&&!seen.has(item.topic.toLowerCase())){recommendations.push({topic:item.topic,reason:'Recorded accuracy is '+item.accuracy+'% across '+item.sessions+' session(s)',priority:item.accuracy<55?'high':'medium'});seen.add(item.topic.toLowerCase());}}
  for(const item of weakTopics){if(recommendations.length>=3)break;if(!seen.has(item.topic.toLowerCase())){recommendations.push({topic:item.topic,reason:item.misses+' recorded weak-topic flags',priority:item.priority});seen.add(item.topic.toLowerCase());}}
  const plan=weakTopics.length?weakTopics.slice(0,4).map((x,i)=>({day:i===0?'Today':'Day '+(i+1),focus:'Revisit '+x.topic+'; explain it aloud, then answer 5 practice questions',duration:'20 min'})):[{day:'Today',focus:'Attempt a short mixed quiz to expose any hidden gaps',duration:'15 min'}];
  plan.push({day:'Next session',focus:'Retest the topics you reviewed without looking at your notes',duration:'10–15 min'});
  return {hasData:true,message:'Based on '+history.length+' recorded exam result'+(history.length===1?'':'s')+'. This is a learning aid, not a diagnosis of ability.',overallPercent:percent,attempts:history.length,trend,strengths,weakTopics,topicMastery:topicMastery.slice(0,12),plan:plan.slice(0,5),recommendations,recentResults:history.slice(-6).map(x=>({title:x.title,date:x.date,percent:Math.round(100*x.score/x.total)}))};
}
export default async function handler(req:Request,res:Response){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed.'});
  const origin=req.headers.origin,host=req.headers['x-forwarded-host']||req.headers.host;
  if(typeof origin!=='string'||typeof host!=='string')return res.status(403).json({error:'A same-origin request is required.'});
  try{const parsed=new URL(origin);if(parsed.host.toLowerCase()!==String(host).toLowerCase()||(process.env.VERCEL==='1'&&parsed.protocol!=='https:'))return res.status(403).json({error:'Cross-origin request blocked.'});}catch{return res.status(403).json({error:'Invalid request origin.'});}
  let user:any;try{user=await requireUser(req);}catch{return res.status(401).json({error:'Your secure session has expired. Sign in again.'});}
  try{
    const uid=user.uid;if(typeof uid!=='string'||!uid)return res.status(401).json({error:'Your player identity could not be verified.'});
    const {db}=adminServices();const snapshot=await db.doc('users/'+uid).get();const stored=snapshot.data()||{};const state=stored.state&&typeof stored.state==='object'?stored.state:{};const game=state.game&&typeof state.game==='object'?state.game:{};
    return res.status(200).json(analyse(cleanHistory(state.hist),Array.isArray(game.rev)?game.rev:[]));
  }catch(error){console.error('Learning insights failed:',error);return res.status(503).json({error:'Your cloud learning profile is temporarily unavailable. Please try again.'});}
}
