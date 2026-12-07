const {
  slugify,
  truncate,
  capitalize,
  extractKeywords,
  calculateReadabilityScore,
  clamp,
} = require('../dist/index');
const {
  validateKeyword,
  validateProjectId,
  validateLanguage,
  validateRegion,
} = require('../dist/validation');
const {
  WorkflowStage,
  WorkflowStatus,
  KeywordInputStageSchema,
  ContentGenerationStageSchema,
} = require('../dist/workflow');

describe('@k2w/utils', () => {
  test('slugify and truncate normalize strings cleanly', () => {
    expect(slugify('  Modular Office Container 2026! ')).toBe('modular-office-container-2026');
    expect(truncate('Short title', 20)).toBe('Short title');
    expect(truncate('Very long SEO article headline here', 15)).toBe('Very long SE...');
    expect(capitalize('hELLO')).toBe('Hello');
    expect(clamp(150, 0, 100)).toBe(100);
  });

  test('extractKeywords filters short tokens and deduplicates', () => {
    expect(extractKeywords('SEO and AI for SEO workflows!', 3)).toEqual(['seo', 'and', 'for', 'workflows']);
  });

  test('calculateReadabilityScore bounds scores cleanly', () => {
    expect(calculateReadabilityScore('')).toBe(0);
    const score = calculateReadabilityScore('Simple words work well. Users read fast and clear text.');
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  test('validation helpers enforce bounds and supported locales', () => {
    expect(validateKeyword('').isValid).toBe(false);
    expect(validateKeyword('a'.repeat(101)).isValid).toBe(false);
    expect(validateKeyword('modular home').isValid).toBe(true);
    expect(validateProjectId('proj-1').isValid).toBe(true);
    expect(validateLanguage('en').isValid).toBe(true);
    expect(validateLanguage('xx').isValid).toBe(false);
    expect(validateRegion('US').isValid).toBe(true);
    expect(validateRegion('ZZ').isValid).toBe(false);
  });

  test('workflow schemas validate stage payloads', () => {
    expect(WorkflowStage.CONTENT_GENERATION).toBe('content_generation');
    expect(WorkflowStatus.PENDING).toBe('pending');
    expect(
      KeywordInputStageSchema.safeParse({
        keywords: ['shipping container office'],
        market: 'US',
        language: 'en',
        searchIntent: 'commercial',
        projectId: 'proj-1',
      }).success,
    ).toBe(true);

    expect(
      ContentGenerationStageSchema.safeParse({
        keywordId: 'kw-1',
        clusterId: 'cl-1',
        template: 'article',
        targetWordCount: 100,
        language: 'en',
        region: 'US',
      }).success,
    ).toBe(false);
  });
});
