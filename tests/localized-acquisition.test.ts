import { describe, expect, it } from 'vitest';
import { database } from './helpers/analytics-db';
import { analyticsReport } from '../worker/analytics-report';
import { recordService, requestContext } from '../worker/analytics';
import { contentTarget } from '../worker/traffic';
import { agentRequestSchema } from '../worker/agent-schema';
import { agentInstructions } from '../worker/agent';
import { internationalGuide, internationalMarkdown } from '../src/lib/international-guide';
import { localizedCardName } from '../src/lib/localized-tarot';
import { alternatePages, languageDestination } from '../src/lib/site-locales';

describe('language acquisition and tool attribution', () => {
  it('uses translated tool URLs and keeps two editions on original articles', () => {
    expect(alternatePages('/es/tarot/', 'es')).toContainEqual({ language: 'ja', path: '/ja/tarot/' });
    expect(alternatePages('learn/bazi-basics')).toHaveLength(3);
    expect(alternatePages('404')).toEqual([]);
    expect(alternatePages('learn', 'es').map(({ language }) => language)).toEqual(['zh-Hant', 'ja', 'es']);
    expect(alternatePages('learn', 'en').map(({ language }) => language)).toEqual([
      'zh-Hans',
      'en',
      'x-default',
    ]);
    expect(languageDestination('ja', 'learn/bazi-basics', 'en')).toEqual({
      path: '/ja/learn/',
      equivalent: false,
    });
    expect(contentTarget(new Request('https://wenbu.app/zh-hant/tarot/'))).toEqual({
      resource: 'html',
      locale: 'zh-Hant',
      page: '/tarot/',
    });
    expect(contentTarget(new Request('https://wenbu.app/es/learn/wrong-language-owner/'))).toBeUndefined();
    expect(contentTarget(new Request('https://wenbu.app/knowledge/es/wenbu-start.md'))).toEqual({
      resource: 'markdown',
      locale: 'es',
      page: '/learn/',
    });
    expect(internationalGuide('es').sections).toHaveLength(5);
    expect(internationalMarkdown('es')).toContain('https://wenbu.app/es/bazi/');
    expect(localizedCardName(0, 'es', '')).toBe('El Loco');
    expect(localizedCardName(77, 'ja', '')).toBe('ペンタクルのキング');
  });

  it('validates reply language independently of the unchanged lookup locale', () => {
    const original = { message: 'Explica la carta.', locale: 'en', consent: true };
    const request = agentRequestSchema.parse({ ...original, responseLanguage: 'es' });
    expect(request.locale).toBe('en');
    expect(agentInstructions(request)).toContain('Answer in clear, region-neutral Spanish.');
    expect(agentInstructions(agentRequestSchema.parse(original))).toContain('Answer in clear English.');
    expect(agentRequestSchema.safeParse({ ...original, responseLanguage: 'system' }).success).toBe(false);
  });

  it('keeps the first article attribution when a service request reaches a cold isolate', async () => {
    const db = database();
    db.sql.exec(
      "INSERT INTO editorial_publications (path, topic_id, revision, document_json, published_at, updated_at, run_id) VALUES ('learn/first-entry-cold-fixture', 't1', 'r1', '{}', 0, 0, 'fixture');",
    );
    db.env.EDITORIAL_ENABLED = 'true';
    const id = crypto.randomUUID();
    const headers = {
      'User-Agent': 'Mozilla/5.0 Chrome/131.0',
      'X-Wenbu-Client': 'web',
      'X-Wenbu-Analytics': JSON.stringify({
        session: id,
        visitor: crypto.randomUUID(),
        page: '/ja/bazi/',
        entry: '/en/learn/first-entry-cold-fixture/',
        locale: 'ja',
        source: 'google',
        medium: 'organic',
        campaign: 'none',
      }),
    };
    const request = new Request('https://wenbu.app/api/v1/bazi', { method: 'POST', headers });
    expect(requestContext(request)?.entry).toBe('/other/');
    await recordService(request, db.env, {
      event: 'calculation_succeeded',
      tool: 'bazi',
      status: 'complete',
      duration: 20,
    });
    expect(db.sql.prepare('SELECT session_id, page, entry_page, locale FROM events').get()).toEqual({
      session_id: id,
      page: '/bazi/',
      entry_page: '/learn/first-entry-cold-fixture/',
      locale: 'ja',
    });
    db.sql.close();
  });

  it('counts steps in order for the clicked tool and excludes unrelated or example results', async () => {
    const db = database();
    const start = Date.now() - 30000;
    const insert = db.sql.prepare(`
      INSERT INTO events (id,session_id,occurred_at,received_at,event,action,origin,page,entry_page,destination_page,
        visitor_id,locale,source,medium,campaign,device,browser,os,country,channel,tool,mode,status,actor_type)
      VALUES (?1,?2,?3,?3,?4,?5,?6,?7,'/learn/','/tarot/',?2,'es','google','organic','none',
        'desktop','chrome','macos','ES','web','tarot','none','complete','browser')
    `);
    for (const [i, suffix] of ['confirmed', 'example', 'other-tool', 'did-not-open'].entries()) {
      const base = start + i * 2000;
      const add = (delta: number, event: string, page: string, action = 'none', origin = 'client') =>
        insert.run(crypto.randomUUID(), suffix, base + delta, event, action, origin, page);
      add(0, 'page_view', '/learn/');
      add(10, 'cta_click', '/learn/', 'article-tool');
      if (suffix !== 'did-not-open') add(20, 'page_view', '/tarot/');
      add(
        30,
        'calculation_succeeded',
        suffix === 'other-tool' ? '/bazi/' : '/tarot/',
        suffix === 'example' ? 'example' : 'none',
        'server',
      );
    }
    const report = await analyticsReport(
      new URL('https://wenbu.app/api/admin/analytics?days=3&locale=es'),
      db.env,
    );
    expect(report.data.guide_journey[0]).toEqual({
      entries: 4,
      tool_clicks: 4,
      tool_opens: 3,
      confirmed_successes: 1,
    });
    db.sql.close();
  });
});
