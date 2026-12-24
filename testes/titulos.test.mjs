import test from 'node:test';import assert from 'node:assert/strict';import {titulos,lerDados} from '../motor.mjs';
const D=lerDados(),T=titulos(D),hoje=T.diaUTC('2026-12-24'),tit=id=>T.TES.titulos.find(t=>t.id===id),perto=(a,b,e=.01)=>assert.ok(Math.abs(a-b)<=e,`${a} diferente de ${b}`);
// Valores lidos no simulador do Portal do Investidor a 24/12/2026, para 1 000 000 Kz
for(const [id,qtd,pago,recebe,imposto] of [['ot-2030',986,999626.52,1428590.75,49176.75],['ot-2031',985,999085.50,1638793.75,72643.75],['ot-2033',974,999703.86,1909770.50,103974.50]])
  test('igual ao simulador oficial: '+id,()=>{const s=T.simTitulo(tit(id),1e6,hoje,{corrido:pago/qtd-1000});assert.equal(s.qtd,qtd);perto(s.imposto,imposto);perto(s.total-(1e6-pago),recebe)});
test('juros corridos ficam perto dos do simulador oficial',()=>{for(const [id,g] of [['ot-2030',428964],['ot-2031',639708],['ot-2033',910067]])perto(T.simTitulo(tit(id),1e6,hoje).ganho,g,g*.007)});
test('preço do bilhete a 364 dias',()=>perto(T.simTitulo(tit('bt-364'),1e6,hoje).preco,1000/(1+.1375*364/365)));
test('bilhete: 10% de imposto sobre o juro',()=>{const s=T.simTitulo(tit('bt-182'),1e6,hoje);perto(s.imposto,s.juros*.1);perto(s.ganho,s.juros*.9)});
test('custos: entrada, reembolso e conta de custódia, com IVA',()=>{const c=T.custoDe('si'),s=T.simTitulo(tit('bt-364'),1e6,hoje,{custo:c}),m=s.qtd*s.preco;perto(s.custos,1.14*(m*.004+s.qtd*1000*.002+7500));perto(s.ganho,s.juros-s.imposto-s.custos)});
test('conta de custódia por ano ou por mês começado',()=>{assert.equal(T.contaCustodia(T.custoDe('si'),364),7500);assert.equal(T.contaCustodia(T.custoDe('si'),366),15000);assert.equal(T.contaCustodia(T.custoDe('bfa'),182),4200)});
test('abaixo do mínimo não há resultado',()=>{assert.equal(T.simTitulo(tit('ot-2030'),99999,hoje),null);assert.equal(T.simTitulo(tit('bt-182'),500,hoje),null)});
test('título vencido deixa de aparecer',()=>assert.equal(T.simTitulo(tit('ot-2030'),1e6,T.diaUTC('2030-05-15')),null));
test('sem queda, o depósito fica igual; com queda, só mudam as renovações',()=>{const b=T.melhorBanco(1e6,728);perto(T.comQueda(b.cic,1e6,0),b.total);assert.ok(T.comQueda(b.cic,1e6,3)<b.total);const u=b.cic.slice(0,1);perto(T.comQueda(u,1e6,5),T.comQueda(u,1e6,0))});
test('na viragem o título alcança o depósito, e um pouco antes não',()=>{const H=T.diasTit(tit('ot-2031'),hoje),o={custo:T.custoDe('si')},q=T.viragem(1e6,H,hoje,o);if(q===null)return;const f=x=>{const r=T.duelo(1e6,H,hoje,{...o,queda:x});return r.tit.ganho-r.banco.ganho};assert.ok(f(q)>=0);if(q>0)assert.ok(f(q-.1)<0)});
test('dados do Tesouro completos',()=>{for(const t of T.TES.titulos){assert.ok(t.taxa>0&&t.taxa<40);assert.ok(t.min>0);assert.match(t.lido,/^\d{4}-\d\d-\d\d$/);assert.match(t.fonte,/^https:/);assert.ok(t.tipo==='BT'?t.dias>0:/^\d{4}-\d\d-\d\d$/.test(t.vence))}});
