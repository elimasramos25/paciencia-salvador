import{describe,it,expect}from'vitest';
import{newGame,Game,canMove,applyDeal,applyMove,State,Card}from'../src/engine/spider';
const C=(id:number,rank:number,suit=0,up=true):Card=>({id,rank,suit,up});
const empty=():State=>({cols:Array.from({length:10},()=>[]),stock:[],done:0,moves:0,score:500,suits:1});
describe('distribuição',()=>{
  for(const n of [1,2,3,4] as const)it(`${n} naipe(s): 104 cartas, 54 no tabuleiro, 50 no monte`,()=>{
    const s=newGame(n,1);
    expect(s.cols.flat().length).toBe(54);expect(s.stock.length).toBe(50);
    expect(s.cols.map(c=>c.length)).toEqual([6,6,6,6,5,5,5,5,5,5]);
    expect(new Set([...s.cols.flat(),...s.stock].map(c=>c.id)).size).toBe(104);
    expect(new Set([...s.cols.flat(),...s.stock].map(c=>c.suit)).size).toBe(n);
    expect(s.cols.every(c=>c.at(-1)!.up&&c.slice(0,-1).every(x=>!x.up))).toBe(true);
  });
});
describe('movimentos',()=>{
  it('move carta sobre rank+1 de qualquer naipe',()=>{
    const s=empty();s.cols[0]=[C(1,5,1)];s.cols[1]=[C(2,6,0)];
    expect(canMove(s,0,0,1).ok).toBe(true);
  });
  it('recusa destino errado e carta oculta',()=>{
    const s=empty();s.cols[0]=[C(1,5,0,false),C(3,4)];s.cols[1]=[C(2,9)];
    expect(canMove(s,0,0,1).ok).toBe(false);expect(canMove(s,0,1,1).ok).toBe(false);
  });
  it('move sequência só do mesmo naipe',()=>{
    const s=empty();s.cols[0]=[C(1,5,0),C(2,4,1)];s.cols[1]=[C(3,6)];
    expect(canMove(s,0,0,1).ok).toBe(false);
    s.cols[0]=[C(1,5,0),C(2,4,0)];expect(canMove(s,0,0,1).ok).toBe(true);
  });
  it('vira carta oculta e remove sequência completa',()=>{
    const s=empty();s.cols[0]=[C(99,3,1,false),...Array.from({length:12},(_,i)=>C(i,13-i))];
    s.cols[3]=[C(70,1,0)];
    const g=new Game(s);const r=g.move(3,0,0);
    expect('state' in r&&r.state.done).toBe(1);expect(g.state.cols[0].length).toBe(1);expect(g.state.cols[0][0].up).toBe(true);
  });
});
describe('monte e desfazer',()=>{
  it('não distribui com coluna vazia; distribui 10 cartas',()=>{
    const s=newGame(1,2);s.cols[3]=[];expect('error' in applyDeal(s)).toBe(true);
    const t=newGame(1,2),r=applyDeal(t);
    expect('state' in r&&r.state.stock.length).toBe(40);
  });
  it('desfaz e refaz',()=>{
    const g=new Game(newGame(1,3));const before=JSON.stringify(g.state);g.deal();
    expect(g.undo()).toBe(true);expect(JSON.stringify(g.state)).toBe(before);
    expect(g.redo()).toBe(true);expect(g.state.stock.length).toBe(40);
  });
  it('salva e recupera',()=>{
    const g=new Game(newGame(2,4));g.deal();const h=Game.restore(g.serialize());
    expect(h.state).toEqual(g.state);
  });
});
