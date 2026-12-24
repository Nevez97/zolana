import test from 'node:test';import assert from 'node:assert/strict';import {motor,lerDados} from '../motor.mjs';
const D=lerDados(),M=motor(D),perto=(a,b)=>assert.ok(Math.abs(a-b)<.01,`${a} diferente de ${b}`),acha=id=>M.DPS.find(o=>o.id===id);
const O={id:'t',b:'T',n:'T',seg:'p',min:1000,lev:1};
test('juro simples com 10% de imposto',()=>perto(M.simular({...O,tx:{365:10.25}},365,1e6,365,false).ganho,92250));
test('taxa crescente usa a taxa de cada período',()=>perto(M.simular({...O,tx:{180:[4,6,8,12,15,33]}},180,1e6,180,false).ganho,1e6*.13*180/365*.9));
test('renovar junta o juro líquido ao capital',()=>perto(M.simular({...O,tx:{90:10}},90,1e6,180,true).total,1e6*(1+.1*90/365*.9)**2));
test('escalões por montante',()=>{const o={...O,tx:{90:{esc:[[1000,5],[1e6,7]],max:5e6}}};assert.deepEqual(M.taxas(o,90,5000),[5]);assert.deepEqual(M.taxas(o,90,1e6),[7]);assert.equal(M.taxas(o,90,6e6),null);assert.equal(M.taxas(o,90,10),null)});
test('os dados estão completos e plausíveis',()=>{
  const nomes=new Set(D.bancos.map(b=>b.nome)),ids=new Set();
  for(const o of D.depositos){
    assert.ok(!ids.has(o.id),'id repetido '+o.id);ids.add(o.id);assert.ok(nomes.has(o.b),o.id+': banco desconhecido');
    assert.match(o.seg,/^(p|e|pe)$/);assert.ok(o.min>0);assert.match(o.lido,/^\d{4}-\d\d-\d\d$/);assert.match(o.u,/^https?:\/\//);assert.ok(Object.keys(o.tx).length);
    for(const [d,t] of Object.entries(o.tx)){assert.ok(+d>0&&+d<=3650);for(const r of typeof t==='number'?[t]:Array.isArray(t)?t:t.esc.flatMap(e=>e[1]))assert.ok(r>0&&r<=40,`${o.id}: taxa ${r}`)}
  }
});
test('cada banco com depósitos dá pelo menos um resultado',()=>{for(const b of new Set(M.DPS.map(o=>o.b)))assert.ok(M.DPS.some(o=>o.b===b&&Object.keys(o.tx).some(d=>M.simular(o,+d,Math.max(o.min,o.mine||0),+d,false,o.seg[0])?.ganho>0)),b)});
test('grupos: aberto, com condição e por confirmar',()=>{
  const o=x=>({...O,id:x.id,tx:{90:10},lido:'2026-12-20',...x}),m=motor({...D,depositos:[o({id:'a'}),o({id:'b',req:'premium'}),o({id:'c',conf:'Ficha de março de 2023'}),o({id:'d',conf:'Preçário de outubro de 2025'}),o({id:'e',lido:'2026-11-01'}),o({id:'f',rever:true}),o({id:'g',req:'salario'}),o({id:'h',duv:1})]});
  m.avisos('2026-12-24');const g=p=>m.DPS.map(x=>m.grupo(x,p)).join('');assert.equal(g(false),'01202212');assert.equal(g(true),'00202212');
});
test('trocar no vencimento nunca escolhe uma taxa por confirmar nem com condição',()=>{const m=motor(D);m.avisos(m.ULTIMA);for(const c of[1e5,1e6,1e8]){const x=m.melhorNormal(c,365);assert.equal(m.grupo(x.o,false),0)}});
