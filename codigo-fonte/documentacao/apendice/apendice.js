// Apêndice A: trechos de código do ImageJ 1.54u e do MetricMod 0.9.1, lado a lado (um abaixo do outro).
const fs = require('fs');
const path = require('path');
const TESTE = [
  'test-core.js (polígono com vértices fracionários: 4812 pixels nos dois programas)',
  'rel/comp.js (7 imagens, 6,70 milhões de pixels) e test-perfil.js',
  'test-core.js (6 formas: perímetro idêntico)',
  'test-core.js (6 formas: perímetro idêntico)',
  'test-maolivre.js (seleção de 140 pontos e linha de 60 pontos)',
  'test-int.js (2 elipses: perímetro idêntico)',
  'rel/comp.js (7 imagens) e test-cobertura.js (4 fotos e 1 elipse)',
  'rel/rbtest.js (10 comparações, pixel a pixel)',
  'rel/rbtest.js (10 comparações, pixel a pixel)',
  'rel/rbtest.js (10 comparações, pixel a pixel)',
  'test-perfil.js (3 linhas, 1 014 valores)',
  'e2e-elipse.py (3 elipses desenhadas na tela, uma com cantos fracionários: área, perímetro, Feret e média idênticos) e e2e-video.py (elipse na intensidade ao longo do tempo)',
  'e2e-elipse.py (3 elipses: Feret e Feret mínimo idênticos)',
];
module.exports = (D, { FONT, W, rich, run, numero }) => {
  const { Paragraph, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, AlignmentType, TextRun, HeadingLevel } = D;
  const pares = JSON.parse(fs.readFileSync(path.join(__dirname, 'trechos.json'), 'utf8'));
  const dedent = (code) => {
    const L = code.split('\n'); const ind = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return L.map((l) => l.slice(ind));
  };
  const box = (linhas) => {
    const b = { style: BorderStyle.SINGLE, size: 4, color: '999999' };
    return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({
      width: { size: W, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: 'F2F2F2', color: 'auto' },
      margins: { top: 60, bottom: 60, left: 100, right: 100 }, borders: { top: b, bottom: b, left: b, right: b },
      children: linhas.map((l) => new Paragraph({ spacing: { line: 220, before: 0, after: 0 }, children: [new TextRun({ text: l.length ? l : ' ', font: 'Courier New', size: 15 })] })),
    })] })] });
  };
  const rot = (s) => new Paragraph({ children: rich(s, { size: 20, b: false }), spacing: { line: 240, before: 160, after: 60 }, keepNext: true });
  const out = [];
  out.push(new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { line: 360, after: 360 },
    children: [run(`APÊNDICE ${numero} – TRECHOS DO CÓDIGO-FONTE DO IMAGEJ E DO METRICMOD`, { b: true })] }));
  const par = (s) => new Paragraph({ children: rich(s), alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, before: 0, after: 0 }, indent: { firstLine: 709 } });
  out.push(par('Este apêndice reproduz, para cada cálculo em que o MetricMod segue o ImageJ, o trecho original do ImageJ 1.54u, em Java, e o trecho correspondente do MetricMod 0.9.1, em JavaScript. Os trechos do ImageJ foram copiados do repositório oficial (https://github.com/imagej/ImageJ, *commit* a376e43, de 23 de outubro de 2026), que é de domínio público; os do MetricMod, dos arquivos codigo-fonte/src/core.js e codigo-fonte/src/app.js do repositório https://github.com/metricmod/metricmod.github.io, sob licença MIT. Os números de linha referem-se a essas versões. Os trechos foram transcritos sem alteração, exceto pela troca de tabulações por espaços e pela remoção do recuo comum a todas as linhas.'));
  out.push(par('A semelhança dos trechos mostra que o método é o mesmo; a igualdade dos resultados, conferida pelo teste indicado em cada item, mostra que a tradução está correta. As diferenças de escrita decorrem da linguagem (por exemplo, *Math.fround* em JavaScript reproduz a aritmética de 32 bits que o tipo *float* faz em Java) e da estrutura de dados (o ImageJ guarda o pixel colorido num inteiro de 32 bits; o MetricMod, em quatro bytes RGBA).'));
  pares.forEach((p, i) => {
    const n = `${numero}.${i + 1}`;
    out.push(new Paragraph({ children: [run(`${n} ${p.t}`, { b: true })], spacing: { line: 360, before: 360, after: 120 }, keepNext: true }));
    out.push(par(p.d));
    p.ij.forEach((s) => { out.push(rot(`**ImageJ 1.54u** – ${s.f}, linhas ${s.a} a ${s.b}`)); out.push(box(dedent(s.code))); });
    p.mm.forEach((s) => { out.push(rot(`**MetricMod 0.9.1** – ${s.f}, ${s.a === s.b ? 'linha ' + s.a : `linhas ${s.a} a ${s.b}`}`)); out.push(box(dedent(s.code))); });
    out.push(new Paragraph({ children: rich(`Teste de equivalência: ${TESTE[i]}, na pasta codigo-fonte/testes.`, { size: 20 }), spacing: { line: 240, before: 80, after: 120 } }));
  });
  return out;
};
