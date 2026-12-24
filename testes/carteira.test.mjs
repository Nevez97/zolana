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
test('juros pagos durante o prazo contam na data de cada pagamento',()=>{
  const d=D({ts:[12],d:365,pag:'m',lev:2}),j=1e6*.12*.9,x=C.posicao(d,H('2026-04-15')),r=C.carteira([d],H('2026-04-15'));
  assert.equal(C.pagamentos(d,1e6,0).length,12);assert.equal(x.estado,'curso');perto(x.ganho,j/12*3);perto(x.recebido,j/12*3);perto(x.noFim+x.recebido,1e6+j);perto(x.acumulado,j*104/365-j/12*3);
  perto(x.ja.valor,1e6);perto(r.ganho,j/12*3);perto(r.previstos.reduce((s,g)=>s+g.liq,0),j/12*9);perto(C.posicao(d,H('2027-01-01')).ganho,j)});
test('juros no início contam logo, e só o capital se renova',()=>{const d=D({pag:'i',ren:'t'}),x=C.posicao(d,H('2026-01-01')),y=C.posicao(d,H('2026-04-01'));perto(x.ganho,j90);perto(x.noFim,1e6);perto(x.acumulado,0);perto(y.cap,1e6);perto(y.ganho,2*j90);
  const s=C.pagamentos(D({ts:[7,9,15],pag:'mi'}),1e6,0);assert.deepEqual(s.map(g=>g.dia),[0,30,60]);perto(s[0].liq,1e6*.07*30/365*.9)});
test('levantar antes, com juros já pagos: o total do período é o que a pessoa indicou',()=>{const x=C.posicao(D({pag:'m',ts:[12],d:365,fim:'2026-04-15',rec:0}),H('2026-12-01'));perto(x.ganho,0);const y=C.posicao(D({pag:'m',ts:[12],d:365,lev:1}),H('2026-04-15'));assert.equal(y.ja.certo,false);assert.ok(y.ja.valor<1e6)});
test('depósitos antigos sem pag usam o que o site sabe',()=>{assert.equal(C.pagDe(D({b:'BFA',n:'Juros Trimestrais'})),'t');assert.equal(C.pagDe(D({b:'BFA',n:'Juros Trimestrais',pag:'f'})),'f');assert.equal(C.pagDe(D()),'f')});
