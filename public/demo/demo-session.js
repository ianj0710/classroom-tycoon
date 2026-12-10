import {BANK} from './data.js';
import {makeBoard,advance,act,view,PIECES,finalizeBoard} from './engine.js';
import {B} from './board-data.js';
let demo=null,role='student';
export function resetDemo(){demo=null;role='student'}
export function setRole(value){role=value==='teacher'?'teacher':'student'}
const catalog=()=>Object.fromEntries(Object.entries(BANK).map(([s,q])=>[s,[...new Set(q.map(x=>x[0]))]]));
function snapshot(now=Date.now()){
 if(!demo)throw Error('Start a demo first.');
 if(!demo.paused&&demo.status==='playing'){
  if(now>=demo.endAt){finalizeBoard(demo.board);demo.status='finished';}else advance(demo.board,demo.config,now);
 }
 const teacher=role==='teacher';
 return {code:'DEMO',status:demo.status,config:demo.config,paused:demo.paused,pausedAt:demo.pausedAt,endAt:demo.endAt,roster:['DEMO'],pieces:[],host:teacher,now,name:'DEMO',boardIndex:0,...(teacher?{boards:[view(demo.board,'',demo.paused?demo.pausedAt:now)]}:{board:view(demo.board,'demo',demo.paused?demo.pausedAt:now)})};
}
export async function demoAPI(route,p={}){
 const now=Date.now();
 if(route==='catalog')return catalog();
 if(route==='create'){
  if(!Object.hasOwn(BANK,p.subject))throw Error('Choose a subject.');
  const config={subject:p.subject,topics:catalog()[p.subject],duration:[5,10,15].includes(p.duration)?p.duration:10,cash:1500,questionSeconds:60,fillBots:true};
  const board=makeBoard([{id:'demo',name:'DEMO',piece:PIECES.includes(p.piece)?p.piece:'book'}],config,now);
  // Pre-owned properties intentionally illustrate the trading mechanic; all other rules are unchanged.
  for(const [j,seat] of [[1,0],[3,1],[5,2],[6,3],[7,0]]){board.props[j].owner=seat;board.players[seat].cash-=B[j].price;}
  demo={config,board,status:'playing',paused:false,pausedAt:0,endAt:now+config.duration*60000};role='student';
  return {code:'DEMO',token:'local-only',host:false};
 }
 if(!demo)throw Error('Start a demo first.');
 snapshot(now);
 if(route==='state')return snapshot(now);
 if(route==='play'){
  if(role!=='student'||demo.status!=='playing'||demo.paused)throw Error('Return to the active student view.');
  act(demo.board,demo.config,'demo',p,now);return snapshot(now);
 }
 if(route==='control'){
  if(role!=='teacher')throw Error('Switch to the teacher preview.');
  if(p.action==='close'){resetDemo();return {closed:true};}
  if(p.action==='pause'&&demo.status==='playing'&&!demo.paused){demo.paused=true;demo.pausedAt=now;}
  else if(p.action==='resume'&&demo.status==='playing'&&demo.paused){const dt=now-demo.pausedAt;demo.endAt+=dt;demo.board.due+=dt;if(demo.board.challenge){demo.board.challenge.deadline+=dt;if(demo.board.challenge.stealAt!=null)demo.board.challenge.stealAt+=dt;}for(const t of demo.board.trades||[])t.expires+=dt;demo.paused=false;}
  else if(p.action==='finish'){finalizeBoard(demo.board);demo.status='finished';demo.paused=false;}
  else throw Error('Control unavailable.');
  return snapshot(now);
 }
 throw Error('Action unavailable in the demo.');
}
