# ATOM — v1.0

Projeto acadêmico: Processamento Digital de Imagens e Computação Gráfica — tema Avatar espelhado.

**Identidade:** ATOM é uma homenagem discreta ao robô de *Gigantes de Aço* (Real Steel). O projeto utiliza um personagem e uma identidade visual próprios; a referência é o nome e o conceito de espelhar movimentos. Não há modelos, imagens ou outros recursos extraídos do filme.

**Integrantes:** Yuri Manoel. **Professor:** Daniel Corrêa da Silva.

## Executar

Node.js 22.12+ ou 20.19+. Na raiz:

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

Abra a URL informada pelo Vite. Webcam requer localhost ou HTTPS. A primeira inicialização baixa os pesos do BlazePose Lite e precisa de internet. A inferência e o processamento de vídeo são locais. Nenhuma imagem da webcam é enviada a um servidor pela aplicação.

1. Ative a câmera. Saia do enquadramento e clique em **Calibrar fundo**; retorne à câmera. A primeira referência automática pode incluir o usuário, então recalibre.
2. Movimente-se. A câmera 3D pode orbitar, aproximar e trocar entre vistas frontal/lateral. A opção tela cheia amplia o palco.
3. Ajuste os parâmetros de OpenCV (Gaussiano, limiar, morfologia, supressão de sombras e razão mínima), confiança, suavização e intervalo da inferência.
4. Ligue **Sobel GPU (bônus)** e mantenha o painel de processamento 3D visível para demonstrar a detecção de bordas na máscara. Ganho Sobel ajustável.
5. FPS (stats.js), inferências/s, pontos confiáveis (dos 17 usados no esqueleto) e tensores ativos são métricas distintas. A área da máscara ativa não equivale a uma medida de velocidade física.

## Retoques visuais da v1.0

Interface grafite com acentos âmbar, logotipo geométrico próprio, identificação UNIT 01, materiais metálicos, detalhes mecânicos e palco circular. A lógica de rastreamento, as restrições articulares, o OpenCV e o shader Sobel são preservados da RC1.

## Pipeline

```text
Webcam → recorte 320×240 → OpenCV GaussianBlur
                        ├─→ imagem RGBA suavizada → BlazePose Lite (TensorFlow.js)
                        │   → 33 landmarks 2D/3D → 17 articulações + pontos de mão
                        │   → normalização → filtros temporais → IK dos braços
                        │   → avatar e orientação de cabeça/punhos no Three.js
                        └─→ cinza → absdiff com fundo → limiarização
                            → supressão heurística de sombras por cor
                            → morfologia → máscara → CanvasTexture na cena 3D
                            → ShaderMaterial Sobel (opcional)
                            → área ativa controla emissividade do avatar
```

A captura preserva proporção 4:3. As coordenadas 3D do BlazePose são estimadas relativamente ao corpo, não são medidas físicas de profundidade. A adaptação inverte e espelha eixos para a cena. O comprimento do tronco e a largura de ombros/quadris são fixos no espaço canônico. A cinemática de dois segmentos limita a flexão a 2–150 graus e estabiliza a dobra quando a pose é ambígua; não é uma simulação biomecânica completa. Ombros são reancorados ao tronco rotacionado, cabeça recebe orientação suavizada e punhos usam os pontos de indicador/mínimo quando confiáveis. Os dedos são fixos. Membros ocultos conservam brevemente a direção relativa (até 500 ms nos braços) e relaxam; pernas ausentes usam repouso estimado. Oclusões prolongadas podem perder a pose. Não há teste de colisão corporal completo.

### Operações de PDI

- Filtragem gaussiana (`GaussianBlur`): suavização configurável da entrada da IA.
- Conversão RGBA → cinza (`cvtColor`).
- Subtração de fundo (`absdiff`): referência estática recalibrável.
- Limiarização (`threshold`): seleção de diferenças de intensidade.
- Redução heurística de sombras: suprime escurecimentos de cromaticidade semelhante ao fundo, com tolerância e razão mínima configuráveis. Tolerância zero desliga. Pode remover roupas escuras semelhantes ao fundo; não é segmentação semântica.
- Morfologia (`morphologyEx`): abertura e fechamento com elemento elíptico para reduzir ruídos e preencher pequenas lacunas.
- Bônus GPU: fragment shader GLSL próprio aplica Sobel 3×3 à textura dinâmica da máscara. A magnitude do gradiente é exibida na cena. Não é uma comparação quantitativa CPU/GPU; é uma implementação de filtro na GPU.

### Organização

`src/capture.js`: webcam; `src/vision`: OpenCV, adaptador, detector e filtro de sombras; `src/scene`: Three.js, avatar, IK, escala e shader; `src/main.js`: orquestração e GUI; `tests`: testes unitários sem câmera. Três luzes, materiais, geometria, OrbitControls, CanvasTexture, setAnimationLoop e stats.js. Inferências serializadas. Mats reutilizados e descartados, detector descartado no encerramento; telemetria de tensores usa `tf.memory()`. `@mediapipe/pose` permanece como dependência de compatibilidade do pacote de detecção; o runtime selecionado é exclusivamente `tfjs`. MoveNet não é instanciado.

## Checklist de entrega

- [ ] Confirmar disponibilidade do tema com o professor.
- [ ] O scaffold desta base foi montado manualmente com estrutura Vanilla. Para atender literalmente à criação via `npm create vite@latest`, crie um projeto Vanilla novo com `npm create vite@latest atom-entrega -- --template vanilla` e copie os arquivos deste ZIP para a raiz, sobrescrevendo os correspondentes; mantenha o `package.json` deste projeto. Execute os comandos acima.
- [ ] Preencher integrantes; incluir capturas reais da aplicação nesta documentação.
- [ ] Testar npm install, dev, build e preview; confirmar desempenho >= 15 FPS no computador do laboratório.
- [ ] Validar ao vivo: rotação 180°, mãos na cintura, cruzamento, socos, punhos, cabeça, aproximação, oclusão, pernas cortadas e alternância do shader; observar a memória durante vários minutos.
- [ ] Criar repositório GitHub com histórico de commits de todos os integrantes.
- [ ] Publicar Vercel/Netlify (build `npm run build`, saída `dist`); inserir links no README.
- [ ] Gravar vídeo de 3–5 minutos e preparar demonstração de 10 minutos.

## Roteiro de apresentação (10 minutos)

| Tempo | Conteúdo |
|---|---|
| 0–1 min | Objetivo e tema |
| 1–3 min | Webcam, OpenCV, calibração e parâmetros |
| 3–5 min | BlazePose e coordenadas estimadas |
| 5–7 min | Avatar, IK, oclusões, proporções, câmera orbital |
| 7–8 min | Shader GLSL, comparação visual da máscara e das bordas |
| 8–9 min | FPS, inferências/s, memória e limitações |
| 9–10 min | Demonstração final / perguntas |

## Referências e autoria

- https://vite.dev/guide/
- https://threejs.org/docs/
- https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html
- https://github.com/tensorflow/tfjs-models/tree/master/pose-detection/src/blazepose_tfjs
- https://blog.tensorflow.org/2021/05/high-fidelity-pose-tracking-with-mediapipe-blazepose-and-tfjs.html
- Código desenvolvido iterativamente com auxílio de ChatGPT (OpenAI). A equipe deve compreender e revisar o código, documentar suas contribuições e citar o uso de IA conforme o enunciado.

**Estado:** versão visual sobre a RC1 validada pelo usuário; a nova apresentação visual e o build ainda requerem homologação. Testes unitários cobrem adaptação de pontos, IK, escala e supressão de sombras; não substituem testes de navegador, webcam, compilação de shader e desempenho em laboratório.
