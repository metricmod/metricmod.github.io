// Conteúdo comum ao relatório e ao artigo: autoria, declaração de uso de IA e componentes de terceiros com licenças.
// Cada documento desenha com os próprios estilos; aqui ficam só os textos e as linhas da tabela.
const AUTOR = 'Fernando Wilson de Morais Dourado';

const autoria = [
  `O MetricMod foi concebido e desenvolvido por ${AUTOR}, titular dos direitos autorais sobre o programa, que o publica sob a licença MIT (aviso de direitos: "Copyright (c) 2026 ${AUTOR}"). A licença permite usar, copiar, modificar e redistribuir o programa, inclusive para fins comerciais, desde que o aviso de direitos e o texto da licença sejam mantidos; o programa é fornecido sem garantia. "Equipe MetricMod" é o nome do projeto e não designa outra pessoa.`,
  'Os trechos do núcleo de cálculo traduzidos do ImageJ (Apêndice A) vêm de código-fonte em domínio público, conforme o aviso de licença do próprio repositório do ImageJ, e podem ser incorporados a um programa sob a licença MIT. Não foi copiado código de nenhum outro programa. As imagens de teste, as fotos de exemplo embutidas no aplicativo e os vídeos de teste são sintéticos, gerados pelo autor por macros do ImageJ e por scripts próprios, e estão sob a mesma licença MIT; a única gravação real usada nos testes de vídeo é uma gravação de tela do próprio autor. Os ícones do aplicativo foram criados para o projeto. As fontes de texto são as do sistema do usuário e não são distribuídas com o aplicativo.',
  'Os componentes de terceiros dividem-se em dois grupos. O primeiro (Tabela {T}) é usado pelo aplicativo em funcionamento, mas não é distribuído com ele: a biblioteca de IA e o modelo SlimSAM são baixados pelo navegador do usuário, a partir dos servidores de origem, só quando ele usa o recorte por IA, e permanecem sob as próprias licenças, ambas permissivas. O segundo (Tabela {T2}) foi usado apenas para construir, testar e documentar o MetricMod e não faz parte do aplicativo; por isso as licenças desses programas não impõem obrigações ao MetricMod nem a quem o usa.',
];

const ia = {
  intro: 'Esta declaração segue a posição do Committee on Publication Ethics (COPE, 2023), segundo a qual ferramentas de IA não podem ser autoras de um trabalho, porque não podem assumir responsabilidade por ele, e o seu uso deve ser declarado de forma transparente, indicando qual ferramenta foi usada e como.',
  itens: [
    '**Ferramenta**: Claude, modelo de linguagem da empresa Anthropic, usado por meio do serviço Claude, com acesso a um ambiente Linux isolado onde o código era escrito e os testes eram executados. A versão final foi produzida com o modelo Claude Opus 5.5. Período de uso: de 19 de novembro a 8 de dezembro de 2026.',
    '**Para que foi usada**: escrever o código-fonte do aplicativo; escrever os testes automatizados, as macros do ImageJ e os scripts que geram as imagens sintéticas; executar esses testes e relatar os resultados; e redigir as versões preliminares deste documento e da documentação do programa.',
    '**O que coube ao autor**: definir o objetivo, o público e os requisitos do aplicativo; decidir quais funções seriam feitas e em que ordem; escolher o ImageJ como referência e a licença MIT; usar o aplicativo nas próprias fotos, no computador e no celular, e apontar problemas; revisar o texto; e aprovar cada versão publicada. O autor é responsável por todo o conteúdo do programa e deste documento, inclusive pelas partes produzidas com o assistente.',
    '**Como o risco de erro foi controlado**: código gerado por modelo de linguagem pode parecer correto e conter erros sutis. Por isso, nenhuma função de medição foi aceita sem um teste automatizado que a comparasse com o ImageJ 1.54u, compilado do código-fonte oficial, ou com o valor real de uma imagem sintética. Os testes, as macros e as imagens estão publicados e podem ser executados por qualquer pessoa, sem uso de IA. Vários erros foram encontrados dessa forma e corrigidos antes da publicação.',
    '**Origem dos números**: nenhum valor de resultado foi estimado ou escrito pelo assistente. Todos os números das tabelas foram obtidos executando os programas de teste publicados e podem ser reproduzidos. Nenhuma imagem de teste foi criada por IA generativa: as imagens sintéticas são desenhadas por regras fixas, com valor real conhecido.',
    '**Rastreabilidade**: o histórico do repositório registra a data e o conteúdo de cada alteração. Todas as alterações publicadas no repositório, desde a versão 0.6.0, trazem, na própria mensagem, a indicação de coautoria do assistente (Co-Authored-By: Claude) e o identificador da sessão de trabalho. As versões 0.1 a 0.5 foram feitas da mesma forma, antes de o repositório ser criado.',
    '**Dados enviados ao assistente**: apenas código, resultados de testes, imagens sintéticas e a gravação de tela do autor. Nenhum dado de pacientes, de amostras biológicas ou de terceiros foi enviado ao assistente.',
    '**Direitos sobre o que o assistente produziu**: os Termos de Serviço da Anthropic cedem ao usuário todos os direitos que a empresa tenha sobre as respostas geradas (ANTHROPIC, 2025). O assistente não é autor nem titular de direitos sobre o MetricMod.',
    '**IA dentro do aplicativo**: é uma função diferente do assistente usado na construção. O recorte por IA (SlimSAM) é opcional, roda no próprio aparelho do usuário, não envia imagens a nenhum servidor e só produz o contorno do objeto. Todas as medidas são calculadas pelos métodos validados, e o contorno pode ser conferido e corrigido. As demais funções do MetricMod não usam IA.',
  ],
};

const tabela = {
  titulo: 'Componentes de terceiros usados no MetricMod, versões e licenças',
  cols: ['Componente', 'Versão', 'Uso', 'Licença e titular'],
  widths: [24, 12, 32, 32],
  grupos: [
    ['Componentes usados pelo MetricMod em funcionamento, baixados pelo navegador do usuário e não distribuídos com o aplicativo', [
      ['Transformers.js', '3.3.3', 'Executar o modelo de recorte por IA no navegador', 'Apache 2.0, Hugging Face'],
      ['ONNX Runtime Web', '—', 'Motor de execução do modelo, na versão incluída no Transformers.js', 'MIT, Microsoft'],
      ['SlimSAM-77 (Xenova/slimsam-77-uniform)', '—', 'Modelo de recorte por IA', 'Apache 2.0, autores do SlimSAM; conversão de Xenova (Hugging Face)'],
      ['jsDelivr e Hugging Face Hub', '—', 'Servidores de onde a biblioteca e o modelo são baixados', 'Serviços gratuitos, sob os termos de cada um'],
    ]],
    ['Programas usados apenas para construir, testar e documentar o MetricMod, que não fazem parte do aplicativo', [
      ['ImageJ', '1.54u (commit a376e43)', 'Referência dos métodos e dos testes; trechos traduzidos (Apêndice A)', 'Domínio público, National Institutes of Health (EUA)'],
      ['Claude (Anthropic)', 'Claude Opus 5.5', 'Assistente de programação e de redação', 'Serviço sob os Termos da Anthropic; direitos sobre as respostas cedidos ao usuário'],
      ['OpenJDK', '21', 'Compilar e executar o ImageJ nos testes', 'GPL 2 com Classpath Exception, Oracle e colaboradores'],
      ['Xvfb', '—', 'Tela virtual para o ImageJ nos testes', 'MIT/X11, X.Org Foundation'],
      ['Node.js', '22.23', 'Testes do núcleo de cálculo; geração dos documentos', 'MIT, OpenJS Foundation'],
      ['Python', '3.13', 'Scripts de teste', 'PSF License, Python Software Foundation'],
      ['Pillow', '12.3', 'Leitura de imagens nos testes', 'MIT-CMU (HPND), Jeffrey A. Clark e colaboradores'],
      ['NumPy', '2.5', 'Comparação de imagens nos testes', 'BSD de 3 cláusulas, NumPy Developers'],
      ['Playwright', '1.63', 'Testes da interface no navegador', 'Apache 2.0, Microsoft'],
      ['Google Chrome for Testing', '153', 'Navegador dos testes de interface', 'Termos do Google Chrome; baseado no Chromium (BSD)'],
      ['FFmpeg (ffmpeg e ffprobe)', '6.1', 'Gerar os vídeos de teste e servir de referência de quadros e horários', 'LGPL 2.1 ou GPL 2, conforme a compilação, FFmpeg Developers'],
      ['docx', '9.8', 'Gerar os documentos em formato Word', 'MIT, Dolan Miu'],
      ['LibreOffice', '24.2', 'Converter os documentos para PDF', 'MPL 2.0, The Document Foundation'],
      ['Poppler (pdftotext, pdftoppm)', '24.02', 'Conferir as páginas dos documentos', 'GPL 2, colaboradores do Poppler'],
      ['Liberation Sans', '—', 'Fonte da Figura de arquitetura (convertida em imagem)', 'SIL Open Font License 1.1, Red Hat'],
      ['GitHub e GitHub Pages', '—', 'Repositório do código e publicação do aplicativo', 'Serviço sob os termos do GitHub'],
    ]],
  ],
  fonte: 'elaborada pelo autor (2026), a partir dos arquivos de licença de cada componente.',
};

const refs = [
  'ANTHROPIC. **Consumer terms of service**. San Francisco: Anthropic, 2025. Vigência a partir de 8 out. 2025. Disponível em: https://www.anthropic.com/legal/consumer-terms. Acesso em: 8 dez. 2026.',
  'COPE – COMMITTEE ON PUBLICATION ETHICS. **Authorship and AI tools**: COPE position statement. [*S. l.*]: COPE, 2023. Disponível em: https://publicationethics.org/cope-position-statements/ai-author. Acesso em: 8 dez. 2026.',
];

module.exports = { AUTOR, autoria, ia, tabela, refs };
