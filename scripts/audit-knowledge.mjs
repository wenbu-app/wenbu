import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const catalogue = JSON.parse(await readFile('dist/knowledge/index.json', 'utf8'));
assert.equal(catalogue.guides.length, 24);
const headers = await readFile('dist/_headers', 'utf8');
assert.ok(headers.split('\n').filter((line) => /^(?:\/|https:\/\/)/.test(line)).length <= 100);
assert.ok(headers.split('\n').every((line) => line.length <= 2000));
let editions = 0;
for (const guide of catalogue.guides)
  for (const edition of guide.translations) {
    const local = (url) => 'dist' + new URL(url).pathname;
    const html = await readFile(local(edition.html) + 'index.html', 'utf8');
    const markdown = await readFile(local(edition.markdown), 'utf8');
    const json = JSON.parse(await readFile(local(edition.json), 'utf8'));
    assert.equal(json.id, guide.id);
    assert.ok(html.includes('type="text/markdown"'));
    assert.ok(html.includes('type="application/json"'));
    assert.ok(
      headers.includes(
        new URL(edition.markdown).pathname.replace(/\.md$/, '.*') +
          `\n  Link: <${edition.html}>; rel="canonical"`,
      ),
    );
    assert.ok(
      headers.includes(
        new URL(edition.json).pathname.replace(/\.json$/, '.*') +
          `\n  Link: <${edition.html}>; rel="canonical"`,
      ),
    );
    assert.ok(
      headers.includes(
        `/knowledge/${edition.locale}/*.md\n  Content-Type: text/markdown; charset=utf-8\n  X-Robots-Tag: noindex`,
      ),
    );
    if (guide.category === 'compare') {
      assert.ok(html.includes('class="comparison-downloads"'));
      assert.equal(json.category, 'compare');
      assert.equal(json.truncated, false);
      assert.ok(markdown.includes(json.intro));
      assert.ok(markdown.includes(json.conclusion));
      assert.ok(markdown.includes(json.reviewed));
      for (const row of json.rows)
        for (const cell of row) assert.ok(markdown.includes(cell.replace(/\|/g, '\\|')));
      for (const source of json.sources) assert.ok(markdown.includes(source.url));
      for (const section of json.outline) assert.ok(html.includes(`id="${section.id}"`));
      const graph = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(
        (m) => JSON.parse(m[1])['@graph'],
      );
      const owner = graph.find((x) => x.url === edition.html);
      assert.equal(owner.encoding[0].contentUrl, edition.markdown);
      assert.equal(owner['@type'], 'WebPage');
      assert.equal(owner.dateModified, undefined);
      editions++;
      continue;
    }
    assert.ok(html.includes('class="knowledge-figure"'));
    for (const section of json.outline)
      assert.ok(html.includes(`id="${section.id}"`), `${guide.slug}: missing visible section ${section.id}`);
    for (const source of json.sources)
      assert.ok(markdown.includes(source.url), `${guide.slug}: missing source`);
    assert.ok(markdown.includes(json.example.conclusion), `${guide.slug}: truncated example`);
    assert.ok(markdown.includes(json.faq.at(-1).answer), `${guide.slug}: truncated FAQ`);
    for (const match of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      const graph = JSON.parse(match[1])['@graph'];
      const article = graph.find((x) => x['@type'] === 'Article');
      assert.equal(article.dateModified, json.updated);
      assert.equal(article.url, edition.html);
      assert.equal(article.encoding[0].contentUrl, edition.markdown);
    }
    editions++;
  }
assert.deepEqual(
  catalogue.localizedGuides.map((edition) => edition.locale),
  ['zh-Hant', 'ja', 'es'],
);
for (const edition of catalogue.localizedGuides) {
  const local = (url) => 'dist' + new URL(url).pathname;
  const html = await readFile(local(edition.html) + 'index.html', 'utf8');
  const markdown = await readFile(local(edition.markdown), 'utf8');
  const json = JSON.parse(await readFile(local(edition.json), 'utf8'));
  assert.equal(json.locale, edition.locale);
  assert.equal(json.html, edition.html);
  assert.equal(json.scope, 'full');
  assert.equal(json.truncated, false);
  assert.ok(html.includes(json.answer) && markdown.includes(json.answer));
  assert.ok(html.includes(edition.markdown) && html.includes(edition.json));
  for (const section of json.sections) {
    assert.ok(markdown.includes(section.description) && html.includes(section.description));
    assert.ok(markdown.includes(section.sourceUrl) && html.includes(new URL(section.sourceUrl).pathname));
    assert.ok(html.includes(new URL(section.toolUrl).pathname));
    for (const step of section.steps) assert.ok(markdown.includes(step) && html.includes(step));
  }
  for (const entry of json.questions)
    assert.ok(markdown.includes(entry.answer) && html.includes(entry.answer));
  assert.ok(
    headers.includes(
      new URL(edition.markdown).pathname.replace(/\.md$/, '.*') +
        '\n  Link: <' +
        edition.html +
        '>; rel="canonical"',
    ),
  );
  editions++;
}
console.log(
  `Knowledge audit passed: ${editions} complete HTML/Markdown/JSON editions, anchors, sources and canonical metadata.`,
);
