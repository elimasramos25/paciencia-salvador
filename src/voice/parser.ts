import{COLS}from'../engine/spider';
export type Ref={col:number;pos:number};
export const COL_WORDS=['Ana','Bola','Casa','Dado','Elefante','Faca','Gato','Hotel','Igreja','Janela'];
export type Command=
 |{type:'move';from:Ref;to:Ref;weak?:boolean}|{type:'ask-col';col:number}|{type:'ask-card';ref:Ref}
 |{type:'start';n:number|null}|{type:'suits';n:number}
 |{type:'deal'|'undo'|'redo'|'restart'|'pause'|'resume'|'repeat'|'read'|'moves'|'yes'|'no'|'menu'|'unknown'};
const NUM:Record<string,number>={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20};
const LET:Record<string,string>={be:'b',ce:'c',se:'c',de:'d',efe:'f',efi:'f',ef:'f',ele:'f',ge:'g',je:'g',aga:'h',jota:'j',ei:'a',ana:'a',bola:'b',casa:'c',dado:'d',elefante:'e',faca:'f',gato:'g',hotel:'h',igreja:'i',janela:'j'};
const WEAK=['e','ele','ef','efi'];
export function normalize(t:string){
  let s=t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,;:!?]/g,' ');
  s=s.replace(/\b[a-z]+\b/g,w=>NUM[w]!==undefined?String(NUM[w]):w);
  return s.replace(/\s+/g,' ').trim();
}
export function findRefs(s:string):(Ref&{weak:boolean})[]{
  const re=/\b([a-j]|be|ce|se|de|efe|efi|ef|ele|ge|je|aga|jota|ei|ana|bola|casa|dado|elefante|faca|gato|hotel|igreja|janela)\s*(\d{1,2})\b/g,out:(Ref&{weak:boolean})[]=[];let m;
  while((m=re.exec(s))){const l=LET[m[1]]??m[1];out.push({col:COLS.indexOf(l.toUpperCase()),pos:parseInt(m[2]),weak:WEAK.includes(m[1])})}
  return out;
}
export function findSuits(s:string):number|null{
  const m=s.match(/\b([1-4]) naipes?\b/);if(m)return+m[1];
  if(/\bfacil\b/.test(s))return 1;if(/\bmedio\b/.test(s))return 2;if(/\bdificil\b/.test(s))return 3;if(/\bespecialista\b/.test(s))return 4;
  return null;
}
const strip=(r:Ref):Ref=>({col:r.col,pos:r.pos});
export function parseCommand(text:string):Command{
  const s=normalize(text),has=(...w:string[])=>w.some(x=>s.includes(x));
  const refs=findRefs(s);
  if(has('distribu','comprar','nova distribuicao'))return{type:'deal'};
  if(has('desfaz'))return{type:'undo'};
  if(has('refaz'))return{type:'redo'};
  if(has('recomec','reinic'))return{type:'restart'};
  if(has('menu','voltar'))return{type:'menu'};
  if(has('iniciar','nova partida','novo jogo','comecar','jogar'))return{type:'start',n:findSuits(s)};
  if(has('pausa'))return{type:'pause'};
  if(has('continu','retomar'))return{type:'resume'};
  if(has('repetir','repita'))return{type:'repeat'};
  if(has('ler tabuleiro','leia o tabuleiro','ler o tabuleiro'))return{type:'read'};
  if(has('movimentos','movimento possivel','algum movimento'))return{type:'moves'};
  if(s.split(' ').length<=2&&/^(sim|confirmo|confirmar|isso|pode|certo|correto|ok)\b/.test(s))return{type:'yes'};
  if(s.split(' ').length<=2&&/^(nao|cancelar|cancela|errado|negativo)\b/.test(s))return{type:'no'};
  const n=findSuits(s);if(n&&refs.length===0)return{type:'suits',n};
  const q=s.match(/coluna ([a-j])\b/);
  if(has('o que tem')&&q)return{type:'ask-col',col:COLS.indexOf(q[1].toUpperCase())};
  if(has('qual carta')&&refs.length===1)return{type:'ask-card',ref:strip(refs[0])};
  if(refs.length===2){
    let[a,b]=refs;const o=s.indexOf('origem'),d=s.indexOf('destino');
    if(o>=0&&d>=0&&d<o)[a,b]=[b,a];
    return{type:'move',from:strip(a),to:strip(b),weak:a.weak||b.weak};
  }
  return{type:'unknown'};
}
