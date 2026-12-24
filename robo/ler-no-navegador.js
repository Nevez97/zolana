// Leitura assistida das fichas técnicas em PDF da Caixa Angola, para correr numa página do banco já aberta no navegador.
// O site recusa o robô, por isso isto só se usa com uma pessoa ou o Claude a navegar normalmente, nunca no GitHub Actions.
// Colar o ficheiro inteiro e depois: (await lerPdf('/documentos/…/download')).txt
window.lerPdf = async caminho => {
  const r = await fetch(caminho), u = new Uint8Array(await r.arrayBuffer()), s = new TextDecoder('latin1').decode(u);
  const abre = async b => {
    const d = new DecompressionStream('deflate'), w = d.writable.getWriter(), partes = [], l = d.readable.getReader();
    w.write(b).catch(() => {}); w.close().catch(() => {});
    try { for (;;) { const x = await l.read(); if (x.done) break; partes.push(x.value) } } catch {}
    return new TextDecoder('latin1').decode(await new Blob(partes).arrayBuffer());
  };
  const O = {}; for (const m of s.matchAll(/(?:^|[\r\n])(\d+) 0 obj/g)) O[m[1]] = m.index + m[0].length;
  const obj = n => s.slice(O[n], s.indexOf('endobj', O[n]));
  const corpo = async (n, k) => { let a = O[n] + k + 6; if (s[a] === '\r') a++; if (s[a] === '\n') a++; return abre(u.slice(a, s.indexOf('endstream', a))) };
  // Cada tipo de letra tem a sua tabela de códigos para letras
  const letras = async n => {
    const o = obj(n), k = o.indexOf('stream'), t = /Flate/.test(o.slice(0, k)) ? await corpo(n, k) : o, c = {};
    const H = x => x.match(/.{4}/g).map(q => String.fromCharCode(parseInt(q, 16))).join('');
    for (const z of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const x of z[1].matchAll(/<(\w+)>\s*<(\w+)>/g)) c[parseInt(x[1], 16)] = H(x[2]);
    for (const z of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const x of z[1].matchAll(/<(\w+)>\s*<(\w+)>\s*<(\w+)>/g)) for (let i = parseInt(x[1], 16), j = 0; i <= parseInt(x[2], 16); i++, j++) c[i] = String.fromCharCode(parseInt(x[3], 16) + j);
      for (const x of z[1].matchAll(/<(\w+)>\s*<\w+>\s*\[([^\]]*)\]/g)) [...x[2].matchAll(/<(\w+)>/g)].forEach((y, j) => c[parseInt(x[1], 16) + j] = H(y[1]));
    }
    return c;
  };
  const F = {}; for (const m of s.matchAll(/\/(F\d+)\s+(\d+) 0 R/g)) { if (F[m[1]]) continue; const t = /ToUnicode\s+(\d+) 0 R/.exec(obj(m[2])); if (t) F[m[1]] = await letras(t[1]) }
  let txt = '';
  for (const n in O) {
    const o = obj(n), k = o.indexOf('stream'); if (k < 0 || /Length1|Image/.test(o.slice(0, k)) || !/Flate/.test(o.slice(0, k))) continue;
    const t = await corpo(n, k); if (!/BT/.test(t)) continue;
    let f = {}, y = null;
    for (const x of t.matchAll(/\/(F\d+) [\d.]+ Tf|(-?[\d.]+) (-?[\d.]+) Tm|<([0-9A-Fa-f]+)>/g)) {
      if (x[1]) f = F[x[1]] || {};
      else if (x[2]) { if (x[3] !== y) { txt += '\n'; y = x[3] } else txt += ' ' }
      else txt += x[4].match(/.{4}/g).map(c => f[parseInt(c, 16)] ?? '?').join('');
    }
  }
  return { estado: r.status, txt: txt.replace(/ +/g, ' ').replace(/\n+/g, '\n') };
};
