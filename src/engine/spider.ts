export type Card={id:number;suit:number;rank:number;up:boolean};
export type State={cols:Card[][];stock:Card[];done:number;moves:number;score:number;suits:1|2|3|4};
export const COLS='ABCDEFGHIJ';
export const SUITS=['♠','♥','♦','♣'];
export const RANKS=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export const RANK_NAMES=['','Ás','2','3','4','5','6','7','8','9','10','Valete','Dama','Rei'];
export const SUIT_NAMES=['Espadas','Copas','Ouros','Paus'];
export function rng(seed:number){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function newGame(suits:1|2|3|4,seed=Date.now()):State{
  const r=rng(seed),all:Card[]=[];let id=0;
  for(let d=0;d<8;d++)for(let k=1;k<=13;k++)all.push({id:id++,suit:d%suits,rank:k,up:false});
  for(let i=all.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[all[i],all[j]]=[all[j],all[i]]}
  const cols:Card[][]=[];let p=0;
  for(let c=0;c<10;c++){const n=c<4?6:5;cols.push(all.slice(p,p+n));p+=n;cols[c][n-1].up=true}
  return{cols,stock:all.slice(p),done:0,moves:0,score:500,suits};
}
export const isRun=(a:Card[])=>a.length>0&&a.every((c,i)=>c.up&&(i===0||(a[i-1].rank===c.rank+1&&a[i-1].suit===c.suit)));
export function canMove(s:State,c:number,i:number,d:number):{ok:boolean;reason?:string}{
  const col=s.cols[c];
  if(!col||i<0||i>=col.length)return{ok:false,reason:'Não existe uma carta nessa posição.'};
  if(!col[i].up)return{ok:false,reason:'Essa carta está virada para baixo.'};
  if(c===d)return{ok:false,reason:'Origem e destino são a mesma coluna.'};
  if(!isRun(col.slice(i)))return{ok:false,reason:'Essas cartas não formam uma sequência do mesmo naipe.'};
  const top=s.cols[d].at(-1);
  if(top&&top.rank!==col[i].rank+1)return{ok:false,reason:'Movimento impossível. Essa carta não pode ser colocada nessa coluna.'};
  return{ok:true};
}
function settle(s:State,c:number){
  const col=s.cols[c];
  if(col.length>=13){const t=col.slice(-13);if(t[0].rank===13&&isRun(t)){col.splice(-13);s.done++;s.score+=100}}
  if(col.length&&!col.at(-1)!.up)col.at(-1)!.up=true;
}
export type Res={state:State;info?:string}|{error:string};
export function applyMove(s:State,c:number,i:number,d:number):Res{
  const v=canMove(s,c,i,d);if(!v.ok)return{error:v.reason!};
  const n=structuredClone(s),cards=n.cols[c].splice(i);
  n.cols[d].push(...cards);n.moves++;n.score=Math.max(0,n.score-1);
  const before=n.done;settle(n,d);settle(n,c);
  return{state:n,info:n.done>before?'seq':undefined};
}
export function applyDeal(s:State):Res{
  if(!s.stock.length)return{error:'Não há mais cartas no monte.'};
  if(s.cols.some(c=>!c.length))return{error:'Não é possível distribuir com coluna vazia.'};
  const n=structuredClone(s),before=n.done;
  for(let c=0;c<10;c++){const k=n.stock.pop()!;k.up=true;n.cols[c].push(k)}
  n.moves++;n.score=Math.max(0,n.score-1);
  for(let c=0;c<10;c++)settle(n,c);
  return{state:n,info:n.done>before?'seq':undefined};
}
export function availableMoves(s:State){
  const out:{c:number;i:number;d:number}[]=[];
  s.cols.forEach((col,c)=>{
    let i=col.length-1;while(i>0&&isRun(col.slice(i-1)))i--;
    for(let k=i;k<col.length&&col.length;k++)for(let d=0;d<10;d++){
      if(!canMove(s,c,k,d).ok)continue;
      if(k===0&&!s.cols[d].length)continue;
      out.push({c,i:k,d});
    }
  });
  return out;
}
export class Game{
  past:State[]=[];future:State[]=[];
  constructor(public state:State){}
  private put(r:Res){if('error' in r)return r;this.past.push(this.state);if(this.past.length>300)this.past.shift();this.future=[];this.state=r.state;return r}
  move(c:number,i:number,d:number){return this.put(applyMove(this.state,c,i,d))}
  deal(){return this.put(applyDeal(this.state))}
  undo(){const p=this.past.pop();if(!p)return false;this.future.push(this.state);this.state=p;return true}
  redo(){const f=this.future.pop();if(!f)return false;this.past.push(this.state);this.state=f;return true}
  get won(){return this.state.done===8}
  serialize(){return JSON.stringify({state:this.state,past:this.past.slice(-30)})}
  static restore(j:string){const o=JSON.parse(j);const g=new Game(o.state);g.past=o.past||[];return g}
}
