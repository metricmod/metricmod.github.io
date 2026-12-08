// Gera o relatório técnico ABNT (NBR 10719 / 14724 / 6023 / 6024 / 6027 / 6028) do MetricMod.
// Uso: node gerar.js [paginas.json]  (paginas.json traz as páginas do sumário, obtidas na 1ª renderização)
const fs = require('fs');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  Header, PageNumber, TabStopType, PageBreak, ShadingType, VerticalAlign, HeadingLevel, LineRuleType } = D;

const PAG = fs.existsSync(process.argv[2] || '') ? JSON.parse(fs.readFileSync(process.argv[2])) : {};
const PRE = PAG.__pre || 4; // páginas pré-textuais contadas (folha de rosto em diante)
const FONT = 'Arial', W = 9071; // largura útil: 21 − 3 − 2 cm
const L15 = { line: 360, lineRule: LineRuleType.AUTO };

const run = (t, o = {}) => new TextRun({ text: t, font: FONT, size: o.size || 24, bold: o.b, italics: o.i, allCaps: o.caps, superScript: o.sup });
// texto com marcação simples: *itálico* e **negrito**
const rich = (s, o = {}) => {
  const out = []; const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(run(s.slice(last, m.index), o));
    const t = m[0]; out.push(t.startsWith('**') ? run(t.slice(2, -2), { ...o, b: true }) : run(t.slice(1, -1), { ...o, i: true }));
    last = m.index + t.length;
  }
  if (last < s.length) out.push(run(s.slice(last), o));
  return out;
};
const P = (s, o = {}) => new Paragraph({ children: rich(s), alignment: AlignmentType.JUSTIFIED, spacing: { ...L15, before: 0, after: 0 }, indent: { firstLine: 709 }, ...o });
const C = (s, o = {}) => new Paragraph({ children: [run(s, o)], alignment: AlignmentType.CENTER, spacing: { line: o.line || 360, before: 0, after: 0 } });
const blank = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [run('')], spacing: L15 }));
const brk = () => new Paragraph({ children: [new PageBreak()] });
let listaN = 1; const novaLista = () => { listaN++; };
const bullet = (s) => new Paragraph({ children: rich(s), alignment: AlignmentType.JUSTIFIED, spacing: { ...L15, before: 0, after: 0 }, numbering: { reference: 'alin', level: 0, instance: listaN } });

// títulos (NBR 6024): primária negrito maiúsculas; secundária maiúsculas; terciária negrito
const heads = [];
const H1 = (n, t) => { heads.push([1, n, t]); return new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: heads.length > 1, children: [run(`${n} ${t.toUpperCase()}`, { b: true })], spacing: { ...L15, before: 0, after: 360 } }); };
const H2 = (n, t) => { heads.push([2, n, t]); return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(`${n} ${t.toUpperCase()}`)], spacing: { ...L15, before: 360, after: 360 } }); };
const H3 = (n, t) => { heads.push([3, n, t]); return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [run(`${n} ${t}`, { b: true })], spacing: { ...L15, before: 360, after: 360 } }); };
const HN = (t) => new Paragraph({ children: [run(t.toUpperCase(), { b: true })], alignment: AlignmentType.CENTER, spacing: { ...L15, before: 0, after: 360 } });

// tabelas no padrão IBGE: título acima, fonte abaixo, sem bordas laterais
const tabs = []; let nt = 0;
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, line = { style: BorderStyle.SINGLE, size: 8, color: '000000' };
const cellP = (s, al, b) => new Paragraph({ children: rich(String(s), { size: 20, b }), alignment: al, keepNext: true, spacing: { line: 240, before: 40, after: 40 } });
const TAB = (titulo, cols, widths, rows, fonte, align) => {
  nt++; tabs.push([nt, titulo]);
  const sum = widths.reduce((a, b) => a + b, 0), ws = widths.map((w) => Math.round(w * W / sum)); ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
  const al = (i) => (align && align[i]) || (i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER);
  const mk = (r, hdr, last) => new TableRow({ tableHeader: hdr, cantSplit: true, children: r.map((v, i) => new TableCell({
    width: { size: ws[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 30, bottom: 30, left: 80, right: 80 },
    borders: { left: none, right: none, top: hdr ? line : none, bottom: hdr || last ? line : none },
    children: [cellP(v, hdr ? AlignmentType.CENTER : al(i), hdr)] })) });
  return [
    new Paragraph({ children: [run(`Tabela ${nt} – ${titulo}`, { size: 20 })], spacing: { line: 240, before: 360, after: 80 }, keepNext: true }),
    new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [mk(cols, true), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
    new Paragraph({ children: rich(`Fonte: ${fonte}`, { size: 20 }), spacing: { line: 240, before: 80, after: 360 } }),
  ];
};
const FT = 'elaborada pelo autor (2026), com o ImageJ 1.54u compilado do código-fonte oficial.';

/* ======================= PRÉ-TEXTUAIS ======================= */
const capa = [
  C('FERNANDO WILSON DE MORAIS DOURADO', { b: true }),
  ...blank(9),
  C('VERIFICAÇÃO DA EQUIVALÊNCIA ENTRE OS MÉTODOS DE MEDIÇÃO DO METRICMOD E OS DO IMAGEJ', { b: true }),
  ...blank(1),
  C('Relatório técnico de validação de software — versão 0.9.2'),
  ...blank(12),
  C('Brasil'), C('2026'),
];
const rosto = [
  C('FERNANDO WILSON DE MORAIS DOURADO', { b: true }),
  ...blank(9),
  C('VERIFICAÇÃO DA EQUIVALÊNCIA ENTRE OS MÉTODOS DE MEDIÇÃO DO METRICMOD E OS DO IMAGEJ', { b: true }),
  ...blank(1),
  C('Relatório técnico de validação de software — versão 0.9.2'),
  ...blank(3),
  new Paragraph({ indent: { left: 4536 }, alignment: AlignmentType.JUSTIFIED, spacing: { line: 240 }, children: [run('Relatório técnico que documenta, para cada função de medição do MetricMod, o método empregado, sua correspondência com o ImageJ 1.54 ou com a literatura científica, e os resultados dos testes comparativos realizados.', { size: 20 })] }),
  ...blank(8),
  C('Brasil'), C('2026'),
];
const resumo = [
  HN('Resumo'),
  new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 240 }, children: rich('O MetricMod é um aplicativo de medição de imagens científicas que roda no navegador, voltado ao uso em pesquisa e ensino. Este relatório documenta a correspondência entre os métodos de cálculo do MetricMod e os do ImageJ, programa de domínio público mantido pelos *National Institutes of Health* e amplamente citado na literatura. As funções foram separadas em dois grupos. No primeiro, que reúne as medidas geométricas e de intensidade, a leitura das fotos, a conversão para cinza, o limiar de Otsu, a separação de objetos encostados e a subtração de fundo, o MetricMod segue os mesmos algoritmos e convenções do ImageJ 1.54 e foi comparado diretamente com ele, compilado a partir do código-fonte oficial, nas mesmas imagens. Área, perímetro, diâmetros de Feret, circularidade, intensidade média, desvio padrão, densidade integrada, ângulo, perfil de linha, histograma, limiar de Otsu, leitura das fotos, conversão para cinza e subtração de fundo (*rolling ball*) resultaram idênticos. No segundo grupo estão funções que o ImageJ não oferece de forma nativa — contagem de colônias, correção de perspectiva, detecção da fenda em ensaios de cicatrização, detecção da placa e densitometria de bandas. Para elas, o método foi descrito a partir da literatura que o fundamenta e confrontado com valores reais conhecidos e, quando possível, com o procedimento equivalente executado no ImageJ. A contagem de colônias acertou 60 de 60 colônias, contra 56 a 59 do procedimento usual do ImageJ; a densitometria de bandas diferiu no máximo 0,3% do ImageJ; a fenda foi medida com erro de −2,8% e −0,4%. Na janela de Vídeos, cada quadro e o seu horário foram conferidos com o FFmpeg, inclusive em vídeo com taxa de quadros variável e em gravação de tela de 4 850 quadros, e a intensidade ao longo do tempo foi idêntica à do *Plot Z-axis Profile* do ImageJ. Os testes usaram imagens sintéticas com valor real conhecido; a validação com amostras de laboratório está prevista.'),
  }),
  ...blank(1),
  new Paragraph({ spacing: { line: 240 }, children: [run('Palavras-chave: ', { b: true }), run('análise de imagens; ImageJ; validação de software; morfometria; densitometria; vídeo.')] }),
];
const listaTab = () => [HN('Lista de tabelas'), ...tabs.map(([n, t]) => new Paragraph({
  spacing: { line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: 'dot' }], indent: { left: 1134, hanging: 1134 },
  children: [run(`Tabela ${n} – ${t}`), run(`\t${PAG['T' + n] || '0'}`)] }))];
const sumario = () => [HN('Sumário'), ...heads.map(([lv, n, t]) => new Paragraph({
  spacing: { line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: 'dot' }], indent: { left: 851, hanging: 851 },
  children: [run(`${n}`, { b: lv === 1 }), run(`\t${lv === 1 ? t.toUpperCase() : lv === 2 ? t.toUpperCase() : t}`, { b: lv !== 2 }), run(`\t${PAG[n] || '0'}`, { b: lv === 1 })],
 })), new Paragraph({ spacing: { line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: 'dot' }], children: [run('REFERÊNCIAS', { b: true }), run(`\t${PAG.REF || '0'}`, { b: true })] }), new Paragraph({ spacing: { line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: 'dot' }], children: [run('APÊNDICE A – TRECHOS DO CÓDIGO-FONTE DO IMAGEJ E DO METRICMOD', { b: true }), run(`\t${PAG.APA || '0'}`, { b: true })] }), new Paragraph({ spacing: { line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: W, leader: 'dot' }], children: [run('APÊNDICE B – AUTORIA, USO DE INTELIGÊNCIA ARTIFICIAL E LICENÇAS', { b: true }), run(`\t${PAG.APB || '0'}`, { b: true })] })];

/* ======================= TEXTO ======================= */
const T = [];
T.push(H1('1', 'Introdução'));
T.push(P('O ImageJ é um programa de processamento e análise de imagens científicas desenvolvido por Wayne Rasband nos *National Institutes of Health* (NIH) dos Estados Unidos e distribuído em domínio público. Em mais de duas décadas, tornou-se uma das ferramentas mais citadas em biologia, agronomia e ciência dos materiais (SCHNEIDER; RASBAND; ELICEIRI, 2012). Por isso, seus algoritmos funcionam, na prática, como referência para quem mede imagens.'));
T.push(P('O MetricMod é um aplicativo de medição de imagens que roda no navegador, em computador ou celular, com fluxos guiados e protocolos já configurados para tarefas comuns de laboratório. Ele foi desenvolvido por Fernando Wilson de Morais Dourado, com auxílio de um assistente de programação baseado em inteligência artificial (Claude, da Anthropic), conforme a declaração do Apêndice B, e não é afiliado ao NIH nem ao projeto ImageJ. Seus cálculos foram escritos em JavaScript seguindo as convenções documentadas e o código-fonte aberto do ImageJ 1.54 — alguns trechos, como a subtração de fundo e o traçado de contorno, são traduções diretas desse código, que é de domínio público —, e as funções que o ImageJ não possui foram implementadas a partir de métodos publicados.'));
T.push(P('Um programa de medição usado em pesquisa precisa mostrar de onde vêm seus números. Este relatório responde a duas perguntas para cada função: qual método é usado e que evidência há de que ele produz o resultado esperado.'));
T.push(H1('2', 'Objetivo'));
T.push(P('Documentar os métodos de cálculo do MetricMod 0.9.2 e demonstrar, por testes comparativos reprodutíveis, que:'));
T.push(bullet('as funções que existem no ImageJ produzem os mesmos resultados que ele nas mesmas imagens; e'));
T.push(bullet('as funções que não existem no ImageJ seguem métodos publicados e medem corretamente valores reais conhecidos, comparando-as, quando possível, com o procedimento equivalente no ImageJ.'));

T.push(H1('3', 'Materiais e métodos da verificação'));
T.push(H2('3.1', 'Software de referência'));
T.push(P('Foi usado o ImageJ 1.54u, compilado a partir do código-fonte oficial e executado sem interface gráfica por meio de macros (linguagem de macros do ImageJ). As macros desenham as formas de teste, executam os comandos de medição (*Measure*, *Analyze Particles*, *Set Measurements*, *setAutoThreshold*, *Watershed*, *Subtract Background*) e gravam os resultados em arquivo. O mesmo arquivo de imagem é então medido pelo núcleo de cálculo do MetricMod (arquivo core.js) e os números são comparados. A autoria, a declaração de uso de inteligência artificial e a lista de todos os programas usados, com versões e licenças, estão no Apêndice B.'));
T.push(H2('3.2', 'Imagens de teste'));
T.push(P('Foram usadas imagens sintéticas, geradas por computador, porque nelas o valor real é conhecido de antemão: a área de uma elipse desenhada, o número de colônias colocadas numa placa, a largura de uma fenda, a proporção de tinta em cada banda de um gel. As imagens incluem situações difíceis de propósito: desfoque, iluminação irregular, objetos encostados, objetos com parte da cor do fundo e fotos tiradas em ângulo. Para as comparações de cor e intensidade foram usados arquivos PNG (sem perda), para que a compressão JPG não introduzisse diferenças.'));
T.push(H2('3.3', 'Critérios de comparação'));
T.push(P('Para cada medida calculou-se o erro relativo, (valor MetricMod − valor de referência) ÷ valor de referência × 100. A referência é o ImageJ, quando a função existe nele, ou o valor real da imagem sintética. Considerou-se **idêntico** o resultado igual na precisão em que o ImageJ o informa (quatro casas decimais).'));
T.push(H2('3.4', 'Classificação das funções'));
T.push(P('Cada função foi classificada em uma de três categorias: **mesmo método do ImageJ**, quando o MetricMod reproduz o algoritmo e a convenção do ImageJ e o resultado foi comparado diretamente; **mesmo princípio do ImageJ**, quando o objetivo e a ideia são os mesmos, mas a implementação difere; e **baseado na literatura**, quando o ImageJ não possui a função de forma nativa e o método vem de publicação científica. A Tabela 1 resume a classificação. Para as funções da categoria **mesmo método do ImageJ**, o Apêndice A reproduz, lado a lado, o trecho original do código-fonte do ImageJ e o trecho correspondente do MetricMod, com arquivo e linhas de origem.'));
T.push(...TAB('Correspondência entre as funções do MetricMod e o ImageJ',
  ['Função do MetricMod', 'Equivalente no ImageJ', 'Categoria'], [34, 40, 26], [
    ['Área (contorno, polígono, retângulo, elipse)', 'Seleções de área + Measure', 'Mesmo método'],
    ['Perímetro, Feret, Feret mínimo, circularidade', 'Measure / Analyze Particles', 'Mesmo método'],
    ['Detectar objetos', 'Threshold (Otsu) + Analyze Particles', 'Mesmo método'],
    ['Separar objetos encostados', 'Process › Binary › Watershed', 'Mesmo método'],
    ['Intensidade (média, desvio, mín., máx., IntDen, RawIntDen)', 'Measure', 'Mesmo método'],
    ['Conversão de cor para cinza', 'Image › Type › 8-bit (sem ponderação)', 'Mesmo método'],
    ['Ângulo', 'Ferramenta Angle', 'Mesmo método'],
    ['Escala e unidades', 'Analyze › Set Scale', 'Mesmo método'],
    ['Leitura de TIFF calibrado', 'File › Open (TIFF do ImageJ)', 'Mesmo método'],
    ['Perfil de linha e histograma', 'Plot Profile / Histogram', 'Mesmo método'],
    ['Girar, espelhar, recortar', 'Image › Transform / Crop', 'Mesmo método'],
    ['Corrigir iluminação (subtrair fundo)', 'Process › Subtract Background', 'Mesmo método'],
    ['Cobertura, critérios escuro e claro', 'Threshold (Otsu) + % Area', 'Mesmo método'],
    ['Vídeos: intensidade ao longo do tempo', 'Image › Stacks › Plot Z-axis Profile', 'Mesmo método'],
    ['CTCF (fluorescência corrigida)', 'Measure + cálculo manual', 'Mesmo princípio'],
    ['Bandas de gel', 'Analyze › Gels / Measure', 'Mesmo princípio'],
    ['Cobertura, critérios verde e diferente do fundo', 'Threshold + % Area', 'Mesmo princípio'],
    ['Área por clique e contorno magnético', 'Wand Tool (parcial)', 'Baseado na literatura'],
    ['Contagem de colônias', 'Sem comando nativo', 'Baseado na literatura'],
    ['Detecção da placa de Petri', 'Sem comando nativo', 'Baseado na literatura'],
    ['Correção de perspectiva', 'Sem comando nativo', 'Baseado na literatura'],
    ['Fenda de cicatrização', 'Plugin externo (Wound_healing_size_tool)', 'Baseado na literatura'],
    ['Vídeos: leitura dos quadros e horários', 'File › Import › Movie (FFMPEG), plugin externo', 'Baseado na literatura (norma ISO)'],
    ['Vídeos: rastreamento manual', 'Plugins externos (Manual Tracking, MTrackJ)', 'Baseado na literatura'],
  ], 'elaborada pelo autor (2026).'));

T.push(H1('4', 'Funções com o mesmo método do ImageJ'));
T.push(H2('4.1', 'Medidas geométricas'));
T.push(P('A conversão de um contorno em pixels segue a regra do ImageJ: um pixel pertence à região quando o seu centro está dentro do contorno, com o mesmo critério de desempate para centros exatamente sobre a borda usado na classe *PolygonFiller* do ImageJ. A área é o número de pixels multiplicado pelo quadrado do tamanho do pixel. O perímetro dos objetos detectados é calculado sobre o contorno traçado pelas bordas dos pixels, com correção dos cantos, como no ImageJ. O comprimento e a largura são os diâmetros de Feret máximo e mínimo, calculados sobre o fecho convexo. A circularidade é 4π × área ÷ perímetro² (FERREIRA; RASBAND, 2012). O perímetro de elipses usa a aproximação de Ramanujan (RAMANUJAN, 1914), também usada pelo ImageJ.'));
T.push(P('Elipses e retângulos desenhados na tela seguem as seleções do ImageJ: os cantos são levados a pixels inteiros, como no *makeOval* e no *makeRectangle*, e, na elipse, um pixel pertence à região quando o seu centro satisfaz (x − a)²/a² + (y − b)²/b² ≤ 1, com a e b iguais à metade da largura e da altura, a mesma regra da classe *OvalRoi*. O Feret e o Feret mínimo da elipse são o maior e o menor lado da caixa, como no ImageJ. Em três elipses e três retângulos desenhados na tela, um deles com cantos em coordenadas fracionárias, área, perímetro, Feret, Feret mínimo e intensidade média foram idênticos aos do ImageJ com os mesmos cantos, até a sexta casa decimal (por exemplo, 73 570 pixels e perímetro de 1 015,197361 pixels nos dois, para uma elipse de 402 × 233).'));
T.push(P('Para o teste, uma macro desenhou seis formas (Tabela 2) numa imagem de 600 × 400 pixels, entre elas uma elipse com furo, um polígono côncavo e um retângulo girado 30°. O ImageJ mediu as formas com *Analyze Particles* e o MetricMod mediu o mesmo arquivo.'));
T.push(...TAB('Medidas geométricas: ImageJ 1.54u × MetricMod (pixels)',
  ['Forma', 'Área IJ / MM', 'Perímetro IJ / MM', 'Feret IJ / MM', 'Feret mín. IJ / MM'], [26, 18, 22, 17, 17], [
    ['Elipse 120 × 80', '7548 / 7548', '333,806 / 333,806', '120,416 / 120,416', '80,000 / 80,000'],
    ['Elipse 70 × 140 com furo', '7708 / 7708', '356,149 / 356,149', '140,228 / 140,228', '70,000 / 70,000'],
    ['Quadrilátero irregular', '14845 / 14845', '520,919 / 520,919', '174,929 / 174,929', '121,531 / 121,531'],
    ['Retângulo girado 30°', '4840 / 4840', '408,701 / 408,701', '164,657 / 164,657', '31,257 / 31,257'],
    ['Polígono côncavo', '6100 / 6100', '388,617 / 388,617', '121,824 / 121,824', '86,145 / 86,145'],
    ['Círculo de diâmetro 60', '2828 / 2828', '197,238 / 197,238', '61,221 / 61,221', '60,000 / 60,000'],
    ['**Maior diferença**', '**0%**', '**0%**', '**0%**', '**0%**'],
  ], FT));
T.push(P('Área, perímetro e diâmetros de Feret foram idênticos nas seis formas, na precisão em que o ImageJ os informa; a circularidade também. O perímetro do contorno traçado depende de onde o traçado começa, porque a correção de cantos é contada de forma alternada ao longo do contorno; por isso o MetricMod começa o traçado no mesmo ponto e na mesma direção do *Analyze Particles* (classe *Wand*): na borda direita da primeira sequência de pixels do objeto, descendo. Num polígono desenhado com vértices em coordenadas fracionárias, o ImageJ e o MetricMod contaram os mesmos 4812 pixels, com perímetro 282,323, Feret 103,6589 e Feret mínimo 75,9940 em ambos. Em seleções à mão livre, o perímetro segue a regra do ImageJ: média móvel de 3 pontos ao longo do traçado e segmento de fechamento sem suavização; numa seleção de 140 pontos, área (71 566 pixels), perímetro (1077,880), Feret e Feret mínimo foram iguais aos do ImageJ, assim como o comprimento de uma linha à mão livre de 60 pontos (503,404). As diferenças, menores que 0,00001%, vêm de o ImageJ guardar as coordenadas com precisão simples.'));
T.push(H2('4.2', 'Intensidade'));
T.push(P('Em fotos coloridas, a intensidade de cada pixel é o cinza (R + G + B) ÷ 3, arredondado, que é a conversão padrão do ImageJ. Em arquivos TIFF de 8, 16 ou 32 bits são usados os valores originais. São calculados média, desvio padrão (com n − 1), mínimo, máximo, densidade integrada (área × média) e densidade integrada bruta (soma dos valores). Os ajustes de brilho e contraste da tela não alteram esses valores. A Tabela 3 mostra o teste em três regiões de uma mesma imagem.'));
T.push(...TAB('Intensidade: ImageJ 1.54u × MetricMod',
  ['Região', 'Área (px)', 'Média', 'Desvio', 'Mín. / Máx.', 'IntDen', 'Diferença'], [16, 12, 12, 12, 13, 15, 12], [
    ['Elipse 1', '18860', '100,1421', '60,2821', '67 / 238', '1 888 680', '0%'],
    ['Elipse 2', '73389', '91,8077', '11,2796', '83 / 239', '6 737 678', '0%'],
    ['Polígono', '27000', '133,5206', '78,3782', '66 / 239', '3 605 057', '0%'],
  ], FT + ' Valores iguais nos dois programas, com diferença de 0% em todas as colunas.'));
T.push(P('A conversão para cinza foi conferida pixel a pixel em sete imagens de teste, somando 6,70 milhões de pixels: todos os valores do MetricMod foram iguais aos gerados pelo comando *8-bit* do ImageJ (Tabela 4).'));
T.push(H2('4.3', 'Limiar de Otsu e detecção de objetos'));
T.push(P('Para separar objeto e fundo, o MetricMod usa o método de Otsu (OTSU, 1979), que escolhe o limiar que maximiza a variância entre as duas classes do histograma, com a mesma formulação do ImageJ. Na detecção de objetos, o histograma é o da distância de cor de cada pixel até a cor do fundo; a Tabela 4 compara o limiar calculado sobre o mesmo histograma de cinza.'));
T.push(...TAB('Conversão para cinza e limiar de Otsu: ImageJ 1.54u × MetricMod',
  ['Imagem', 'Pixels', 'Cinza diferente', 'Otsu ImageJ', 'Otsu MetricMod'], [28, 18, 18, 18, 18], [
    ['Sementes e folha (foto-teste)', '1 760 000', '0', '160', '160'],
    ['Placa de colônias', '1 540 000', '0', '86', '86'],
    ['Placa com luz irregular', '1 540 000', '0', '76', '76'],
    ['Cicatrização (fenda)', '540 000', '0', '132', '132'],
    ['Gel de eletroforese', '150 000', '0', '198', '198'],
    ['Objeto com metade da cor do fundo', '630 000', '0', '156', '156'],
    ['Objetos encostados (binária)', '540 000', '0', '238', '73*'],
  ], FT + ' (*) Imagem com só dois tons (73 e 239): qualquer limiar entre eles separa os mesmos pixels; o resultado da segmentação é igual.'));
T.push(H2('4.4', 'Separação de objetos encostados'));
T.push(P('A separação segue o princípio do comando *Watershed* binário do ImageJ: calcula-se, para cada pixel do objeto, a distância até o fundo (BORGEFORS, 1986), e a inundação parte dos pontos mais centrais; onde duas regiões com centros distintos se encontram, forma-se a linha divisória (BEUCHER; MEYER, 1993). Numa imagem com pares, trios e objetos de tamanhos diferentes encostados, o ImageJ separou 18 objetos e o MetricMod também separou 18; sem separação, ambos encontram 8 regiões.'));
T.push(H2('4.5', 'Ângulo, escala e demais funções'));
T.push(P('O ângulo entre dois segmentos com vértice comum foi idêntico ao da ferramenta *Angle* do ImageJ (72,3499° nos dois). A escala é definida como no comando *Set Scale*: comprimento da linha em pixels dividido pela medida real; área usa o fator ao quadrado. Arquivos TIFF salvos pelo ImageJ com calibração abrem com a mesma escala (80 px/mm no teste), e 17 variações de TIFF (sem compressão, LZW, PackBits e Deflate; 1, 8, 16 e 32 bits; paleta; faixas, blocos e várias páginas) foram lidas com valores idênticos aos do arquivo original; nas de 1, 16 e 32 bits e com paleta, os valores também foram comparados com os lidos pelo ImageJ e foram iguais. Fotos JPG e PNG são decodificadas pelo navegador sem conversão de perfil de cor: em seis imagens (6,16 milhões de pixels), o cinza resultante no Google Chrome foi idêntico ao do comando *8-bit* do ImageJ. Partes transparentes de PNG são compostas sobre fundo branco (valor = cor × alfa + 255 × (1 − alfa), arredondado), como o ImageJ faz; em PNG colorido e com paleta com transparência, em PNG entrelaçado e em PNG de 16 bits em cinza — este lido pelo próprio MetricMod, porque o navegador o reduziria a 8 bits —, os valores foram idênticos aos do ImageJ. Giros de 90° e espelhamentos repetidos devolveram a imagem original pixel a pixel. O perfil de linha amostra a intensidade a cada pixel com interpolação bilinear, como o *Plot Profile* com linha de 1 pixel; em fotos coloridas, o valor de cada pixel é (R + G + B) ÷ 3 sem arredondamento, como o ImageJ faz no perfil. Em três linhas (horizontal, vertical e inclinada, com pontas em coordenadas fracionárias), os 1 014 valores coincidiram com os do ImageJ até a sexta casa decimal; os histogramas da foto inteira e de uma elipse foram idênticos. A coordenada inteira corresponde, no ImageJ, ao centro do pixel e, no MetricMod, ao canto; a comparação considera esse deslocamento de meio pixel.'));

T.push(H2('4.6', 'Subtração de fundo (correção de iluminação)'));
T.push(P('A correção de iluminação irregular é o algoritmo *rolling ball* (STERNBERG, 1983) do comando *Subtract Background* do ImageJ, traduzido do código-fonte (classe *BackgroundSubtracter*) com a mesma sequência de passos — suavização 3 × 3, redução da imagem, rolagem da bola, ampliação por interpolação bilinear e subtração — e com a mesma aritmética de ponto flutuante de 32 bits, para que os arredondamentos coincidam. Em fotos coloridas, cada canal é tratado separadamente, como na opção *Separate colors*. A correção é usada nas detecções e na cobertura; as medidas de intensidade continuam sendo feitas na foto original, e a contagem de colônias não a usa, porque seu modelo de cor já compara cada colônia com o anel de fundo em volta (seção 6.1).'));
T.push(P('A Tabela 5 mostra a comparação com o ImageJ em dez situações, com raios que acionam os quatro níveis de redução da imagem usados pelo algoritmo (1, 2, 4 e 8).'));
T.push(...TAB('Subtração de fundo (rolling ball): ImageJ 1.54u × MetricMod',
  ['Imagem e opção', 'Raios', 'Valores comparados', 'Valores diferentes'], [40, 18, 24, 18], [
    ['Placa com luz irregular, cinza, fundo escuro', '5, 20, 60, 150', '4 × 1 540 000', '0'],
    ['Sementes e folha, cinza, fundo claro', '5, 20, 60, 150', '4 × 1 760 000', '0'],
    ['Placa com luz irregular, cor, canais separados', '60', '3 × 1 540 000', '0'],
    ['Sementes e folha, cor, canais separados, fundo claro', '80', '3 × 1 760 000', '0'],
  ], FT));
T.push(P('Na placa com luz irregular, o desvio padrão do ágar, medido em 10 607 pontos afastados das colônias, caiu de 8,06 para 2,42 níveis de cinza com a correção (raio de 70 pixels, o padrão do MetricMod para essa foto).'));

T.push(H1('5', 'Funções com o mesmo princípio do ImageJ'));
T.push(H2('5.1', 'Fluorescência total corrigida da célula'));
T.push(P('A fluorescência total corrigida da célula (CTCF) é calculada como densidade integrada da célula − área da célula × intensidade média do fundo (McCLOY et al., 2014). É o mesmo cálculo que se faz manualmente com os valores do *Measure* do ImageJ; como a densidade integrada, a área e a média são idênticas às do ImageJ (seção 4.2), o CTCF também é.'));
T.push(H2('5.2', 'Densitometria de bandas de gel'));
T.push(P('Para cada banda, o fundo é estimado numa moldura de 2 pixels em volta do retângulo; a densidade é a soma de (intensidade − fundo) dentro do retângulo, com a imagem invertida quando as bandas são escuras. Usa-se a média aparada da moldura (sem os 25% de valores mais baixos e mais altos), para que uma banda vizinha ou uma mancha não altere o fundo. O procedimento segue o recomendado para densitometria com subtração de fundo local (GASSMANN et al., 2009). Para comparação, o mesmo cálculo foi feito no ImageJ com *Measure* (densidade integrada bruta do retângulo menos área × média da moldura), num gel sintético com quatro bandas de proporção real conhecida (Tabela 6).'));
T.push(...TAB('Densitometria de bandas: valor real × ImageJ 1.54u × MetricMod',
  ['Banda', 'Proporção real', 'ImageJ', 'MetricMod', 'MetricMod × ImageJ'], [16, 21, 21, 21, 21], [
    ['1', '1', '1,000', '1,000', '—'],
    ['2', '2', '2,003', '2,006', '+0,14%'],
    ['3', '0,5', '0,501', '0,501', '+0,04%'],
    ['4', '1,5', '1,501', '1,505', '+0,29%'],
  ], FT + ' Proporções relativas à banda 1.'));
T.push(P('Os dois programas recuperaram as proporções reais com erro de até 0,4%, e diferiram entre si no máximo 0,3%. A diferença vem do uso da média aparada no fundo. O comando *Gels* do ImageJ, que mede a área sob o pico do perfil da faixa, não foi usado na comparação por depender de traçado manual da linha de base.'));
T.push(H2('5.3', 'Porcentagem de cobertura'));
T.push(P('A cobertura é a fração de pixels considerados cobertos na área analisada, o mesmo que o valor *% Area* do ImageJ após um limiar. Nos critérios **mais escuro** e **mais claro**, usa-se o cinza do ImageJ e o limiar de Otsu do seu histograma, calculado só dentro da área analisada, exatamente como o *setAutoThreshold("Otsu")* e *("Otsu dark")* do ImageJ fazem quando há uma seleção. Em quatro fotos de teste e numa elipse desenhada, as porcentagens foram idênticas às do ImageJ até a sexta casa decimal (por exemplo, 9,901761% na foto de sementes e 99,337775% na elipse, com o mesmo limiar, 147). No critério **verde** usa-se o índice de verde em excesso, 2G − R − B (WOEBBECKE et al., 1995), o mesmo usado pelo Canopeo, ferramenta validada para medir cobertura vegetal (PATRIGNANI; OCHSNER, 2015); no critério **diferente do fundo**, a distância de cor até a cor da borda da foto. Nesses dois, o limiar também é o de Otsu, mas sobre valores que o ImageJ não calcula de forma nativa.'));
T.push(H1('6', 'Funções baseadas na literatura'));
T.push(P('As funções desta seção não existem como comando nativo do ImageJ. Para cada uma, indica-se o método publicado em que se baseia, a ferramenta já validada usada como comparativo e o resultado do teste com valor real conhecido. A Tabela 7 resume a correspondência.'));
T.push(...TAB('Funções sem comando nativo no ImageJ: base científica e comparativo',
  ['Função', 'Método e referência', 'Ferramenta validada usada como comparativo', 'Princípio em comum'], [17, 29, 27, 27], [
    ['Contagem de colônias', 'Modelo de cor CIELAB com anel de fundo; contagem de aglomerados por área', 'OpenCFU (GEISSMANN, 2013); macro Cell Colony Edge (CHOUDHRY, 2016)', 'Segmentação, filtro por tamanho e forma, separação de colônias unidas'],
    ['Detecção da placa', 'Transformada de Hough para círculos (KIMME; BALLARD; SKLANSKY, 1975)', 'OpenCFU (GEISSMANN, 2013)', 'Localizar a placa antes de contar'],
    ['Correção de perspectiva', 'Homografia por transformação linear direta (HARTLEY; ZISSERMAN, 2004)', 'Referência de geometria projetiva', 'Retificar o plano a partir de 4 pontos'],
    ['Fenda de cicatrização', 'Desvio padrão local + Otsu', 'Wound_healing_size_tool (SUAREZ-ARNEDO et al., 2020); TScratch (GEBÄCK et al., 2009)', 'A fenda é a região de baixa variância entre camadas de células'],
    ['Área por clique', 'Força de borda (Sobel) e watershed com marcadores (BEUCHER; MEYER, 1993)', 'Wand Tool do ImageJ', 'Crescimento de região a partir de um clique'],
    ['Contorno magnético', 'Caminho de menor custo (MORTENSEN; BARRETT, 1995)', 'Intelligent scissors / livewire', 'Contorno que segue a borda mais forte'],
  ], 'elaborada pelo autor (2026), a partir das referências citadas.'));
T.push(H2('6.1', 'Contagem de colônias'));
T.push(P('O usuário clica em três colônias de exemplo. De cada uma, o MetricMod aprende a cor média e a variação de cor no espaço CIELAB, a cor do fundo num anel de 3 a 8 pixels em volta, a área e a circularidade. Um pixel é marcado como colônia quando está dentro da tolerância de cor de algum exemplo e mais próximo da cor da colônia do que da cor do fundo. As regiões são filtradas por tamanho e forma, e regiões grandes e irregulares são contadas como colônias unidas, pela área dividida pela área típica. A ideia de segmentar, filtrar por tamanho e forma e tratar colônias unidas é a mesma do OpenCFU (GEISSMANN, 2013), cujo artigo compara o programa com uma macro do ImageJ e com contagem manual.'));
T.push(P('Para comparação, o procedimento usual de contagem no ImageJ (conversão para 8 bits, limiar de Otsu, *Analyze Particles* com área mínima de 30 pixels e circularidade de 0,5 a 1, dentro da placa demarcada à mão) foi aplicado às mesmas imagens, com e sem *Watershed* (Tabela 8). A placa tem 60 colônias do tipo-alvo, incluindo três pares encostados, e 15 colônias de outro tipo que não devem ser contadas.'));
T.push(...TAB('Contagem de colônias: valor real × ImageJ 1.54u × MetricMod',
  ['Imagem', 'Real', 'ImageJ (limiar + partículas)', 'ImageJ + Watershed', 'MetricMod'], [28, 12, 22, 20, 18], [
    ['Placa com luz uniforme', '60', '56', '59', '60'],
    ['Placa com luz irregular', '60', '56', '59', '60'],
  ], FT + ' No ImageJ a placa foi demarcada manualmente; no MetricMod, detectada automaticamente.'));
T.push(P('O MetricMod contou as 60 colônias nas duas imagens, sem incluir as 15 de outro tipo, e separou os três pares encostados. O procedimento do ImageJ também não incluiu as colônias de outro tipo, mas contou 56 sem separação e 59 com *Watershed*.'));
T.push(H2('6.2', 'Detecção da placa'));
T.push(P('A placa é encontrada pela transformada de Hough para círculos, com votos na direção do gradiente (KIMME; BALLARD; SKLANSKY, 1975). Só é aceito um círculo cuja borda aparece em pelo menos 60% da volta. Na imagem de teste, com centro real em (700; 550) e raio externo de 494,5 pixels (borda do aro), a placa foi detectada em (700,5; 550,5) com raio de 501 pixels (+1,3%). O usuário pode mover e redimensionar a placa antes da contagem.'));
T.push(H2('6.3', 'Correção de perspectiva'));
T.push(P('Os quatro cantos de um retângulo de medida conhecida, fotografado em ângulo, definem uma homografia calculada pela transformação linear direta (HARTLEY; ZISSERMAN, 2004). A foto é reamostrada com interpolação bilinear de modo que o retângulo volte às proporções reais, e a escala passa a ser a do retângulo. No teste, um objeto de área real 2,565 cm² fotografado em ângulo mediu 2,681 cm² sem correção (+4,5%) e 2,598 cm² com correção (+1,3%). A correção vale para objetos no mesmo plano do retângulo.'));
T.push(H2('6.4', 'Fenda em ensaios de cicatrização'));
T.push(P('Em ensaios de cicatrização (*scratch assay*), a fenda é a região lisa entre as camadas de células. O MetricMod calcula o desvio padrão local do cinza, separa liso de texturizado pelo limiar de Otsu e refina a borda com uma janela menor. É o mesmo princípio do plugin *Wound_healing_size_tool* para ImageJ, que parte da observação de que os pixels da fenda têm intensidades muito parecidas e os da camada de células variam mais (SUAREZ-ARNEDO et al., 2020); o TScratch segue a mesma linha, com outra medida de textura (GEBÄCK et al., 2009). O fechamento é (área no tempo 0 − área no tempo t) ÷ área no tempo 0 × 100.'));
T.push(...TAB('Fenda de cicatrização: valor real × MetricMod',
  ['Imagem', 'Área real (px)', 'MetricMod (px)', 'Erro'], [40, 20, 20, 20], [
    ['Fenda 1 (900 × 600 px)', '72 167', '70 177', '−2,8%'],
    ['Fenda 2 (900 × 600 px)', '54 000', '53 772', '−0,4%'],
    ['Fechamento, largura de 220 para 110 px', '≈ 50%', '50,2%', '—'],
  ], 'elaborada pelo autor (2026).'));
T.push(P('O plugin *Wound_healing_size_tool* não foi executado nas mesmas imagens porque não faz parte da distribuição do ImageJ; a comparação direta com ele está prevista para a etapa de validação com imagens de laboratório.'));
T.push(H2('6.5', 'Área por clique e contorno magnético'));
T.push(P('Na área por clique, a força de borda é calculada pelo operador de Sobel e a região cresce a partir do ponto clicado; a borda final é posicionada por watershed com marcadores (BEUCHER; MEYER, 1993). O contorno magnético liga pontos clicados pelo caminho de menor custo sobre a força de borda (MORTENSEN; BARRETT, 1995). Ambos geram um contorno que é medido como área desenhada, com a mesma regra de pixels do ImageJ (seção 4.1). A Tabela 10 mostra os testes.'));
T.push(...TAB('Contorno por clique e magnético: valor real × MetricMod',
  ['Teste', 'Valor real', 'MetricMod', 'Erro'], [46, 18, 18, 18], [
    ['Elipses (feijões) com desfoque, por clique', 'área geométrica', '—', '+1,1% a +1,4%'],
    ['Mesmo teste com limiar simples', 'área geométrica', '—', '+1,5% a +1,9%'],
    ['Objeto com metade da cor do fundo, por clique', '122 485 px', '121 074 px', '−1,2%'],
    ['Mesmo objeto com limiar por cor', '122 485 px', '—', '−17,9%'],
    ['Contorno magnético (feijão)', '16 415 px', '16 622 px', '+1,3%'],
  ], 'elaborada pelo autor (2026).'));

T.push(H2('6.6', 'Recorte por inteligência artificial (opcional)'));
T.push(P('A ferramenta **IA: clique inteligente** usa o SlimSAM (CHEN et al., 2023), versão compactada do Segment Anything (KIRILLOV et al., 2023), executado no próprio navegador pela biblioteca Transformers.js: a partir dos pontos clicados (objeto e fundo), o modelo devolve a máscara do objeto. **Remover fundo (IA)** acha os objetos pela detecção clássica (seção 4.3) e refina o contorno de cada um com o mesmo modelo; se a IA devolver uma região mais de três vezes maior ou menor que a detectada, mantém-se o contorno da detecção. A IA produz apenas a máscara: área, perímetro, Feret e intensidade são medidos com as regras do ImageJ (seção 4). Um segundo modelo, o BiRefNet lite, foi testado para separar o fundo, mas excedeu a memória do navegador ao processar a imagem e não foi incluído.'));
T.push(P(`A Tabela ${11} compara, na foto de exemplo de sementes e folha, a máscara da IA com a do clique no objeto, método validado na seção 6.5, clicando no mesmo ponto de cada objeto. A sobreposição é a interseção dividida pela união das duas máscaras.`.replace('${11}','11')));
T.push(...TAB('Recorte por IA (SlimSAM) × clique no objeto, foto de exemplo de 1200 × 825 pixels',
  ['Objeto', 'Clique no objeto (px)', 'IA (px)', 'Diferença', 'Sobreposição'], [16, 24, 20, 20, 20], [
    ['1', '9 356', '9 233', '−1,31%', '0,982'],
    ['2 (folha)', '65 132', '64 852', '−0,43%', '0,994'],
    ['3', '12 176', '12 059', '−0,96%', '0,987'],
    ['4', '7 875', '7 820', '−0,70%', '0,980'],
  ], 'elaborada pelo autor (2026), no Google Chrome com WebGPU.'));
T.push(P('A IA concordou com o método validado com sobreposição de 0,980 a 0,994 e área até 1,3% menor. Como o resultado de um modelo treinado pode variar com o tipo de foto, a ferramenta é opcional, o contorno deve ser conferido e pode ser corrigido com cliques de objeto e de fundo ou com Ajustar contorno.'));

T.push(H1('7', 'Funções de vídeo'));
T.push(P('A janela de Vídeos abre vídeos MP4 e WebM, pilhas TIFF e sequências de imagens e permite percorrê-los quadro a quadro, medir a intensidade de uma região ao longo do tempo, rastrear pontos à mão e extrair quadros como fotos. As medidas feitas num quadro extraído usam as mesmas funções da seção 4. Esta seção trata do que é próprio do vídeo: obter o quadro certo, com o horário certo, e calcular as séries ao longo do tempo.'));
T.push(H2('7.1', 'Leitura dos quadros e dos horários'));
T.push(P('O ImageJ não lê MP4 de forma nativa; para isso, usa-se o plugin externo de importação pelo FFmpeg, ou converte-se antes o vídeo em sequência de imagens. No MetricMod, o arquivo MP4 é lido pelo próprio aplicativo, conforme a norma do formato de arquivo de mídia da ISO (ISO/IEC 14496-12), e os quadros são decodificados pela interface WebCodecs do navegador (W3C, 2025). Das tabelas do arquivo vêm, para cada quadro, a posição, o tamanho, se é quadro-chave e o horário de apresentação, em microssegundos; a ordem de exibição é a dos horários, e não a de decodificação, que difere em vídeos com quadros bidirecionais. A rotação gravada no arquivo, comum em vídeos de celular, é aplicada ao quadro. Arquivos MP4 fragmentados, gerados por gravadores de tela e por alguns celulares, têm as tabelas divididas em fragmentos; cada fragmento é lido e somado aos anteriores. Para ir a um quadro qualquer, decodifica-se a partir do quadro-chave anterior. O horário de cada quadro é o do arquivo, e não o número do quadro dividido por uma taxa nominal, o que importa em vídeos de celular, que costumam ter taxa variável. Em pilhas TIFF salvas pelo ImageJ, o intervalo entre quadros é lido do próprio arquivo.'));
T.push(P(`A referência para o teste foi o FFmpeg, ferramenta de código aberto usada pelo próprio plugin de importação do ImageJ: o ffprobe informou os horários e os quadros-chave, e o ffmpeg extraiu os quadros. Os vídeos de teste foram gerados a partir de 60 imagens sintéticas, cada uma com um código que identifica o número do quadro, o que permite saber se o quadro mostrado é o pedido. Também foi usada uma gravação de tela real, de 1 536 × 864 pixels e 4 850 quadros. A Tabela ${12} mostra os resultados no Google Chrome.`.replace('${12}','12')));
T.push(...TAB('Leitura de vídeo: MetricMod × FFmpeg',
  ['Teste', 'Arquivo', 'Resultado'], [34, 34, 32], [
    ['Quadro mostrado é o pedido (acesso em ordem aleatória)', 'MP4 H.264, 60 quadros, com quadros bidirecionais', '11 de 11'],
    ['Quadro mostrado é o pedido (passada completa)', 'O mesmo', '60 de 60'],
    ['Horários × ffprobe', 'MP4 com taxa variável, 61 quadros', 'diferença máxima 0 s'],
    ['Horários e quadros-chave × ffprobe', 'MP4 AV1, 60 quadros', 'diferença máxima 0 s'],
    ['Rotação gravada no arquivo (90°)', 'MP4 H.264 de 320 × 240', 'quadro 240 × 320, igual ao original girado¹'],
    ['Quadros, posição, tamanho, quadros-chave e horários × ffprobe', 'MP4 fragmentado, 60 quadros', '60 de 60; diferença máxima 4 × 10⁻¹⁶ s'],
    ['Os mesmos itens', 'Gravação de tela real, MP4 fragmentado, 4 850 quadros', '4 850 de 4 850; diferença máxima 3,3 × 10⁻⁷ s'],
    ['Quadros 0, 1 000, 2 500 e 4 849 × quadros extraídos pelo ffmpeg', 'A mesma gravação', 'cada um igual ao quadro de mesmo número¹'],
  ], 'elaborada pelo autor (2026). ¹ Diferença média de 0,9 a 1,7 em 255 níveis por canal, que corresponde à conversão de cores feita por cada decodificador.'));
T.push(P('O quadro mostrado foi sempre o pedido, e os horários coincidiram com os do arquivo. As pequenas diferenças de cor vêm da conversão do formato de cor do vídeo para RGB, que cada decodificador faz com arredondamentos próprios; por isso, medidas de intensidade absoluta devem ser feitas, de preferência, em pilhas TIFF ou sequências de imagens sem compressão.'));
T.push(H2('7.2', 'Intensidade ao longo do tempo'));
T.push(P(`Para cada quadro, a intensidade da região escolhida (retângulo ou elipse) é calculada pelas mesmas funções da seção 4.2, com a máscara da seção 4.1, o que corresponde ao comando *Plot Z-axis Profile* do ImageJ, que mede a região em cada fatia da pilha. Numa pilha TIFF de 60 quadros, as médias das 60 fatias foram comparadas com as do ImageJ (Tabela ${13}).`.replace('${13}','13')));
T.push(...TAB('Intensidade ao longo do tempo: Plot Z-axis Profile do ImageJ 1.54u × MetricMod',
  ['Região', 'Quadros', 'Maior diferença da média'], [40, 20, 40], [
    ['Retângulo', '60', '0'],
    ['Elipse', '60', '1,75 × 10⁻⁶ (arredondamento da exportação)'],
  ], FT));
T.push(P('Num vídeo MP4 feito das mesmas imagens, a intensidade diferiu no máximo 1,24 nível de cinza da medida nas imagens originais, efeito da compressão do vídeo.'));
T.push(H2('7.3', 'Rastreamento manual'));
T.push(P('No rastreamento manual, o usuário marca a posição de um objeto em quadros sucessivos. A distância entre posições consecutivas é a distância euclidiana, convertida pela escala; a velocidade é essa distância dividida pela diferença entre os horários dos dois quadros, lidos do arquivo. São informadas também a distância total, o deslocamento líquido entre a primeira e a última posição, a velocidade média, a máxima e a retidão (deslocamento líquido ÷ distância total). São as mesmas grandezas dos plugins de rastreamento manual usados com o ImageJ, como o MTrackJ (MEIJERING; DZYUBACHYK; SMAL, 2012). Num vídeo sintético em que um objeto se move em linha reta com velocidade conhecida, 12 pontos marcados deram velocidade média de 83,853 px/s e distância de 184,476 px, iguais aos valores reais.'));
T.push(P('A extração de quadros salva cada quadro como PNG, sem perda, com o número e o horário no nome do arquivo; o arquivo ZIP gerado passou no teste de integridade.'));

T.push(H1('8', 'Discussão'));
T.push(P('Nas funções em que o ImageJ é a referência direta — geometria, intensidade, perfil, histograma, leitura das fotos, conversão para cinza, limiar de Otsu, separação de objetos encostados, subtração de fundo e ângulo — os resultados foram idênticos. Como esses cálculos são a base das demais funções (o CTCF usa a intensidade, a cobertura usa o Otsu, a contagem e a área por clique usam a regra de pixels), a equivalência se estende a elas na parte que é comum.'));
T.push(P('As funções sem comando nativo no ImageJ seguem métodos publicados e já usados por ferramentas validadas, e mediram corretamente valores reais conhecidos. A contagem de colônias superou o procedimento usual do ImageJ nas imagens de teste, e a densitometria de bandas coincidiu com o ImageJ.'));
T.push(P('Os testes foram feitos com imagens sintéticas. Elas permitem saber o valor real exato, o que não é possível com amostras biológicas, mas não reproduzem toda a variedade de fotos de laboratório. A validação com amostras reais, comparando o MetricMod com o ImageJ e com contagem ou medição manual feitas por diferentes pessoas, é a próxima etapa.'));

T.push(H1('9', 'Limitações')); novaLista();
T.push(bullet('Em PNG em tons de cinza com transparência, formato raro em fotos de laboratório, o ImageJ altera os valores ao ler o arquivo pela biblioteca de imagens do Java (por exemplo, um pixel opaco de valor 176 é lido como 216); o MetricMod mantém o valor do arquivo. Nesse formato, os dois programas não coincidem, e o valor do MetricMod é o do arquivo.'));
T.push(bullet('Os testes automáticos rodam no Google Chrome; em outros navegadores, a leitura de JPG pode diferir em um nível de cinza em alguns pixels, conforme o decodificador.'));
T.push(bullet('A detecção automática da fenda exige que o risco atravesse a imagem; caso contrário, a fenda deve ser contornada à mão.'));
T.push(bullet('A densitometria de bandas pressupõe imagem original sem compressão JPG e sem ajuste de contraste, e não substitui a verificação da faixa linear do sinal (GASSMANN et al., 2009).'));
T.push(bullet('O recorte por IA depende de um modelo treinado; foi comparado só com imagens de teste e deve ser conferido em cada foto. Na primeira vez exige internet para baixar o modelo (cerca de 40 MB).'));
T.push(bullet('Em vídeos com compressão, os valores de cor dependem do decodificador do navegador e podem diferir em um ou dois níveis dos de outro programa; para intensidade absoluta, devem-se preferir pilhas TIFF ou sequências de imagens sem compressão. Os vídeos que o navegador não decodifica (como alguns AVI e MOV antigos) precisam ser convertidos antes.'));
T.push(bullet('A correção de perspectiva vale apenas para objetos no mesmo plano do retângulo de referência.'));
T.push(bullet('O MetricMod é destinado a pesquisa e ensino e não deve ser usado para diagnóstico clínico.'));

T.push(H1('10', 'Conclusão'));
T.push(P('Os testes mostram que as funções de medição do MetricMod 0.9.2 que existem no ImageJ produzem os mesmos resultados que o ImageJ 1.54u nas mesmas imagens, com resultados idênticos em todas as medidas comparadas. As funções que o ImageJ não oferece de forma nativa seguem métodos publicados, adotados por ferramentas validadas, e mediram valores reais conhecidos com erros entre 0% e 2,8%. Na janela de Vídeos, o quadro e o horário de cada imagem coincidiram com os do FFmpeg, e a intensidade ao longo do tempo coincidiu com o *Plot Z-axis Profile* do ImageJ. Os resultados são reprodutíveis: as imagens de teste, as macros do ImageJ e os scripts de comparação estão publicados com o código-fonte, na pasta codigo-fonte/testes do repositório https://github.com/metricmod/metricmod.github.io, e podem ser executados novamente a cada nova versão.'));
T.push(P('Ao usar o MetricMod em trabalhos científicos, recomenda-se citar o programa com o número da versão, citar o ImageJ como referência dos métodos de medição (SCHNEIDER; RASBAND; ELICEIRI, 2012) e citar o método específico de cada função usada, conforme as referências deste relatório.'));

const AU = require('../apendice/autoria.js');
const REFS = [
  AU.refs[0],
  'BEUCHER, S.; MEYER, F. The morphological approach to segmentation: the watershed transformation. *In*: DOUGHERTY, E. R. (ed.). **Mathematical morphology in image processing**. New York: Marcel Dekker, 1993. p. 433-481.',
  'BORGEFORS, G. Distance transformations in digital images. **Computer Vision, Graphics, and Image Processing**, [*s. l.*], v. 34, n. 3, p. 344-371, 1986.',
  'CHOUDHRY, P. High-throughput method for automated colony and cell counting by digital image analysis based on edge detection. **PLOS ONE**, [*s. l.*], v. 11, n. 2, e0148469, 2016. DOI: https://doi.org/10.1371/journal.pone.0148469.',
  AU.refs[1],
  'FERREIRA, T.; RASBAND, W. **ImageJ user guide**: IJ 1.46r. Bethesda: National Institutes of Health, 2012. Disponível em: https://imagej.net/ij/docs/guide/. Acesso em: 22 nov. 2026.',
  'GASSMANN, M. *et al*. Quantifying Western blots: pitfalls of densitometry. **Electrophoresis**, [*s. l.*], v. 30, n. 11, p. 1845-1855, 2009.',
  'CHEN, Z. *et al*. 0.1% data makes Segment Anything slim. **arXiv**, 2312.05284, 2023. Disponível em: https://arxiv.org/abs/2312.05284. Acesso em: 30 nov. 2026.',
  'GEBÄCK, T. *et al*. TScratch: a novel and simple software tool for automated analysis of monolayer wound healing assays. **BioTechniques**, [*s. l.*], v. 46, n. 4, p. 265-274, 2009. DOI: https://doi.org/10.2144/000113083.',
  'GEISSMANN, Q. OpenCFU, a new free and open-source software to count cell colonies and other circular objects. **PLOS ONE**, [*s. l.*], v. 8, n. 2, e54072, 2013. DOI: https://doi.org/10.1371/journal.pone.0054072.',
  'HARTLEY, R.; ZISSERMAN, A. **Multiple view geometry in computer vision**. 2. ed. Cambridge: Cambridge University Press, 2004.',
  'INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO/IEC 14496-12**: information technology — coding of audio-visual objects — part 12: ISO base media file format. 7. ed. Geneva: ISO, 2022.',
  'KIMME, C.; BALLARD, D.; SKLANSKY, J. Finding circles by an array of accumulators. **Communications of the ACM**, [*s. l.*], v. 18, n. 2, p. 120-122, 1975.',
  'McCLOY, R. A. *et al*. Partial inhibition of Cdk1 in G2 phase overrides the SAC and decouples mitotic events. **Cell Cycle**, [*s. l.*], v. 13, n. 9, p. 1400-1412, 2014.',
  'KIRILLOV, A. *et al*. Segment anything. *In*: IEEE/CVF INTERNATIONAL CONFERENCE ON COMPUTER VISION, 2023, Paris. **Proceedings** [...]. Piscataway: IEEE, 2023. p. 4015-4026.',
  'MEIJERING, E.; DZYUBACHYK, O.; SMAL, I. Methods for cell and particle tracking. **Methods in Enzymology**, [*s. l.*], v. 504, p. 183-200, 2012. DOI: https://doi.org/10.1016/B978-0-12-391857-4.00009-4.',
  'MORTENSEN, E. N.; BARRETT, W. A. Intelligent scissors for image composition. *In*: ANNUAL CONFERENCE ON COMPUTER GRAPHICS AND INTERACTIVE TECHNIQUES, 22., 1995, Los Angeles. **Proceedings** [...]. New York: ACM, 1995. p. 191-198.',
  'OTSU, N. A threshold selection method from gray-level histograms. **IEEE Transactions on Systems, Man, and Cybernetics**, [*s. l.*], v. 9, n. 1, p. 62-66, 1979.',
  'PATRIGNANI, A.; OCHSNER, T. E. Canopeo: a powerful new tool for measuring fractional green canopy cover. **Agronomy Journal**, [*s. l.*], v. 107, n. 6, p. 2312-2320, 2015. DOI: https://doi.org/10.2134/agronj15.0150.',
  'PENG, T. *et al*. A BaSiC tool for background and shading correction of optical microscopy images. **Nature Communications**, [*s. l.*], v. 8, 14836, 2017. DOI: https://doi.org/10.1038/ncomms14836.',
  'RAMANUJAN, S. Modular equations and approximations to π. **Quarterly Journal of Mathematics**, Oxford, v. 45, p. 350-372, 1914.',
  'SCHNEIDER, C. A.; RASBAND, W. S.; ELICEIRI, K. W. NIH Image to ImageJ: 25 years of image analysis. **Nature Methods**, [*s. l.*], v. 9, n. 7, p. 671-675, 2012. DOI: https://doi.org/10.1038/nmeth.2089.',
  'STERNBERG, S. R. Biomedical image processing. **Computer**, [*s. l.*], v. 16, n. 1, p. 22-34, 1983.',
  'SUAREZ-ARNEDO, A. *et al*. An image J plugin for the high throughput image analysis of *in vitro* scratch wound healing assays. **PLOS ONE**, [*s. l.*], v. 15, n. 7, e0232565, 2020. DOI: https://doi.org/10.1371/journal.pone.0232565.',
  'W3C. **WebCodecs**: W3C working draft. [*S. l.*]: World Wide Web Consortium, 2025. Disponível em: https://www.w3.org/TR/webcodecs/. Acesso em: 8 dez. 2026.',
  'WOEBBECKE, D. M. *et al*. Color indices for weed identification under various soil, residue, and lighting conditions. **Transactions of the ASAE**, St. Joseph, v. 38, n. 1, p. 259-269, 1995.',
];
T.push(brk());
T.push(HN('Referências'));
REFS.forEach((r) => { T.push(new Paragraph({ children: rich(r), alignment: AlignmentType.LEFT, spacing: { line: 240, before: 0, after: 240 } })); });
T.push(...require('../apendice/apendice.js')(D, { FONT, W, rich, run, numero: 'A' }));
/* ---------- Apêndice B: autoria, IA e licenças ---------- */
{
  const parB = (t) => new Paragraph({ children: rich(t), alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, before: 0, after: 0 }, indent: { firstLine: 709 } });
  const tit = (t) => new Paragraph({ children: [run(t, { b: true })], spacing: { line: 360, before: 360, after: 120 }, keepNext: true });
  T.push(new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { line: 360, after: 360 }, children: [run('APÊNDICE B – AUTORIA, USO DE INTELIGÊNCIA ARTIFICIAL E LICENÇAS', { b: true })] }));
  T.push(tit('B.1 Autoria e licença'));
  const ntab = nt + 1;
  AU.autoria.forEach((t) => T.push(parB(t.replace('{T}', String(ntab)).replace('{T2}', String(ntab + 1)))));
  T.push(tit('B.2 Declaração de uso de inteligência artificial'));
  T.push(parB(AU.ia.intro)); novaLista();
  AU.ia.itens.forEach((t) => T.push(bullet(t)));
  T.push(tit('B.3 Componentes de terceiros'));
  AU.tabela.grupos.forEach(([g, rs]) => T.push(...TAB(g, AU.tabela.cols, AU.tabela.widths, rs, AU.tabela.fonte, [AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT])));
}


/* ======================= DOCUMENTO ======================= */
const page = { size: { width: 11906, height: 16838 }, margin: { top: 1701, left: 1701, bottom: 1134, right: 1134, header: 1134 } };
const hdr = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] })] });
const emptyHdr = new Header({ children: [new Paragraph({ children: [] })] });
const doc = new Document({
  creator: 'Fernando Wilson de Morais Dourado', title: 'Verificação da equivalência entre os métodos de medição do MetricMod e os do ImageJ', language: 'pt-BR',
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24 }, paragraph: { spacing: { before: 360, after: 360 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 360, after: 360 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: 'alin', levels: [{ level: 0, format: D.LevelFormat.LOWER_LETTER, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1069, hanging: 360 } } } }] }] },
  sections: [
    { properties: { page }, headers: { default: emptyHdr }, children: capa },
    { properties: { page }, headers: { default: emptyHdr }, children: [...rosto, brk(), ...resumo, brk(), ...listaTab(), brk(), ...sumario()] },
    { properties: { page: { ...page, pageNumbers: { start: PRE + 1 } } }, headers: { default: hdr }, children: T },
  ],
});
// headings/tabs só ficam completos depois de montar T; listaTab/sumario já foram chamados acima com heads preenchido? garantir ordem:
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(process.argv[3] || 'relatorio.docx', b); fs.writeFileSync('estrutura.json', JSON.stringify({ heads, tabs })); console.log('ok', heads.length, 'títulos', tabs.length, 'tabelas'); });
