// Carrega src/motor.js em Node, com os mesmos cálculos que correm no navegador
import fs from 'node:fs';
const fonte=fs.readFileSync(new URL('./src/motor.js',import.meta.url),'utf8');
export const motor=DADOS=>new Function('DADOS',fonte+';return{DPS,IAC,INFL,ULTIMA,LEV,PAG,levTxt,media,juro,taxas,simular,emDias,valorEm,melhorNormal,avisos,grupo}')(structuredClone(DADOS));
export const lerDados=()=>({...JSON.parse(fs.readFileSync(new URL('./dados/geral.json',import.meta.url))),tesouro:JSON.parse(fs.readFileSync(new URL('./dados/tesouro.json',import.meta.url))),...JSON.parse(fs.readFileSync(new URL('./dados/depositos.json',import.meta.url)))});
const L=f=>fs.readFileSync(new URL('./src/'+f,import.meta.url),'utf8');
export const contas=DADOS=>new Function('DADOS',fonte+L('posicoes.js')+';return{IAC,pagDe,pagamentos,diaDe,textoDia,periodos,posicao,carteira,ganhosEm,porMes,notificacoes}')(structuredClone(DADOS));
export const titulos=DADOS=>new Function('DADOS',fonte+L('titulos.js')+';return{TES,IAC,simular,diaUTC,custoDe,diasTit,datasJuro,contaCustodia,simTitulo,comQueda,melhorBanco,duelo,viragem}')(structuredClone(DADOS));
