# Extrai os trechos de código do ImageJ 1.54u e do MetricMod 0.9.1 para o apêndice (com arquivo e linhas).
import json
IJ='/home/claude/projeto/referencia/imagej1-source/'; MM='/home/claude/metricmod/'
def get(base,f,a,b): 
    L=open(base+f,encoding='utf-8').read().split('\n')[a-1:b]
    return '\n'.join(l.replace('\t','    ').rstrip() for l in L)
PARES=[
 ('Regra de pixels do polígono','Um pixel pertence à região quando seu centro está dentro do contorno; o ajuste de 1e-8 e o arredondamento (int)(x + 0,5) definem o desempate para centros exatamente sobre a borda.',
  [('ij/process/PolygonFiller.java',143,144),('ij/process/PolygonFiller.java',186,195)],[('src/core.js',50,61)]),
 ('Conversão de cor para cinza','Nas medidas de intensidade e no histograma, o ImageJ arredonda (R + G + B) ÷ 3 (somando 0,5 antes de truncar); no perfil de linha, usa o valor sem arredondar. O MetricMod faz o mesmo nos dois casos.',
  [('ij/process/ColorProcessor.java',1263,1273),('ij/process/ColorProcessor.java',402,411)],[('src/core.js',984,984),('src/core.js',1006,1007)]),
 ('Traçado do contorno (Wand)','Percorre a borda do objeto vértice a vértice, com os pixels de fora sempre à esquerda; o ponto e a direção de partida são os mesmos do Analyze Particles.',
  [('ij/gui/Wand.java',227,262)],[('src/core.js',143,161)]),
 ('Perímetro do contorno traçado','Soma dos deslocamentos horizontais e verticais, descontando (2 − √2) em cada canto contado.',
  [('ij/gui/PolygonRoi.java',1341,1378)],[('src/core.js',187,200)]),
 ('Perímetro de seleção à mão livre','Média móvel de 3 pontos ao longo do traçado e segmento de fechamento sem suavização.',
  [('ij/gui/PolygonRoi.java',1248,1271),('ij/gui/PolygonRoi.java',1300,1313)],[('src/core.js',205,218)]),
 ('Perímetro da elipse','Aproximação de Ramanujan: π [3(a + b) − √((3a + b)(a + 3b))].',
  [('ij/gui/OvalRoi.java',428,438)],[('src/core.js',1017,1017)]),
 ('Limiar de Otsu','Histograma normalizado e acumulado; o limiar é o nível que maximiza a variância entre as classes.',
  [('ij/process/AutoThresholder.java',865,903)],[('src/core.js',284,292)]),
 ('Subtração de fundo (rolling ball): construção da bola','Fator de redução e corte da calota conforme o raio; altura de cada ponto da bola = √(r² − x² − y²).',
  [('ij/plugin/filter/BackgroundSubtracter.java',867,883),('ij/plugin/filter/BackgroundSubtracter.java',890,915)],[('src/core.js',1064,1071)]),
 ('Subtração de fundo (rolling ball): redução e rolagem','A imagem é reduzida tomando o mínimo de cada bloco; a bola rola por baixo da superfície de intensidade e o fundo é o envelope das posições.',
  [('ij/plugin/filter/BackgroundSubtracter.java',634,659),('ij/plugin/filter/BackgroundSubtracter.java',673,729)],[('src/core.js',1076,1097)]),
 ('Subtração de fundo (rolling ball): subtração final em 8 bits','Valor − fundo + 0,5 (ou + 255,5 com fundo claro), limitado a 0–255 e truncado, em ponto flutuante de 32 bits.',
  [('ij/plugin/filter/BackgroundSubtracter.java',235,245)],[('src/core.js',1122,1126)]),
 ('Perfil de linha','Uma amostra por pixel ao longo da linha, com interpolação bilinear.',
  [('ij/process/ImageProcessor.java',1116,1139),('ij/process/ImageProcessor.java',2005,2027)],[('src/core.js',1004,1015)]),
 ('Máscara da elipse','Caixa em pixels inteiros; um pixel entra quando seu centro satisfaz (x − a)²/a² + (y − b)²/b² ≤ 1, com a e b iguais à metade da largura e da altura.',
  [('ij/gui/OvalRoi.java',403,425)],[('src/core.js',1020,1025)]),
 ('Feret da elipse','Feret e Feret mínimo da elipse são o maior e o menor lado da caixa, nos eixos, e não o fecho convexo do contorno.',
  [('ij/gui/OvalRoi.java',44,55)],[('src/app.js',189,193)]),
]
out=[]
for t,d,ij,mm in PARES:
    out.append({'t':t,'d':d,'ij':[{'f':f,'a':a,'b':b,'code':get(IJ,f,a,b)} for f,a,b in ij],'mm':[{'f':f,'a':a,'b':b,'code':get(MM,f,a,b)} for f,a,b in mm]})
json.dump(out,open('trechos.json','w'),ensure_ascii=False,indent=1)
for p in out:
    for k in ('ij','mm'):
        for s in p[k]:
            L=s['code'].split('\n'); print(f"== {p['t']} [{k}] {s['f']}:{s['a']}-{s['b']}\n  >> {L[0].strip()[:100]}\n  << {L[-1].strip()[:100]}")
