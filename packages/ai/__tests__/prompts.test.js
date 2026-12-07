const { K2WPromptTemplates, ContentGenerationInputSchema } = require('../dist/index');

describe('@k2w/ai', () => {
  test('builds content generation prompts with expected metadata', () => {
    const prompt = K2WPromptTemplates.getContentGenerationPrompt({
      keyword: 'prefab modular office',
      language: 'en',
      region: 'US',
      targetAudience: 'SMB Founders',
      wordCount: 1200,
    });

    expect(prompt).toContain('prefab modular office');
    expect(prompt).toContain('~1200 words');
    expect(prompt).toContain('US market specifics');
  });

  test('builds image generation prompt with content ID naming', () => {
    const prompt = K2WPromptTemplates.getImageGenerationPrompt({
      keyword: 'container workspace',
      region: 'US',
      language: 'en',
      contentId: 'cnt-42',
    });

    expect(prompt).toContain('IMG_cnt-42_01/02/03');
  });

  test('validates ContentGenerationInputSchema defaults and bounds', () => {
    const parsed = ContentGenerationInputSchema.parse({
      keyword: 'seo automation',
      language: 'en',
      region: 'US',
    });

    expect(parsed.wordCount).toBe(1000);
    expect(parsed.contentType).toBe('article');
    expect(parsed.tone).toBe('professional');
    expect(() =>
      ContentGenerationInputSchema.parse({ keyword: '', language: 'en', region: 'US' }),
    ).toThrow();
  });
});
