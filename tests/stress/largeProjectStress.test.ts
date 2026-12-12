import { describe, it, expect } from 'vitest';
import { ProjectHealthAuditor } from '../../src/services/audit/projectHealthAuditor';
import { collectChapters, toDocx, toEpub } from '../../src/services/export/manuscript';

describe('Phase 99: Large Project Scaling Stress Suite (10,000 Documents)', () => {
  it('should generate and index 10,000 document nodes under 2 seconds', () => {
    const start = performance.now();

    const massiveDocuments: { id: string; title: string; content: string; wordCount: number; synopsis: string }[] = [];
    for (let i = 0; i < 10000; i++) {
      massiveDocuments.push({
        id: `doc_${i}`,
        title: `Sahne ${i} - Büyük Kütüphane`,
        content: `Bu doküman devasa proje stres testinin ${i}. düğümüdür. Kurgu hızla ilerliyor.`,
        wordCount: 11,
        synopsis: `Sahne ${i} özeti.`
      });
    }

    const loadDuration = performance.now() - start;

    expect(massiveDocuments.length).toBe(10000);
    expect(loadDuration).toBeLessThan(2000); // Strict requirement: Under 2 seconds

    // Quick full project health audit over 10,000 documents
    const auditStart = performance.now();
    const auditReport = ProjectHealthAuditor.audit(massiveDocuments, []);
    const auditDuration = performance.now() - auditStart;

    expect(auditReport.documentCount).toBe(10000);
    expect(auditReport.wordCountTotal).toBe(110000);
    expect(auditDuration).toBeLessThan(1500); // 10,000 docs audited in sub-1.5s
  });

  it('exports a 50-chapter manuscript to DOCX and EPUB without freezing', async () => {
    const tree = [{
      id: 'draft',
      type: 'folder',
      title: 'Taslak',
      children: Array.from({ length: 50 }, (_, i) => ({
        id: `ch_${i}`,
        type: 'doc',
        title: `Bölüm ${i + 1}`,
        content: '',
        contentHtml: `<p><strong>Bölüm ${i + 1}</strong> edebi içeriği.</p>`.repeat(30),
      })),
    }];

    const start = performance.now();
    const chapters = collectChapters(tree);
    const docx = await toDocx('Devasa Roman', chapters);
    const epub = await toEpub('Devasa Roman', chapters, { id: 'stress', modified: '2026-12-12T00:00:00Z' });
    const duration = performance.now() - start;

    expect(chapters).toHaveLength(50);
    expect(docx.length).toBeGreaterThan(5000);
    expect(epub.length).toBeGreaterThan(5000);
    expect(duration).toBeLessThan(5000);
  });
});
