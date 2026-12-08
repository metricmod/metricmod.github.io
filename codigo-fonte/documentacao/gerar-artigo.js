// Gera o artigo (ABNT NBR 6022:2018, com NBR 6023, 6024, 6028, 10520) sobre a construção do MetricMod.
// Uso: node gerar-artigo.js saida.docx
const fs = require('fs');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  Header, PageNumber, ImageRun, VerticalAlign, HeadingLevel, LineRuleType, FootnoteReferenceRun } = D;

const FONT = 'Arial', W = 9071;
const L15 = { line: 360, lineRule: LineRuleType.AUTO };
const run = (t, o = {}) => new TextRun({ text: t, font: FONT, size: o.size || 24, bold: o.b, italics: o.i, superScript: o.sup });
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
const P = (s) => new Paragraph({ children: rich(s), alignment: AlignmentType.JUSTIFIED, spacing: { ...L15, before: 0, after: 0 }, indent: { firstLine: 709 } });
let listaN = 0;
const lista = (itens) => { listaN++; return itens.map((s) => new Paragraph({ children: rich(s), alignment: AlignmentType.JUSTIFIED, spacing: { ...L15, before: 0, after: 0 }, numbering: { reference: 'alin', level: 0, instance: listaN } })); };
const H1 = (n, t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(`${n} ${t.toUpperCase()}`, { b: true })], spacing: { ...L15, before: 480, after: 240 }, keepNext: true });
const H2 = (n, t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(`${n} ${t.toUpperCase()}`)], spacing: { ...L15, before: 360, after: 240 }, keepNext: true });
const H3 = (n, t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [run(`${n} ${t}`, { b: true })], spacing: { ...L15, before: 240, after: 240 }, keepNext: true });
const HN = (t) => new Paragraph({ children: [run(t.toUpperCase(), { b: true })], alignment: AlignmentType.CENTER, spacing: { ...L15, before: 480, after: 240 }, keepNext: true });

let nt = 0, nf = 0;
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, line = { style: BorderStyle.SINGLE, size: 8, color: '000000' };
const cellP = (s, al, b) => new Paragraph({ children: rich(String(s), { size: 20, b }), alignment: al, keepNext: true, spacing: { line: 240, before: 30, after: 30 } });
const TAB = (titulo, cols, widths, rows, fonte, leftCols = 1) => {
  nt++;
  const sum = widths.reduce((a, b) => a + b, 0), ws = widths.map((w) => Math.round(w * W / sum)); ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
  const mk = (r, hdr, last) => new TableRow({ tableHeader: hdr, cantSplit: true, children: r.map((v, i) => new TableCell({
    width: { size: ws[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 30, bottom: 30, left: 80, right: 80 },
    borders: { left: none, right: none, top: hdr ? line : none, bottom: hdr || last ? line : none },
    children: [cellP(v, hdr ? AlignmentType.CENTER : (i < leftCols ? AlignmentType.LEFT : AlignmentType.CENTER), hdr)] })) });
  return [
    new Paragraph({ children: [run(`Tabela ${nt} – ${titulo}`, { size: 20 })], spacing: { line: 240, before: 240, after: 80 }, keepNext: true }),
    new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [mk(cols, true), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
    new Paragraph({ children: rich(`Fonte: ${fonte}`, { size: 20 }), spacing: { line: 240, before: 80, after: 240 } }),
  ];
};
const FIG = (titulo, file, wpx, fonte) => {
  nf++; const buf = fs.readFileSync(file); const png = require('child_process').execSync(`python3 -c "from PIL import Image;im=Image.open('${file}');print(im.size[0],im.size[1])"`).toString().trim().split(' ').map(Number);
  const w = wpx, h = Math.round(w * png[1] / png[0]);
  return [
    new Paragraph({ children: [run(`Figura ${nf} – ${titulo}`, { size: 20 })], alignment: AlignmentType.LEFT, spacing: { line: 240, before: 240, after: 80 }, keepNext: true }),
    new Paragraph({ children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: h } })], alignment: AlignmentType.CENTER, keepNext: true }),
    new Paragraph({ children: rich(`Fonte: ${fonte}`, { size: 20 }), spacing: { line: 240, before: 80, after: 240 } }),
  ];
};
const tn = () => nt + 1, fn = () => nf + 1; // número da próxima tabela/figura, para citar no texto antes dela

/* ================= ELEMENTOS PRÉ-TEXTUAIS ================= */
const T = [];
T.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 240, after: 120 }, children: [run('METRICMOD: CONSTRUÇÃO DE UM APLICATIVO WEB DE MEDIÇÃO DE IMAGENS CIENTÍFICAS COM MÉTODOS EQUIVALENTES AOS DO IMAGEJ', { b: true })] }));
T.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 240, after: 360 }, children: [run('MetricMod: building a web application for scientific image measurement with methods equivalent to ImageJ', { i: true })] }));
T.push(new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { line: 240, after: 480 }, children: [run('Fernando Wilson de Morais Dourado'), new FootnoteReferenceRun(1)] }));

const RESUMO = 'Este artigo descreve como foi construído o MetricMod, aplicativo de código aberto que mede imagens científicas no navegador, no computador ou no celular, sem instalação, e documenta as decisões que permitem auditar os seus resultados. O aplicativo foi escrito em JavaScript sem bibliotecas externas, organizado em um núcleo de cálculo independente da interface (66 funções, 1297 linhas) e uma interface de janela única com fluxos guiados e protocolos configuráveis, distribuída como arquivo único e como aplicativo web instalável que funciona sem internet. Os algoritmos de medição foram traduzidos das convenções e do código-fonte do ImageJ 1.54u, programa de domínio público de referência na área, e cada um foi aceito somente depois de comparado, por teste automatizado, com o ImageJ compilado a partir do código-fonte oficial ou com o valor real de imagens sintéticas. Área, perímetro, diâmetros de Feret, circularidade, intensidade, perfil de linha, histograma, limiar de Otsu, leitura de arquivos TIFF, conversão para cinza e subtração de fundo por *rolling ball* produziram resultados idênticos aos do ImageJ. Funções que o ImageJ não oferece de forma nativa, como contagem de colônias e correção de perspectiva, seguem métodos publicados e mediram valores reais conhecidos com erro entre 0% e 2,8%. Uma janela de Vídeos lê o arquivo MP4 pelo próprio aplicativo, conforme a norma do formato, e decodifica os quadros com a interface WebCodecs do navegador; o quadro e o horário de cada imagem coincidiram com os do FFmpeg, inclusive numa gravação de tela de 4 850 quadros, e a intensidade ao longo do tempo foi idêntica à do *Plot Z-axis Profile* do ImageJ. O código foi escrito com auxílio de um assistente de programação baseado em modelo de linguagem, sob direção do autor; por isso, a verificação automatizada, publicada com o código sob licença MIT, é a base da confiança nos resultados.';
const ABSTRACT = 'This article describes how MetricMod was built. MetricMod is an open-source application that measures scientific images in the web browser, on a computer or a phone, with no installation. The article records the design decisions that allow its results to be audited. The application was written in JavaScript without external libraries. It is organized into a calculation core that is independent of the interface (66 functions, 1,297 lines) and a single-window interface with guided workflows and configurable protocols. It is distributed both as a single file and as an installable web application that works offline. The measurement algorithms were translated from the conventions and source code of ImageJ 1.54u, the public-domain reference program in the field. Each algorithm was accepted only after an automated test compared it with ImageJ, built from the official source code, or with the true value of synthetic images. Area, perimeter, Feret diameters, circularity, intensity, line profile, histogram, Otsu threshold, TIFF reading, grayscale conversion and rolling-ball background subtraction gave results identical to ImageJ. Functions that ImageJ does not offer natively, such as colony counting and perspective correction, follow published methods and measured known true values with errors between 0% and 2.8%. A Videos window reads MP4 files with the application’s own parser, following the file format standard, and decodes frames with the browser’s WebCodecs interface; the frame and timestamp of every image matched FFmpeg, including in a 4,850-frame screen recording, and intensity over time was identical to ImageJ’s Plot Z-axis Profile. The code was written with the help of a programming assistant based on a large language model, under the direction of the author. For this reason, the automated verification, published with the code under the MIT license, is the basis for trusting the results.';
const resumoP = (t) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 240, after: 120 }, children: rich(t) });
T.push(new Paragraph({ spacing: { line: 240, after: 120 }, children: [run('Resumo: ', { b: true }), ...rich(RESUMO)], alignment: AlignmentType.JUSTIFIED }));
T.push(new Paragraph({ spacing: { line: 240, after: 360 }, children: [run('Palavras-chave: ', { b: true }), run('análise de imagens; ImageJ; software científico; aplicativo web; verificação de software; vídeo.')] }));
T.push(new Paragraph({ spacing: { line: 240, after: 120 }, children: [run('Abstract: ', { b: true }), ...rich(ABSTRACT, { i: false })], alignment: AlignmentType.JUSTIFIED }));
T.push(new Paragraph({ spacing: { line: 240, after: 240 }, children: [run('Keywords: ', { b: true }), run('image analysis; ImageJ; scientific software; web application; software verification; video.')] }));

/* ================= 1 INTRODUÇÃO ================= */
T.push(H1('1', 'Introdução'));
T.push(P('Medir objetos em fotografias — a área de uma semente, o número de colônias numa placa, a intensidade de uma banda de gel — é rotina em laboratórios de biologia, agronomia e áreas afins. O programa mais usado para isso é o ImageJ, desenvolvido nos *National Institutes of Health* dos Estados Unidos e distribuído em domínio público (SCHNEIDER; RASBAND; ELICEIRI, 2012), junto com distribuições que o ampliam, como o Fiji (SCHINDELIN et al., 2012) e o ImageJ2 (RUEDEN et al., 2017). Seus algoritmos funcionam, na prática, como referência: um resultado obtido com o ImageJ é aceito sem que o autor precise justificar o método de medida.'));
T.push(P('A mesma abrangência que fez do ImageJ uma referência dificulta o uso por quem está começando. A versão 1.54u tem 511 comandos de menu, contados pelo autor a partir do código-fonte; o programa exige Java instalado; e tarefas comuns de laboratório, como contar colônias, pedem uma sequência de comandos ou uma macro. Não há versão para celular.'));
T.push(P('O MetricMod foi construído para reduzir essas barreiras sem abrir mão da equivalência com o ImageJ. Este artigo descreve como ele foi feito: os requisitos, a arquitetura, a linguagem e as tecnologias, os métodos de cálculo, o processo de desenvolvimento e, principalmente, como cada método foi verificado. O objetivo é que qualquer pessoa possa conferir as afirmações aqui feitas a partir do código e dos testes publicados.'));

/* ================= 2 REQUISITOS ================= */
T.push(H1('2', 'Requisitos e decisões de projeto'));
T.push(P(`Os requisitos foram definidos pelo autor antes e durante o desenvolvimento, a partir do uso previsto em laboratórios de ensino e pesquisa. A Tabela ${tn()} relaciona cada requisito à decisão de projeto que o atende.`));
T.push(...TAB('Requisitos do MetricMod e decisões de projeto correspondentes', ['Requisito', 'Decisão de projeto'], [36, 64], [
  ['Resultados equivalentes aos do ImageJ', 'Algoritmos traduzidos das convenções e do código-fonte do ImageJ 1.54u e comparados com ele por teste automatizado'],
  ['Uma janela só, uso intuitivo', 'Barra com 16 ferramentas em três grupos, mais o botão de protocolos (Preparar, Medir, Ajustar); cada função guia o usuário por mensagens passo a passo'],
  ['Ações já configuradas', '7 protocolos prontos (sementes, colônias, área foliar, cobertura, CTCF, cicatrização, bandas de gel) e protocolos próprios, salvos no aparelho e exportáveis'],
  ['Muitas fotos', 'Várias fotos por sessão, grupos e tratamentos, ações em lote e planilha única com todas as fotos'],
  ['Uso no celular', 'Mesma aplicação com layout adaptado a telas de até 820 px, toque, pinça para zoom e barra inferior'],
  ['Sem instalação e sem internet', 'Arquivo HTML único e aplicativo web instalável (PWA) com *service worker*'],
  ['Privacidade', 'Nenhuma requisição de rede durante o uso, exceto o download único do modelo de IA quando o recorte por IA é usado; fotos e medições ficam no aparelho'],
  ['Rastreabilidade', 'Número da versão no aplicativo, na planilha exportada, no projeto salvo e, opcionalmente, na imagem salva; painel com métodos, validação e citação'],
  ['Português e tema escuro', 'Interface em português do Brasil e fundo preto, com contraste para leitura'],
], 'elaborada pelo autor (2026).'));

/* ================= 3 MATERIAIS E MÉTODOS ================= */
T.push(H1('3', 'Materiais e métodos'));
T.push(H2('3.1', 'Processo de desenvolvimento'));
T.push(P('O desenvolvimento foi incremental: cada versão acrescentou um conjunto de funções e só foi publicada depois de passar pela bateria de testes descrita na seção 3.7. Alguns trechos do núcleo — subtração de fundo, traçado de contorno e perímetro, regra de pixels de polígonos — são traduções diretas para JavaScript do código-fonte do ImageJ, que é distribuído em domínio público, conforme o aviso do próprio repositório do ImageJ (arquivo LICENSE.txt). O código foi escrito com auxílio de um assistente de programação baseado em modelo de linguagem (Claude, da empresa Anthropic), executado em um ambiente Linux isolado. O autor definiu os requisitos, a ordem das funções e o comportamento esperado, testou o uso e aprovou cada publicação; o assistente redigiu o código, os testes e as macros de comparação e executou as verificações.'));
T.push(P('Como o código não foi escrito linha a linha por uma pessoa, sua correção não é presumida. A regra adotada foi que nenhuma função de medição seria considerada pronta sem um teste automatizado que a comparasse com o ImageJ ou com um valor real conhecido. Essa regra levou a correções durante o próprio processo: na versão 0.7.0, por exemplo, a correção de iluminação usava um método próprio, e um teste comparativo mostrou que ela reduzia a variação do fundo bem menos que o *Subtract Background* do ImageJ; na versão 0.7.1, ela foi substituída pela tradução do algoritmo do ImageJ, com resultado idêntico. A Tabela ' + tn() + ' resume as versões; o histórico completo está no repositório.'));
T.push(...TAB('Versões do MetricMod e principais mudanças', ['Versão', 'Data', 'Principais mudanças'], [11, 13, 76], [
  ['0.1', '19/11/2026', 'Escala, área, detecção de objetos, comprimento, comprimento × largura, contagem e ajuste de contorno'],
  ['0.2', '19/11/2026', 'Contorno por bordas (watershed com marcadores) e contorno magnético; aparência das marcações; tema preto'],
  ['0.3', '19/11/2026', 'Várias fotos; grupos; correção de perspectiva; contagem de colônias'],
  ['0.4', '19/11/2026', 'Detecção da placa de Petri; contagem por três exemplos; versão para celular'],
  ['0.5', '19/11/2026', 'Aplicativo instalável; projeto salvo e salvamento automático; lote; separação de objetos encostados; TIFF e HEIC'],
  ['0.6', '19/11/2026', 'Painel de métodos e citação; versão visível em todos os resultados'],
  ['0.7.0', '22/11/2026', 'Protocolos; intensidade e CTCF; ângulo; cobertura; cicatrização; bandas de gel; perfil e histograma; comparação de fotos; tutorial'],
  ['0.7.1 a 0.7.5', '23/11/2026', 'Subtração de fundo, perímetro, mão livre, perfil, cobertura e leitura de TIFF de 1 bit idênticos ao ImageJ; leitura de fotos sem conversão de perfil de cor; licença MIT; testes publicados'],
  ['0.7.6', '25/11/2026', 'PNG com transparência e PNG de 16 bits em cinza lidos como no ImageJ'],
  ['0.8.0 a 0.8.2', '30/11/2026', 'Recorte por IA opcional no aparelho (SlimSAM): clique inteligente e remover fundo; salvar recorte sem fundo'],
  ['0.9.0 e 0.9.2', '08/12/2026', 'Janela de Vídeos: quadro a quadro com o horário do arquivo, rastreamento manual, intensidade ao longo do tempo e extração de quadros; MP4 fragmentado; elipse e retângulo com cantos em pixels inteiros, como no ImageJ'],
], 'elaborada pelo autor (2026), a partir do histórico do repositório.', 2));

T.push(H2('3.2', 'Ambiente e ferramentas'));
T.push(P('O ImageJ de referência foi compilado a partir do código-fonte oficial (repositório imagej/ImageJ, versão 1.54u, *commit* a376e43, de 23 de outubro de 2026) com o OpenJDK 21 e executado sem interface gráfica, por meio de macros, sob o servidor gráfico virtual Xvfb. O núcleo de cálculo foi testado com o Node.js 22.23; as imagens foram lidas nos testes com a biblioteca Pillow, em Python 3.13. Os vídeos de teste foram gerados e conferidos com o FFmpeg 6.1 (ffmpeg e ffprobe). A interface foi testada com o Playwright 1.63 controlando o Google Chrome 153. As medidas de tempo da seção 4.3 foram feitas num servidor com 2 processadores Intel Xeon de 2,1 GHz e 7 GB de memória.'));

T.push(H2('3.3', 'Linguagem e tecnologias'));
T.push(P('O aplicativo foi escrito em JavaScript (padrão ECMAScript moderno, em modo estrito), HTML e CSS, sem nenhuma biblioteca ou *framework* externo. Essa escolha tem três motivos: o navegador é o único ambiente presente em todos os computadores e celulares; sem dependências, todo o código que produz um número está no repositório e pode ser lido; e não há componentes de terceiros que possam mudar de comportamento numa atualização. As capacidades usadas são todas do próprio navegador (Tabela ' + tn() + ').'));
T.push(...TAB('Recursos do navegador usados pelo MetricMod', ['Recurso', 'Uso no MetricMod'], [30, 70], [
  ['Canvas 2D', 'Leitura dos pixels das fotos, desenho da imagem, das marcações e da imagem salva'],
  ['createImageBitmap', 'Leitura das fotos sem conversão de perfil de cor (valores do arquivo, como no ImageJ)'],
  ['Pointer Events', 'Mouse, caneta e toque, incluindo pinça com dois dedos'],
  ['File API, arrastar e soltar, área de transferência', 'Abrir fotos e pastas, colar imagens, copiar a tabela'],
  ['DecompressionStream', 'Descompressão Deflate de arquivos TIFF'],
  ['WebCodecs (VideoDecoder)', 'Decodificação de vídeo quadro a quadro, a partir do quadro-chave anterior'],
  ['Elemento video e requestVideoFrameCallback', 'Vídeos WebM e formatos que o navegador abre, quando o WebCodecs não está disponível'],
  ['IndexedDB e localStorage', 'Salvamento automático; aparência, protocolos e tutorial'],
  ['Service Worker e Cache', 'Funcionamento sem internet e aviso de nova versão'],
  ['Web App Manifest e File Handling', 'Instalação como aplicativo e abertura de arquivos pelo sistema'],
  ['File System Access (opcional)', 'Escolher onde salvar o projeto, quando disponível'],
], 'elaborada pelo autor (2026).'));

T.push(H2('3.4', 'Arquitetura'));
T.push(P(`O código-fonte é dividido em arquivos com responsabilidades separadas (Tabela ${tn()}). A separação mais importante é entre o núcleo de cálculo (core.js) e a interface (app.js): o núcleo não acessa a tela nem o navegador, recebe matrizes de pixels e devolve números e máscaras. Por isso, ele pode ser executado fora do navegador, no Node.js, e comparado diretamente com o ImageJ. A Figura ${fn()} mostra a organização do código, da construção e da execução.`));
T.push(...TAB('Arquivos do código-fonte do MetricMod 0.9.2', ['Arquivo', 'Linhas', 'Responsabilidade'], [20, 10, 70], [
  ['src/core.js', '1297', 'Núcleo de cálculo: 66 funções de segmentação, medida, intensidade, leitura de TIFF, PNG de 16 bits e MP4, geometria, subtração de fundo e trajetórias'],
  ['src/app.js', '1971', 'Interface: ferramentas, fluxos guiados, protocolos, tela, resultados, desfazer, lote, persistência, celular'],
  ['src/about.js', '152', 'Conteúdo do painel de métodos, validação, créditos e histórico de versões'],
  ['src/ia.js', '64', 'Recorte por IA: carrega a biblioteca e o modelo sob demanda e devolve a máscara'],
  ['src/video.js', '478', 'Janela de Vídeos: leitura dos quadros, linha do tempo, rastreamento, intensidade ao longo do tempo, gráficos e extração de quadros'],
  ['src/protocols.js', '36', 'Protocolos prontos'],
  ['src/examples.js', '2', 'Cinco fotos de exemplo embutidas (cerca de 340 kB em base64)'],
  ['src/index.html, src/style.css', '120 e 339', 'Estrutura da página e aparência, incluindo o layout para celular'],
  ['pwa/', '37', 'Service worker, manifesto e ícones do aplicativo instalável'],
  ['build.sh', '23', 'Montagem do arquivo único e do site'],
], 'elaborada pelo autor (2026).', 1));
T.push(...FIG('Organização do MetricMod: construção, verificação, distribuição e execução', 'fig-arquitetura.png', 600, 'elaborada pelo autor (2026).'));
T.push(P('O script build.sh junta os arquivos num único HTML de cerca de 720 kB, que abre com dois cliques e funciona sem internet, e gera a versão instalável publicada no GitHub Pages. O número da versão fica num único arquivo (VERSION) e é inserido em todos os lugares onde aparece, inclusive no nome do cache do *service worker*, o que faz cada versão nova ser detectada e oferecida ao usuário.'));

T.push(H2('3.5', 'Métodos de cálculo'));
T.push(P('Os métodos foram traduzidos das convenções documentadas do ImageJ (FERREIRA; RASBAND, 2012) e, quando a documentação não bastava para obter o mesmo número, diretamente do código-fonte. Os principais pontos que garantem a equivalência são listados a seguir; o Apêndice A reproduz, lado a lado, o trecho original do ImageJ e o trecho correspondente do MetricMod para cada um deles, com arquivo e linhas de origem.'));
T.push(...lista([
  'regra de pixels: um pixel pertence a uma região quando seu centro está dentro do contorno, com o mesmo critério de desempate da classe *PolygonFiller*;',
  'perímetro de objetos detectados: contorno traçado pelas bordas dos pixels (classe *Wand*), com correção de cantos, iniciado no mesmo ponto e na mesma direção do *Analyze Particles*, porque a contagem de cantos depende do ponto inicial;',
  'perímetro à mão livre: média móvel de 3 pontos e segmento de fechamento sem suavização, como em *PolygonRoi*; perímetro de elipses pela fórmula de Ramanujan (RAMANUJAN, 1914);',
  'diâmetros de Feret calculados sobre o fecho convexo; circularidade = 4π × área ÷ perímetro²;',
  'elipses e retângulos desenhados com cantos em pixels inteiros; na elipse, pixel incluído quando o seu centro satisfaz (x − a)²/a² + (y − b)²/b² ≤ 1, e Feret e Feret mínimo iguais aos lados da caixa, como na classe *OvalRoi*;',
  'cinza de fotos coloridas = (R + G + B) ÷ 3 arredondado nas medidas de intensidade e não arredondado no perfil de linha, como no ImageJ; desvio padrão com n − 1;',
  'limiar de Otsu (OTSU, 1979) com a mesma formulação do ImageJ, calculado dentro da área analisada quando há uma;',
  'separação de objetos encostados por mapa de distância (BORGEFORS, 1986) e inundação a partir dos pontos mais centrais (BEUCHER; MEYER, 1993), como o *Watershed* binário;',
  'subtração de fundo pelo *rolling ball* (STERNBERG, 1983), traduzido da classe *BackgroundSubtracter* com a mesma aritmética de ponto flutuante de 32 bits, para que os arredondamentos coincidam.',
]));
T.push(P('As funções que o ImageJ não oferece de forma nativa seguem métodos publicados: contagem de colônias por modelo de cor no espaço CIELAB (CIE, 2004) aprendido de três exemplos, comparando cada colônia com o anel de fundo em volta; detecção da placa pela transformada de Hough para círculos (KIMME; BALLARD; SKLANSKY, 1975); correção de perspectiva por homografia (HARTLEY; ZISSERMAN, 2004); contorno magnético pelo caminho de menor custo (MORTENSEN; BARRETT, 1995; DIJKSTRA, 1959); área por clique com gradiente de Sobel (GONZALEZ; WOODS, 2018) e watershed com marcadores; fenda de cicatrização pela variância local, princípio do plugin *Wound_healing_size_tool* (SUAREZ-ARNEDO et al., 2020); índice de verde em excesso para cobertura vegetal (WOEBBECKE et al., 1995); e fluorescência corrigida da célula, CTCF (McCLOY et al., 2014). Há ainda um recorte opcional por inteligência artificial, que usa o SlimSAM (CHEN et al., 2023), versão compactada do Segment Anything (KIRILLOV et al., 2023), executado no próprio navegador pela biblioteca Transformers.js, carregada sob demanda junto com o modelo (cerca de 40 MB, guardado depois para uso sem internet); a IA só gera a máscara, e as medidas seguem as regras do ImageJ. A descrição completa de cada método, com fórmulas, está no relatório técnico de validação que acompanha este artigo (DOURADO, 2026).'));

T.push(P('A janela de Vídeos foi construída como módulo separado (video.js), que usa o núcleo para todas as medidas. O arquivo MP4 é lido pelo próprio aplicativo, conforme a norma do formato de arquivo de mídia da ISO (ISO/IEC 14496-12): das tabelas do arquivo, inclusive das divididas em fragmentos, como nas gravações de tela, saem a posição, o tamanho, o quadro-chave e o horário de apresentação de cada quadro, além da rotação gravada pelo celular. Os quadros são decodificados pela interface WebCodecs do navegador (W3C, 2025), a partir do quadro-chave anterior, com um cache dos quadros recentes. O tempo de cada quadro é o do arquivo, e não o número do quadro dividido por uma taxa nominal, porque vídeos de celular costumam ter taxa variável. A intensidade ao longo do tempo aplica a cada quadro as funções de intensidade e a máscara da região, como o *Plot Z-axis Profile* do ImageJ; o rastreamento manual calcula distâncias, velocidades e retidão a partir das posições marcadas e dos horários, com as grandezas dos plugins de rastreamento usados com o ImageJ (MEIJERING; DZYUBACHYK; SMAL, 2012).'));

T.push(H2('3.6', 'Interface, dados e formatos'));
T.push(P(`A interface ocupa uma janela: ferramentas à esquerda, a foto no centro e os resultados à direita (Figura ${fn()}). Cada ferramenta mostra, no topo, o que fazer a seguir, e oferece ações em lote quando há várias fotos. Os protocolos abrem a ferramenta já configurada e exibem os passos; o usuário pode criar os seus a partir dos ajustes atuais, guardá-los no aparelho e exportá-los como arquivo JSON para outro computador ou para o grupo. No celular, a mesma aplicação reorganiza as ferramentas numa barra inferior (Figura ${fn() + 1}).`));
T.push(...FIG('Tela do MetricMod no computador: quatro objetos detectados e medidos, com escala definida pela régua', 'fig-desktop.png', 600, 'captura de tela do MetricMod 0.7.5, elaborada pelo autor (2026).'));
T.push(...FIG('MetricMod no celular: lista de protocolos e protocolo "Sementes e grãos" em uso', 'fig-mobile.png', 420, 'captura de tela do MetricMod 0.7.5, elaborada pelo autor (2026).'));
T.push(P('Os resultados são exportados como planilha CSV (separador ponto e vírgula e marca de ordem de bytes, para abrir corretamente no Excel em português), com uma linha por medição, contendo a foto, o grupo e a escala, e um cabeçalho com a versão do programa e a data da exportação. O projeto é salvo num formato próprio (.metricmod) que guarda, num único arquivo, as fotos originais, os valores brutos de TIFF de 16 e 32 bits e todas as medições; ele começa com o texto MMPROJ1, seguido do tamanho e do conteúdo de um cabeçalho JSON e dos arquivos das fotos. O trabalho também é salvo automaticamente no IndexedDB do navegador.'));

T.push(H2('3.7', 'Verificação'));
T.push(P('A verificação tem três níveis, todos automatizados e publicados na pasta codigo-fonte/testes do repositório:'));
T.push(...lista([
  '**comparação com o ImageJ**: 12 macros executam no ImageJ 1.54u os comandos equivalentes sobre as mesmas imagens e gravam os resultados; 24 scripts em Node.js medem as mesmas imagens com o núcleo do MetricMod e comparam os números, valor a valor;',
  '**comparação com o valor real**: imagens sintéticas, geradas por computador, em que o valor correto é conhecido de antemão (área de elipses desenhadas, número de colônias colocadas, largura de uma fenda, proporção de tinta em bandas), com situações difíceis de propósito, como desfoque, luz irregular, objetos encostados e fotos inclinadas;',
  '**testes de interface**: 20 scripts em Playwright abrem o aplicativo no Google Chrome, em tamanho de computador e de celular, executam os fluxos completos de uso e falham se ocorrer qualquer erro de JavaScript na página; um deles confere que o navegador decodifica JPG e PNG com os mesmos valores que o ImageJ, e outro, que cada quadro de vídeo mostrado é o mesmo que o FFmpeg extrai, com o mesmo horário.',
]));
T.push(P('Toda a bateria é executada antes de cada publicação. Um resultado é considerado idêntico quando coincide com o do ImageJ na precisão em que o ImageJ o informa.'));

/* ================= 4 RESULTADOS ================= */
T.push(H1('4', 'Resultados'));
T.push(H2('4.1', 'Equivalência com o ImageJ'));
T.push(P(`A Tabela ${tn()} resume as comparações com o ImageJ 1.54u. Em todas, os resultados foram idênticos.`));
T.push(...TAB('Comparação do MetricMod 0.9.2 com o ImageJ 1.54u', ['Função', 'Teste', 'Resultado'], [30, 46, 24], [
  ['Área, perímetro, Feret, Feret mínimo, circularidade', '6 formas, incluindo elipse com furo, polígono côncavo e retângulo girado; polígono com vértices fracionários', 'Idênticos'],
  ['Elipse e retângulo desenhados na tela', '3 elipses e 3 retângulos, um com cantos fracionários: área, perímetro, Feret, Feret mínimo e média', 'Idênticos²'],
  ['Seleção e linha à mão livre', 'Seleção de 140 pontos e linha de 60 pontos', 'Idênticos¹'],
  ['Intensidade (média, desvio, mín., máx., IntDen)', '2 elipses e 1 polígono', 'Idênticos'],
  ['Ângulo', '3 pontos', 'Idêntico (72,3499°)'],
  ['Perfil de linha e histograma', '3 linhas (1 014 valores); foto inteira e elipse', 'Idênticos²'],
  ['Leitura de fotos e conversão para cinza', '6 imagens JPG e PNG no Chrome; 7 imagens no núcleo (6,70 milhões de pixels)', 'Idênticas'],
  ['Leitura de PNG especiais', 'Com transparência (cor e paleta), entrelaçado, 16 bits em cinza', 'Idêntica⁵'],
  ['Limiar de Otsu', '7 imagens', 'Idêntico³'],
  ['Cobertura (escuro e claro)', '4 fotos e 1 elipse', 'Idêntica'],
  ['Separação de objetos encostados', 'Pares, trios e tamanhos diferentes', '18 objetos nos dois'],
  ['Subtração de fundo (rolling ball)', '10 comparações, raios 5 a 150, fundo claro e escuro, cinza e cor', 'Idêntica, pixel a pixel'],
  ['Leitura de TIFF', '17 variações (1 a 32 bits, paleta, compressões, blocos, páginas)', 'Valores idênticos'],
  ['Intensidade ao longo do tempo (vídeo)', 'Pilha TIFF de 60 quadros, retângulo e elipse × Plot Z-axis Profile', 'Idêntica²'],
  ['Densitometria de bandas', 'Gel com 4 bandas de proporção conhecida', 'Diferença ≤ 0,3%⁴'],
], 'elaborada pelo autor (2026). Notas: (1) diferenças menores que 0,00001%, por o ImageJ guardar coordenadas com precisão simples; (2) até a sexta casa decimal; (3) numa imagem de só dois tons, os limiares diferem, mas separam os mesmos pixels; (4) o MetricMod usa média aparada no fundo, e o ImageJ, média simples; (5) exceto PNG em cinza com transparência, ver seção 5.1.', 1));

T.push(H2('4.2', 'Funções sem equivalente nativo no ImageJ'));
T.push(P(`A Tabela ${tn()} mostra os testes com valor real das funções que o ImageJ não oferece de forma nativa. Na contagem de colônias, o procedimento usual no ImageJ (limiar de Otsu e *Analyze Particles*, com e sem *Watershed*, dentro da placa demarcada à mão) foi aplicado às mesmas imagens para comparação.`));
T.push(...TAB('Funções sem comando nativo no ImageJ: valor real × MetricMod', ['Função', 'Valor real', 'MetricMod', 'Erro'], [40, 20, 20, 20], [
  ['Contagem de colônias (2 placas)', '60 e 60', '60 e 60 (ImageJ: 56 a 59)', '0%'],
  ['Detecção da placa (raio)', '494,5 px', '501 px', '+1,3%'],
  ['Correção de perspectiva (área)', '2,565 cm²', '2,598 cm²', '+1,3% (sem: +4,5%)'],
  ['Fenda de cicatrização (2 imagens)', '72 167 e 54 000 px', '70 177 e 53 772 px', '−2,8% e −0,4%'],
  ['Área por clique (3 elipses com desfoque)', 'área geométrica', '—', '+1,1% a +1,4%'],
  ['Área por clique (metade da cor do fundo)', '122 485 px', '121 074 px', '−1,2%'],
  ['Contorno magnético', '16 415 px', '16 622 px', '+1,3%'],
  ['Recorte por IA (4 objetos)', 'clique no objeto', 'sobreposição 0,980 a 0,994', '−1,3% a −0,4%'],
  ['Bandas de gel (proporção)', '1 : 2 : 0,5 : 1,5', '1 : 2,006 : 0,501 : 1,505', '≤ 0,4%'],
  ['Vídeo: quadro mostrado (MP4 H.264 e AV1, taxa variável, girado, fragmentado)', 'quadro pedido', '60 de 60 em cada arquivo', '0'],
  ['Vídeo: horários × ffprobe (gravação de tela, 4 850 quadros)', 'horário do arquivo', '4 850 de 4 850', '≤ 3,3 × 10⁻⁷ s'],
  ['Rastreamento manual (movimento conhecido)', '83,853 px/s', '83,853 px/s', '0%'],
], 'elaborada pelo autor (2026).'));

T.push(H2('4.3', 'Desempenho e tamanho'));
T.push(P(`A Tabela ${tn()} mostra o tempo das operações principais numa foto de 1600 × 1100 pixels, mediana de cinco execuções (três na subtração de fundo; na contagem de colônias, faixa de execuções isoladas), no ambiente descrito na seção 3.2. O arquivo único tem cerca de 720 kB, dos quais cerca de 340 kB são as fotos de exemplo embutidas.`));
T.push(...TAB('Tempo das operações principais (foto de 1600 × 1100 pixels)', ['Operação', 'Tempo (ms)'], [70, 30], [
  ['Distância de cor ao fundo e limiar de Otsu', '28'],
  ['Detectar e medir todos os objetos', '52'],
  ['Gradiente de Sobel', '136'],
  ['Área por clique', '145'],
  ['Contagem de colônias (placa de 1400 × 1100 px)', '620 a 820'],
  ['Subtração de fundo em cor, raio 80', '1 817'],
], 'elaborada pelo autor (2026).'));

/* ================= 5 DISCUSSÃO ================= */
T.push(H1('5', 'Discussão'));
T.push(P('A estratégia de traduzir os algoritmos do ImageJ e comparar os resultados valor a valor, em vez de apenas implementar os mesmos conceitos, mostrou-se necessária. Várias diferenças só apareceram nas comparações: o perímetro de formas com cantos agudos diferia até 0,15% porque o traçado do contorno começava em outro ponto; o perfil de linha diferia até 0,33 nível de cinza porque o ImageJ não arredonda o cinza nesse comando, embora arredonde nas medidas de intensidade; e o TIFF de 1 bit era lido com valores 0 e 1, em vez de 0 e 255. Cada uma foi corrigida e passou a ter um teste próprio. Esse histórico reforça que a equivalência entre programas de medição deve ser demonstrada por comparação numérica, e não presumida pela semelhança dos métodos, em linha com as boas práticas de computação científica (WILSON et al., 2014).'));
T.push(P('O uso de um assistente baseado em modelo de linguagem acelerou a construção — da primeira versão à 0.9.2 passaram-se dezenove dias —, mas também tornou a verificação ainda mais importante, porque um código plausível pode estar errado de formas sutis. A decisão de exigir um teste comparativo para cada função de medição respondeu a esse risco, e os testes estão publicados para que terceiros possam repeti-los.'));
T.push(P('Em relação ao ImageJ e às distribuições Fiji e ImageJ2, o MetricMod não pretende substituir a variedade de funções, a linguagem de macros nem o ecossistema de plugins. Seu foco é um conjunto de medições comuns em laboratório, com fluxos guiados, e a possibilidade de uso no celular e sem instalação. Em relação a ferramentas especializadas, como o OpenCFU para colônias (GEISSMANN, 2013), o Canopeo para cobertura vegetal (PATRIGNANI; OCHSNER, 2015) e o *Wound_healing_size_tool* para cicatrização (SUAREZ-ARNEDO et al., 2020), o MetricMod segue os mesmos princípios, mas reúne essas tarefas num único aplicativo com a mesma convenção de medida.'));
T.push(H2('5.1', 'Limitações'));
T.push(...lista([
  'as validações usaram imagens sintéticas; a comparação com amostras reais de laboratório, medidas também no ImageJ e manualmente por diferentes pessoas, ainda não foi feita;',
  'os testes automáticos rodam no Google Chrome; em outros navegadores, a decodificação de JPG pode diferir em um nível de cinza em alguns pixels, conforme o decodificador, e o formato HEIC só abre no Safari;',
  'em PNG em tons de cinza com transparência, formato raro em fotos de laboratório, o ImageJ altera os valores ao ler o arquivo pela biblioteca de imagens do Java (um pixel opaco de valor 176 é lido como 216), e o MetricMod mantém o valor do arquivo; nesse formato os dois não coincidem;',
  'a densitometria de bandas e os critérios de cobertura "verde" e "diferente do fundo" seguem o mesmo princípio do ImageJ, mas não o mesmo cálculo;',
  'o comando *Wound_healing_size_tool* não foi executado nas mesmas imagens de cicatrização, por não fazer parte da distribuição do ImageJ;',
  'o recorte por IA depende de um modelo treinado, foi comparado só com uma foto de teste e deve ser conferido em cada uso; um segundo modelo testado para remover o fundo (BiRefNet lite) excedeu a memória do navegador e não foi incluído;',
  'em vídeos com compressão, as cores dependem do decodificador do navegador e podem diferir em um ou dois níveis das de outro programa; para intensidade absoluta, convém usar pilhas TIFF ou sequências de imagens sem compressão; vídeos que o navegador não decodifica, como alguns AVI e MOV antigos, precisam ser convertidos antes;',
  'o MetricMod é destinado a pesquisa e ensino e não deve ser usado para diagnóstico clínico.',
]));

/* ================= 6 CONCLUSÃO ================= */
T.push(H1('6', 'Conclusão'));
T.push(P('O MetricMod mostra que é possível construir um aplicativo de medição de imagens que roda no navegador, no computador e no celular, sem instalação e sem bibliotecas externas, com resultados idênticos aos do ImageJ nas funções que os dois programas têm em comum. A separação entre núcleo de cálculo e interface permitiu comparar cada método diretamente com o ImageJ compilado do código-fonte oficial, e a regra de exigir essa comparação para cada função foi o que garantiu a equivalência, inclusive corrigindo diferenças que só os testes revelaram. O código, os testes, as macros do ImageJ e as imagens de teste estão publicados sob licença MIT, de modo que cada afirmação deste artigo pode ser verificada novamente, a cada versão.'));

/* ================= DECLARAÇÕES ================= */
T.push(HN('Disponibilidade de código e dados'));
T.push(P('Aplicativo: https://metricmod.github.io/. Código-fonte, testes, macros do ImageJ e imagens de teste: https://github.com/metricmod/metricmod.github.io (pasta codigo-fonte), sob a licença MIT. Os resultados deste artigo referem-se à versão 0.9.2. Para repetir as comparações, é preciso o ImageJ 1.54u; as instruções estão em codigo-fonte/testes/LEIA-ME-TESTES.md.'));
T.push(HN('Autoria e licenças'));
{ const AU = require('../apendice/autoria.js'); const ntab = tn();
  AU.autoria.forEach((t) => T.push(P(t.replace('{T}', String(ntab)).replace('{T2}', String(ntab + 1)))));
  AU.tabela.grupos.forEach(([g, rs]) => T.push(...TAB(g, AU.tabela.cols, AU.tabela.widths, rs, AU.tabela.fonte, 4)));
  T.push(HN('Declaração de uso de inteligência artificial'));
  T.push(P(AU.ia.intro));
  T.push(...lista(AU.ia.itens));
}
T.push(HN('Financiamento e conflito de interesses'));
T.push(P('[Preencher: fontes de financiamento, se houver, e declaração de conflito de interesses.]'));

/* ================= REFERÊNCIAS ================= */
const REFS = [
  require('../apendice/autoria.js').refs[0],
  'BEUCHER, S.; MEYER, F. The morphological approach to segmentation: the watershed transformation. *In*: DOUGHERTY, E. R. (ed.). **Mathematical morphology in image processing**. New York: Marcel Dekker, 1993. p. 433-481.',
  'BORGEFORS, G. Distance transformations in digital images. **Computer Vision, Graphics, and Image Processing**, [*s. l.*], v. 34, n. 3, p. 344-371, 1986.',
  'CIE – COMMISSION INTERNATIONALE DE L’ÉCLAIRAGE. **Colorimetry**. 3. ed. Vienna: CIE, 2004. (CIE 15:2004).',
  'CHEN, Z. *et al*. 0.1% data makes Segment Anything slim. **arXiv**, 2312.05284, 2023. Disponível em: https://arxiv.org/abs/2312.05284. Acesso em: 30 nov. 2026.',
  require('../apendice/autoria.js').refs[1],
  'DIJKSTRA, E. W. A note on two problems in connexion with graphs. **Numerische Mathematik**, [*s. l.*], v. 1, p. 269-271, 1959.',
  'DOURADO, F. W. de M. **Verificação da equivalência entre os métodos de medição do MetricMod e os do ImageJ**: relatório técnico de validação de software, versão 0.9.2. [*S. l.*]: o autor, 2026.',
  'FERREIRA, T.; RASBAND, W. **ImageJ user guide**: IJ 1.46r. Bethesda: National Institutes of Health, 2012. Disponível em: https://imagej.net/ij/docs/guide/. Acesso em: 23 nov. 2026.',
  'GEISSMANN, Q. OpenCFU, a new free and open-source software to count cell colonies and other circular objects. **PLOS ONE**, [*s. l.*], v. 8, n. 2, e54072, 2013. DOI: https://doi.org/10.1371/journal.pone.0054072.',
  'GONZALEZ, R. C.; WOODS, R. E. **Digital image processing**. 4. ed. New York: Pearson, 2018.',
  'HARTLEY, R.; ZISSERMAN, A. **Multiple view geometry in computer vision**. 2. ed. Cambridge: Cambridge University Press, 2004.',
  'INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO/IEC 14496-12**: information technology — coding of audio-visual objects — part 12: ISO base media file format. 7. ed. Geneva: ISO, 2022.',
  'KIMME, C.; BALLARD, D.; SKLANSKY, J. Finding circles by an array of accumulators. **Communications of the ACM**, [*s. l.*], v. 18, n. 2, p. 120-122, 1975.',
  'KIRILLOV, A. *et al*. Segment anything. *In*: IEEE/CVF INTERNATIONAL CONFERENCE ON COMPUTER VISION, 2023, Paris. **Proceedings** [...]. Piscataway: IEEE, 2023. p. 4015-4026.',
  'McCLOY, R. A. *et al*. Partial inhibition of Cdk1 in G2 phase overrides the SAC and decouples mitotic events. **Cell Cycle**, [*s. l.*], v. 13, n. 9, p. 1400-1412, 2014.',
  'MEIJERING, E.; DZYUBACHYK, O.; SMAL, I. Methods for cell and particle tracking. **Methods in Enzymology**, [*s. l.*], v. 504, p. 183-200, 2012. DOI: https://doi.org/10.1016/B978-0-12-391857-4.00009-4.',
  'MORTENSEN, E. N.; BARRETT, W. A. Intelligent scissors for image composition. *In*: ANNUAL CONFERENCE ON COMPUTER GRAPHICS AND INTERACTIVE TECHNIQUES, 22., 1995, Los Angeles. **Proceedings** [...]. New York: ACM, 1995. p. 191-198.',
  'OTSU, N. A threshold selection method from gray-level histograms. **IEEE Transactions on Systems, Man, and Cybernetics**, [*s. l.*], v. 9, n. 1, p. 62-66, 1979.',
  'PATRIGNANI, A.; OCHSNER, T. E. Canopeo: a powerful new tool for measuring fractional green canopy cover. **Agronomy Journal**, [*s. l.*], v. 107, n. 6, p. 2312-2320, 2015. DOI: https://doi.org/10.2134/agronj15.0150.',
  'RAMANUJAN, S. Modular equations and approximations to π. **Quarterly Journal of Mathematics**, Oxford, v. 45, p. 350-372, 1914.',
  'RUEDEN, C. T. *et al*. ImageJ2: ImageJ for the next generation of scientific image data. **BMC Bioinformatics**, [*s. l.*], v. 18, 529, 2017. DOI: https://doi.org/10.1186/s12859-017-1934-z.',
  'SCHINDELIN, J. *et al*. Fiji: an open-source platform for biological-image analysis. **Nature Methods**, [*s. l.*], v. 9, n. 7, p. 676-682, 2012. DOI: https://doi.org/10.1038/nmeth.2019.',
  'SCHNEIDER, C. A.; RASBAND, W. S.; ELICEIRI, K. W. NIH Image to ImageJ: 25 years of image analysis. **Nature Methods**, [*s. l.*], v. 9, n. 7, p. 671-675, 2012. DOI: https://doi.org/10.1038/nmeth.2089.',
  'STERNBERG, S. R. Biomedical image processing. **Computer**, [*s. l.*], v. 16, n. 1, p. 22-34, 1983.',
  'SUAREZ-ARNEDO, A. *et al*. An image J plugin for the high throughput image analysis of *in vitro* scratch wound healing assays. **PLOS ONE**, [*s. l.*], v. 15, n. 7, e0232565, 2020. DOI: https://doi.org/10.1371/journal.pone.0232565.',
  'W3C. **WebCodecs**: W3C working draft. [*S. l.*]: World Wide Web Consortium, 2025. Disponível em: https://www.w3.org/TR/webcodecs/. Acesso em: 8 dez. 2026.',
  'WILSON, G. *et al*. Best practices for scientific computing. **PLOS Biology**, [*s. l.*], v. 12, n. 1, e1001745, 2014. DOI: https://doi.org/10.1371/journal.pbio.1001745.',
  'WOEBBECKE, D. M. *et al*. Color indices for weed identification under various soil, residue, and lighting conditions. **Transactions of the ASAE**, St. Joseph, v. 38, n. 1, p. 259-269, 1995.',
];
T.push(HN('Referências'));
REFS.forEach((r) => T.push(new Paragraph({ children: rich(r), alignment: AlignmentType.LEFT, spacing: { line: 240, before: 0, after: 240 } })));
T.push(...require('../apendice/apendice.js')(D, { FONT, W, rich, run, numero: 'A' }));

/* ================= DOCUMENTO ================= */
const page = { size: { width: 11906, height: 16838 }, margin: { top: 1701, left: 1701, bottom: 1134, right: 1134, header: 1134, footer: 567 } };
const doc = new Document({
  creator: 'Fernando Wilson de Morais Dourado', title: 'MetricMod: construção de um aplicativo web de medição de imagens científicas com métodos equivalentes aos do ImageJ', language: 'pt-BR',
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 480, after: 240 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24 }, paragraph: { spacing: { before: 360, after: 240 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 240, after: 240 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: 'alin', levels: [{ level: 0, format: D.LevelFormat.LOWER_LETTER, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1069, hanging: 360 } } } }] }] },
  footnotes: { 1: { children: [new Paragraph({ children: [run('Autor e desenvolvedor do MetricMod. Repositório: https://github.com/metricmod/metricmod.github.io.', { size: 20 })] })] } },
  sections: [{
    properties: { page },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] })] }) },
    children: T,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(process.argv[2] || 'artigo.docx', b); console.log('ok', nt, 'tabelas', nf, 'figuras'); });
