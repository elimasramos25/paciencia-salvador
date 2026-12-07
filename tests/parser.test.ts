import{describe,it,expect}from'vitest';
import{parseCommand}from'../src/voice/parser';
const mv=(t:string)=>parseCommand(t) as any;
describe('comandos de voz',()=>{
  it('Origem A5, destino B6',()=>{const c=mv('Origem A5, destino B6.');expect(c.from).toEqual({col:0,pos:5});expect(c.to).toEqual({col:1,pos:6})});
  it('Origem C3, destino D4',()=>{const c=mv('origem C3 destino D4');expect(c.from).toEqual({col:2,pos:3});expect(c.to).toEqual({col:3,pos:4})});
  it('Mover de A7 para H2',()=>{const c=mv('Mover de A7 para H2');expect(c.from).toEqual({col:0,pos:7});expect(c.to).toEqual({col:7,pos:2})});
  it('letras e números por extenso',()=>{const c=mv('transferir bê cinco para jota dez');expect(c.from).toEqual({col:1,pos:5});expect(c.to).toEqual({col:9,pos:10})});
  it('destino citado antes da origem',()=>{const c=mv('destino B6, origem A5');expect(c.from.col).toBe(0);expect(c.to.col).toBe(1)});
  it('não confunde letra com número',()=>{const c=mv('mover A12 para B1');expect(c.from).toEqual({col:0,pos:12});expect(c.to).toEqual({col:1,pos:1})});
  it('comandos de jogo',()=>{
    expect(parseCommand('Distribuir cartas').type).toBe('deal');expect(parseCommand('desfazer').type).toBe('undo');
    expect(parseCommand('ler tabuleiro').type).toBe('read');expect(parseCommand('blá blá').type).toBe('unknown');
    expect(parseCommand('O que tem na coluna A?')).toEqual({type:'ask-col',col:0});
    expect((parseCommand('Qual carta está na posição B5?') as any).ref).toEqual({col:1,pos:5});
  });
});
