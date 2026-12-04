type ClipResources = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  processor: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  visionModel: any;
};

let clipPromise: Promise<ClipResources> | null = null;

async function getClipModel(): Promise<ClipResources> {
  if (clipPromise) return clipPromise;

  clipPromise = (async () => {
    const { AutoProcessor, CLIPVisionModelWithProjection } = await import(
      '@huggingface/transformers'
    );
    const modelId = 'Xenova/clip-vit-base-patch32';
    const [processor, visionModel] = await Promise.all([
      AutoProcessor.from_pretrained(modelId),
      CLIPVisionModelWithProjection.from_pretrained(modelId, {
        dtype: 'q8',
      }),
    ]);
    return { processor, visionModel };
  })();

  return clipPromise;
}

/**
 * Computes a 512-dimensional L2-normalized CLIP image embedding in the browser.
 */
export async function computeClipEmbedding(imageSrc: string): Promise<number[]> {
  const { RawImage } = await import('@huggingface/transformers');
  const { processor, visionModel } = await getClipModel();

  const image = await RawImage.fromURL(imageSrc);
  const imageInputs = await processor(image);
  const { image_embeds } = await visionModel(imageInputs);

  const raw = Array.from(image_embeds.data as Float32Array);
  let norm = 0;
  for (const v of raw) norm += v * v;
  norm = Math.sqrt(norm) || 1;

  return raw.map((v) => Number((v / norm).toFixed(6)));
}
