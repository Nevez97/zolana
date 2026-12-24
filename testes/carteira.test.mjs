import test from 'node:test';import assert from 'node:assert/strict';import {contas,lerDados} from '../motor.mjs';
const C=contas(lerDados()),perto=(a,b)=>assert.ok(Math.abs(a-b)<.01,`${a} diferente de ${b}`),H=C.diaDe;
const D=x=>({id:'a',b:'BAI',n:'T',cap:1e6,ts:[10],d:90,ini:'2026-01-01',ren:'n',lev:1,...x}),j90=1e6*.1*90/365*.9;
test('em curso: acumulado, dias que faltam e valor no fim',()=>{const x=C.posicao(D(),H('2026-02-15'));assert.equal(x.estado,'curso');assert.equal(x.faltam,45);perto(x.acumulado,j90/2);perto(x.noFim,1e6+j90);perto(x.ganho,0)});
test('no dia do vencimento já conta como recebido',()=>{const x=C.posicao(D(),H('2026-04-01'));assert.equal(x.estado,'vencido');perto(x.ganho,j90)});
test('renovar só o capital paga os juros; renovar tudo junta-os',()=>{
  const c=C.posicao(D({ren:'c'}),H('2026-07-01')),t=C.posicao(D({ren:'t'}),H('2026-07-01'));
  assert.equal(c.fechados.length,2);perto(c.cap,1e6);perto(c.ganho,2*j90);perto(t.cap,1e6*(1+.1*90/365*.9)**2);perto(t.ganho,t.cap-1e6)});
test('levantado antes: fica o juro que a pessoa indicou, e pára aí',()=>{const x=C.posicao(D({ren:'t',fim:'2026-04-20',rec:500}),H('2026-12-01'));assert.equal(x.estado,'levantado');perto(x.ganho,j90+500);assert.equal(x.fechados.length,2)});
test('parar no dia do vencimento não cria outro período',()=>{const x=C.posicao(D({ren:'t',fim:'2026-04-01'}),H('2026-12-01'));assert.equal(x.fechados.length,1);perto(x.ganho,j90)});
test('levantar hoje segue a regra do banco',()=>{const v=(lev,x={})=>C.posicao(D({lev,...x}),H('2026-02-15')).ja;
  assert.equal(v(0).pode,false);perto(v(1).valor,1e6);perto(v(4).valor,1e6+j90/2);assert.equal(v(5).certo,false);assert.equal(v(null).certo,false);perto(v(2,{ts:[10,10,10]}).valor,1e6+j90/3)});
test('ainda por começar não conta como aplicado',()=>{const r=C.carteira([D({ini:'2027-01-01'})],H('2026-12-01'));assert.equal(r.aplicado,0);assert.equal(r.P[0].estado,'futuro')});
test('totais, bancos e fundo de garantia',()=>{const r=C.carteira([D(),D({id:'b',b:'BFA',cap:13e6,lev:0}),D({id:'c',ini:'2025-01-01'})],H('2026-02-15'));
  perto(r.aplicado,14e6);perto(r.ganho,j90);assert.deepEqual(r.acimaFgd,['BFA']);perto(r.preso,13e6);perto(r.ja,1e6);perto(r.bancos.reduce((s,b)=>s+b.ganho,0),r.ganho);assert.equal(r.curso.length,2)});
test('ganhos por mês, ano e 12 meses',()=>{const g=[{dia:H('2026-06-01'),liq:1},{dia:H('2026-01-01'),liq:2},{dia:H('2025-12-31'),liq:4},{dia:H('2025-06-01'),liq:8}],s=q=>C.ganhosEm(g,H('2026-06-30'),q).reduce((a,x)=>a+x.liq,0);
  assert.equal(s('mes'),1);assert.equal(s('ano'),3);assert.equal(s('12m'),7);assert.equal(s('tudo'),15);
  const m=C.porMes(g,[{dia:H('2026-08-05'),liq:3}],H('2026-06-30'));assert.equal(m.length,13);assert.equal(m[6].recebido,1);assert.equal(m[8].previsto,3)});
test('previsão conta as renovações dos próximos 12 meses',()=>{const r=C.carteira([D({ren:'c'})],H('2026-01-01'));assert.equal(r.previstos.length,4)});
