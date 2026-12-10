import {BANK,B} from './data.js';
export const PIECES=["book","laptop","pencil","calculator","bag","trophy","ball","microscope"];
const rand=n=>Math.floor(Math.random()*n);
export const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const owned=(b,i)=>B.map((_,j)=>j).filter(j=>b.props[j].owner===i);
const group=(b,i,l)=>B.every((s,j)=>s.level!==l||b.props[j].owner===i);
const cost=j=>[0,50,75,100,125,150,175,175,200][B[j].level]||0;
export const eligible=(b,i)=>owned(b,i).filter(j=>B[j].type==='room'&&b.props[j].up<4&&group(b,i,B[j].level)&&b.players[i].cash>=cost(j));
export const wealth=(b,i)=>b.players[i].cash+owned(b,i).reduce((v,j)=>v+B[j].price+b.props[j].up*cost(j),0);
export const rent=(b,j)=>{let s=B[j],p=b.props[j];if(p.owner===null)return 0;if(s.type==='house')return [0,25,50,100,200][owned(b,p.owner).filter(k=>B[k].type==='house').length];if(s.type==='facility')return owned(b,p.owner).filter(k=>B[k].type==='facility').length===2?70:35;return s.rent*(p.up?[1,3,5,8,12][p.up]:group(b,p.owner,s.level)?2:1)};
export function allocate(members){let n=Math.ceil(members.length/4);let sorted=shuffle(members);return Array.from({length:n},(_,i)=>{let size=Math.floor(members.length/n)+(i<members.length%n?1:0);return sorted.splice(0,size)})}
const text=(b,msg)=>{b.message=msg;b.log=[msg,...b.log].slice(0,8)};
function phase(b,p,now,ms){b.phase=p;b.due=now+ms;b.rev++;}
const active=b=>b.players[b.turn];
const cpu=b=>active(b).cpu;
function ready(b,now,cfg){b.bonuses={};b.challenge=null;b.feedback=null;b.offer=null;text(b,active(b).name+(active(b).jail?' is in the Headmaster’s Office.':' is ready to roll.'));phase(b,'ready',now,cpu(b)?1500:45000)}
export function makeBoard(members,cfg,now){let players=members.map(m=>({id:m.id,name:m.name,cpu:false,cash:cfg.cash,pos:0,jail:false,correct:0,attempts:0}));while(players.length<4)players.push({id:'cpu'+players.length,name:'CPU '+(players.length+1),cpu:true,cash:cfg.cash,pos:0,jail:false,correct:0,attempts:0});const used=new Set();for(let i=0;i<members.length;i++){let choice=members[i].piece;if(PIECES.includes(choice)&&!used.has(choice)){players[i].piece=choice;used.add(choice);}}for(let p of players){if(!p.piece){p.piece=PIECES.find(x=>!used.has(x));used.add(p.piece);}}let b={players,props:B.map(()=>({owner:null,up:0})),turn:0,round:1,dice:[1,1],rev:0,log:[],deck:[],phase:'',due:0};ready(b,now,cfg);return b}
function next(b,now,cfg){b.turn=(b.turn+1)%4;if(b.turn===0)b.round++;ready(b,now,cfg)}
function post(b,now,cfg){b.challenge=null;b.offer=null;if(!cpu(b)&&eligible(b,b.turn).length){phase(b,'upgrade',now,20000);text(b,'Upgrade an eligible classroom, or end your turn.')}else next(b,now,cfg)}
function draw(b,cfg,seat=b.turn){const pool=BANK[cfg.subject].filter(q=>cfg.topics.includes(q[0]));b.decks??={};let deck=b.decks[seat]??=[];if(!deck.length){deck=shuffle(pool.map((_,i)=>i));b.decks[seat]=deck;}const q=pool[deck.pop()];const order=shuffle([0,1,2,3]);return {prompt:q[1],topic:q[0],options:order.map(i=>q[i+2]),correct:order.indexOf(0)};}
function question(b,cfg,now){let c=b.challenge;c.q=draw(b,cfg);b.feedback=null;phase(b,'question',now,Math.max(0,Math.min(c.deadline-now,cpu(b)?1800:cfg.questionSeconds*1000)))}
function challenge(b,cfg,now,type,j,need){b.offer=null;b.challenge={type,j,need,count:0,deadline:now+(type==='office'?60000:need*cfg.questionSeconds*1000+need*3500)};question(b,cfg,now)}
function finishChallenge(b,ok,now,cfg){let c=b.challenge,p=active(b),j=c.j;switch(c.type){case'buy':if(ok&&p.cash>=B[j].price&&b.props[j].owner===null){p.cash-=B[j].price;b.props[j].owner=b.turn;text(b,p.name+' buys '+B[j].name)}break;case'rent':{let r=rent(b,j);if(ok)r=Math.ceil(r/2);p.cash-=r;b.players[b.props[j].owner].cash+=r;text(b,p.name+' pays £'+r+' rent');break}case'office':if(ok){p.jail=false;text(b,p.name+' is released from the Headmaster’s Office.');ready(b,now,cfg);return}text(b,p.name+' remains in the Headmaster’s Office.');next(b,now,cfg);return;case'upgrade':if(ok&&eligible(b,b.turn).includes(j)){p.cash-=cost(j);b.props[j].up++;text(b,p.name+' upgrades '+B[j].name)}break;case'break':if(ok){p.cash+=100;text(b,p.name+' earns £100 at Break Time')}break;case'event':if(ok){p.cash+=200;text(b,p.name+' earns £200')}break;}post(b,now,cfg)}
function answer(b,cfg,now,index){let c=b.challenge,p=active(b),ok=now<=b.due&&index===c.q.correct;p.attempts++;if(ok){p.correct++;c.count++}b.feedback={ok,correct:c.q.options[c.q.correct],selected:index};phase(b,'feedback',now,ok?1200:2200)}
function offer(b,now,type,j){b.offer={type,j};phase(b,'offer',now,cpu(b)?1000:20000)}
function send(b,now,cfg){active(b).pos=8;active(b).jail=true;text(b,active(b).name+' is sent to the Headmaster’s Office.');next(b,now,cfg)}
function land(b,cfg,now){let p=active(b),j=p.pos,s=B[j],o=b.props[j];text(b,p.name+' lands on '+s.name);if(s.price){if(o.owner===null&&p.cash>=s.price)return offer(b,now,'buy',j);if(o.owner!==null&&o.owner!==b.turn)return offer(b,now,'rent',j);return post(b,now,cfg)}if(s.type==='send')return send(b,now,cfg);if(s.type==='fee'){p.cash-=100;text(b,p.name+' pays £100 school fees.')}if(s.type==='break')return challenge(b,cfg,now,'break',j,1);if(s.type==='event'||s.type==='success'){let cards=s.type==='event'?[[-75,'Forgotten password'],[-50,'Talking when the teacher is talking'],[-50,'Forgotten homework'],[0,'Late to registration'],[100,'Snow day bonus']]:[[100,'Outstanding homework'],[150,'House competition winner'],[200,'Headmaster’s commendation'],[0,'School inspection challenge']];let [v,msg]=cards[rand(cards.length)];if(!v){if(s.type==='event')return send(b,now,cfg);return challenge(b,cfg,now,'event',j,3)}p.cash+=v;text(b,msg+' · '+p.name+(v>0?' collects £':' pays £')+Math.abs(v));}phase(b,'notice',now,1800)}
function roll(b,cfg,now){if(active(b).jail)return challenge(b,cfg,now,'office',8,3);b.dice=[rand(6)+1,rand(6)+1];let p=active(b),old=p.pos;p.pos=(p.pos+b.dice[0]+b.dice[1])%32;if(p.pos<old){p.cash+=200;text(b,p.name+' collects £200 at School Gates.')}phase(b,'moving',now,1200)}
function decide(b,cfg,now,yes){let {type,j}=b.offer;if(yes)return challenge(b,cfg,now,type,j,type==='buy'&&B[j].type==='house'?2:1);if(type==='rent'){let r=rent(b,j);active(b).cash-=r;b.players[b.props[j].owner].cash+=r;text(b,active(b).name+' pays £'+r+' rent')}post(b,now,cfg)}
export function advance(b,cfg,now){const expired=expireTrades(b,now);if(now<b.due)return expired;switch(b.phase){case'ready':roll(b,cfg,now);break;case'moving':land(b,cfg,now);break;case'offer':decide(b,cfg,now,cpu(b));break;case'question':{let q=b.challenge.q;let i=cpu(b)?(Math.random()<.72?q.correct:(q.correct+1+rand(3))%4):-1;answer(b,cfg,b.due,i);b.due=now+(b.feedback.ok?1200:2200);break}case'feedback':{let c=b.challenge;if(c.count>=c.need)return finishChallenge(b,true,now,cfg),true;if(now>=c.deadline||(!b.feedback.ok&&c.type!=='office'))return finishChallenge(b,false,now,cfg),true;question(b,cfg,now);break}case'notice':post(b,now,cfg);break;case'upgrade':next(b,now,cfg);break;default:return false}return true}
export function act(b,cfg,id,input,now){if(['tradeOffer','tradeAccept','tradeDecline','tradeCancel'].includes(input.action))return tradeAct(b,id,input,now);if(active(b).id!==id||cpu(b)||input.rev!==b.rev)throw Error('Not your current turn.');switch(input.action){case'roll':if(b.phase!=='ready')break;roll(b,cfg,now);return;case'decide':if(b.phase!=='offer')break;decide(b,cfg,now,input.yes===true);return;case'answer':if(b.phase!=='question'||!Number.isInteger(input.index)||input.index<0||input.index>3)break;answer(b,cfg,now,input.index);return;case'upgrade':if(b.phase!=='upgrade'||!eligible(b,b.turn).includes(input.j))break;challenge(b,cfg,now,'upgrade',input.j,b.props[input.j].up===3?3:2);return;case'end':if(b.phase!=='upgrade')break;next(b,now,cfg);return;}throw Error('Action unavailable.');}
export function view(b,id){let isActive=active(b).id===id,me=b.players.findIndex(p=>p.id===id);return {tradeRev:b.tradeRev||0,trades:me>=0?trades(b).filter(t=>t.from===me||t.to===me):[],tradable:B.map((_,j)=>b.props[j].owner!==null&&tradable(b,j,b.props[j].owner)),players:b.players.map((p,i)=>({name:p.name,piece:p.piece,cpu:p.cpu,cash:p.cash,pos:p.pos,jail:p.jail,correct:p.correct,attempts:p.attempts,wealth:wealth(b,i),owned:owned(b,i).length})),props:b.props.map((p,j)=>({...p,rent:rent(b,j)})),turn:b.turn,round:b.round,dice:b.dice,rev:b.rev,log:b.log,message:b.message,phase:b.phase,due:b.due,me:b.players.findIndex(p=>p.id===id),offer:isActive?b.offer:null,challenge:isActive&&b.challenge?{type:b.challenge.type,count:b.challenge.count,need:b.challenge.need,deadline:b.challenge.deadline,prompt:b.challenge.q.prompt,options:b.challenge.q.options}:null,feedback:b.phase==='feedback'&&isActive?b.feedback:null,eligible:isActive?eligible(b,b.turn):[]}}

// Trades are separate from the current turn. One pending offer per seat, no extra questions.
const trades=b=>b.trades??=[];
const tradeLog=(b,msg)=>{b.tradeRev=(b.tradeRev||0)+1;b.log=[msg,...b.log].slice(0,8)};
export function expireTrades(b,now){const old=trades(b),live=old.filter(t=>t.expires>now);if(live.length===old.length)return false;b.trades=live;b.tradeRev=(b.tradeRev||0)+1;return true;}
function tradable(b,j,seat){if(!Number.isInteger(j)||j<0||j>=B.length||!B[j].price||b.props[j].owner!==seat)return false;
 // Never change the owner of a property being resolved, or break a developed set.
 if(b.offer?.j===j||b.challenge?.j===j)return false;
 if(B[j].type==='room'&&B.some((s,k)=>s.type==='room'&&s.level===B[j].level&&b.props[k].up>0))return false;
 return true;
}
function validateTrade(b,t){if(!Number.isInteger(t.from)||!Number.isInteger(t.to)||t.from===t.to||!b.players[t.from]||!b.players[t.to])throw Error('Choose another player.');
 if(t.give!==-1&&!tradable(b,t.give,t.from)||t.want!==-1&&!tradable(b,t.want,t.to))throw Error('A selected property is no longer available for trading.');
 if(!Number.isSafeInteger(t.cash)||Math.abs(t.cash)>10000)throw Error('Enter a valid whole-pound amount.');
 if(t.give===-1&&t.want===-1)throw Error('Include at least one property.');
 if((t.give===-1&&t.cash<=0)||(t.want===-1&&t.cash>=0))throw Error('Both players must offer something.');
 if(t.cash>0&&b.players[t.from].cash<t.cash||t.cash<0&&b.players[t.to].cash<-t.cash)throw Error('Not enough cash to complete the trade.');
}
function exchange(b,t){validateTrade(b,t);if(t.give!==-1)b.props[t.give].owner=t.to;if(t.want!==-1)b.props[t.want].owner=t.from;b.players[t.from].cash-=t.cash;b.players[t.to].cash+=t.cash;b.trades=trades(b).filter(x=>x.id!==t.id);tradeLog(b,b.players[t.from].name+' and '+b.players[t.to].name+' completed a trade.');}
function tradeAct(b,id,input,now){const seat=b.players.findIndex(p=>p.id===id&&!p.cpu);if(seat<0)throw Error('Player only.');expireTrades(b,now);if(input.action==='tradeOffer'){
 const t={id:(b.tradeSeq||0)+1,from:seat,to:input.to,give:input.give,want:input.want,cash:input.cash,expires:now+30000};validateTrade(b,t);
 if(trades(b).some(x=>[x.from,x.to].some(i=>i===seat||i===t.to)))throw Error('One of you already has a pending trade.');b.tradeSeq=t.id;
 if(b.players[t.to].cpu){const received=(B[t.give]?.price||0)+t.cash,paid=B[t.want]?.price||0;if(received>=paid){exchange(b,t);return;}tradeLog(b,b.players[t.to].name+' declined the trade (offer at least its property value).');return;}
 trades(b).push(t);tradeLog(b,b.players[seat].name+' made a trade offer to '+b.players[t.to].name+'.');return;
 }
 const t=trades(b).find(x=>x.id===input.tradeId);if(!t)throw Error('That offer has expired or been withdrawn.');
 if(input.action==='tradeCancel'&&t.from===seat||input.action==='tradeDecline'&&t.to===seat){b.trades=trades(b).filter(x=>x.id!==t.id);tradeLog(b,b.players[seat].name+' '+(input.action==='tradeCancel'?'withdrew':'declined')+' a trade.');return;}
 if(input.action==='tradeAccept'&&t.to===seat){exchange(b,t);return;}
 throw Error('Only the intended recipient may accept or decline a trade.');
}
