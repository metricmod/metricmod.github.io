/* MetricMod — recorte por inteligência artificial, rodando no próprio navegador (nada é enviado).
   Modelos (baixados na primeira vez e guardados pelo navegador para uso sem internet):
   - SlimSAM-77 (Segment Anything compactado; Chen et al., 2023; Kirillov et al., 2023), licença Apache 2.0:
     recorta o objeto indicado por cliques (pontos positivos e negativos).
   - BiRefNet lite (Zheng et al., 2024), licença MIT: separa automaticamente o primeiro plano do fundo.
   Biblioteca: Transformers.js (Hugging Face), licença Apache 2.0, carregada sob demanda.
   A IA só produz a máscara; as medidas são feitas depois com as mesmas regras do ImageJ (contagem de pixels,
   contorno traçado, Feret). */
(function (root) {
  'use strict';
  const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3';
  const MODELS = {
    sam: { id: 'Xenova/slimsam-77-uniform', nome: 'SlimSAM (clique inteligente)', mb: 40 },
    fundo: { id: 'onnx-community/BiRefNet_lite-ONNX', nome: 'BiRefNet lite (remover fundo)', mb: 224 },
  };
  let tf = null; const loaded = {};
  const lib = async () => {
    if (!tf) { tf = await import(/* webpackIgnore: true */ LIB); tf.env.allowLocalModels = false; tf.env.useBrowserCache = true; }
    return tf;
  };
  const device = async () => { try { if (navigator.gpu && await navigator.gpu.requestAdapter()) return 'webgpu'; } catch { /* sem WebGPU */ } return 'wasm'; };
  const prog = (cb) => (p) => { if (cb && p && p.status === 'progress' && p.total) cb(p.loaded, p.total, p.file); };
  const KEY = (k) => `metricmod.ia.${k}`;
  const toRaw = (T, rgba, W, H) => { const rgb = new Uint8ClampedArray(W * H * 3); for (let i = 0, j = 0; i < W * H; i++, j += 4) { rgb[i * 3] = rgba[j]; rgb[i * 3 + 1] = rgba[j + 1]; rgb[i * 3 + 2] = rgba[j + 2]; } return new T.RawImage(rgb, W, H, 3); };

  const IA = {
    MODELS,
    baixado: (k) => { try { return localStorage.getItem(KEY(k)) === '1'; } catch { return false; } },
    async carregar(k, onProg) {
      if (loaded[k]) return loaded[k];
      const T = await lib(), dev = await device(), m = MODELS[k];
      const opts = { device: dev, dtype: 'fp32', progress_callback: prog(onProg) };
      let model, processor;
      if (k === 'sam') { model = await T.SamModel.from_pretrained(m.id, opts); processor = await T.AutoProcessor.from_pretrained(m.id, { progress_callback: prog(onProg) }); }
      else { model = await T.AutoModel.from_pretrained(m.id, opts); processor = await T.AutoProcessor.from_pretrained(m.id, { progress_callback: prog(onProg) }); }
      try { localStorage.setItem(KEY(k), '1'); } catch { /* sem armazenamento */ }
      loaded[k] = { model, processor, device: dev };
      return loaded[k];
    },
    // Calcula (uma vez por foto) a codificação da imagem do SAM; os cliques seguintes são rápidos.
    async samPreparar(uid, rgba, W, H, onProg) {
      const s = await IA.carregar('sam', onProg);
      if (s.cache && s.cache.uid === uid && s.cache.W === W && s.cache.H === H) return s.cache;
      const T = await lib(), image = toRaw(T, rgba, W, H), inputs = await s.processor(image);
      const emb = await s.model.get_image_embeddings(inputs);
      s.cache = { uid, W, H, inputs, emb };
      return s.cache;
    },
    // pts: [[x, y, 1 = objeto | 0 = fundo], ...] em pixels da foto. Devolve Uint8Array W×H (1 = objeto).
    async samMascara(uid, rgba, W, H, pts, onProg) {
      const T = await lib(), s = await IA.carregar('sam', onProg), c = await IA.samPreparar(uid, rgba, W, H, onProg);
      const rs = c.inputs.reshaped_input_sizes[0]; // [altura, largura] da imagem redimensionada pelo SAM
      const P = pts.map(([x, y]) => [x / W * rs[1], y / H * rs[0]]);
      const input_points = new T.Tensor('float32', P.flat(), [1, 1, P.length, 2]);
      const input_labels = new T.Tensor('int64', pts.map((p) => BigInt(p[2])), [1, 1, P.length]);
      const out = await s.model({ ...c.emb, input_points, input_labels });
      const masks = await s.processor.post_process_masks(out.pred_masks, c.inputs.original_sizes, c.inputs.reshaped_input_sizes);
      const sc = out.iou_scores.data; let best = 0; for (let i = 1; i < sc.length; i++) if (sc[i] > sc[best]) best = i;
      const d = masks[0].data, N = W * H, m = new Uint8Array(N);
      for (let i = 0; i < N; i++) m[i] = d[best * N + i] ? 1 : 0;
      return { mask: m, score: sc[best] };
    },
    // Separa o primeiro plano do fundo na foto inteira. Devolve Uint8Array W×H com a opacidade (0–255).
    async fundo(rgba, W, H, onProg) {
      const T = await lib(), s = await IA.carregar('fundo', onProg);
      const image = toRaw(T, rgba, W, H), { pixel_values } = await s.processor(image);
      const { output_image } = await s.model({ input_image: pixel_values });
      const alpha = await T.RawImage.fromTensor(output_image[0].sigmoid().mul(255).to('uint8')).resize(W, H);
      return alpha.data;
    },
  };
  root.MM_IA = IA;
})(typeof self !== 'undefined' ? self : this);
