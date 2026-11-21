import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Hono } from 'hono';
import {
  isSafeUrl,
  sanitizationMiddleware,
  sanitizePlainText,
  sanitizeRichText,
  sanitizeValue,
} from '../middleware/sanitization.js';

describe('sanitizationMiddleware', () => {
  it('strips HTML tags from request body', async () => {
    const app = new Hono();
    app.use('*', sanitizationMiddleware());
    app.post('/test', async (c) => {
      const body = c.get('sanitizedBody' as any);
      return c.json(body);
    });

    const res = await app.request('/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bio: '<script>alert(1)</script>Hello World' }),
    });

    const body = (await res.json()) as any;
    assert.strictEqual(body.bio, 'Hello World');
  });

  it('keeps the original body readable for the handler', async () => {
    const app = new Hono();
    app.use('*', sanitizationMiddleware());

    const res = await app.request('/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Budi' }),
    });

    assert.strictEqual(res.status, 404);
  });

  it('sanitizes JSON body without consuming the stream', async () => {
    const app = new Hono();
    app.use('*', sanitizationMiddleware());
    app.post('/echo', async (c) => {
      const original = await c.req.json();
      const sanitized = c.get('sanitizedBody' as any);
      return c.json({ original, sanitized });
    });

    const res = await app.request('/echo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '<b>Halo</b><img src=x onerror=alert(1)>' }),
    });

    const body = (await res.json()) as any;
    assert.strictEqual(body.original.title, '<b>Halo</b><img src=x onerror=alert(1)>');
    assert.strictEqual(body.sanitized.title, 'Halo');
  });

  it('applies rich text mode to configured fields', async () => {
    const app = new Hono();
    app.use('*', sanitizationMiddleware({ richTextFields: ['content'] }));
    app.post('/page', (c) => c.json(c.get('sanitizedBody' as any)));

    const res = await app.request('/page', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '<b>Judul</b>', content: '<p>Halo <b>dunia</b></p>' }),
    });

    const body = (await res.json()) as any;
    assert.strictEqual(body.title, 'Judul');
    assert.strictEqual(body.content, '<p>Halo <b>dunia</b></p>');
  });
});

describe('sanitizePlainText', () => {
  it('removes markup but keeps the text between tags', () => {
    assert.strictEqual(sanitizePlainText('<p>Halo <b>dunia</b></p>'), 'Halo dunia');
  });

  it('drops script and style content entirely', () => {
    assert.strictEqual(sanitizePlainText('a<script>alert(1)</script>b<style>.x{}</style>c'), 'abc');
  });

  it('keeps ordinary comparison text intact', () => {
    assert.strictEqual(sanitizePlainText('harga < 100 dan > 50'), 'harga < 100 dan > 50');
  });

  it('returns an empty string for nullish input', () => {
    assert.strictEqual(sanitizePlainText(null), '');
    assert.strictEqual(sanitizePlainText(undefined), '');
  });
});

describe('sanitizeRichText', () => {
  it('keeps allowlisted formatting tags', () => {
    const input = '<p>Halo <strong>dunia</strong></p><ul><li>satu</li></ul>';
    assert.strictEqual(sanitizeRichText(input), input);
  });

  it('removes script, iframe, and style blocks with their content', () => {
    const input =
      'A<script>alert(1)</script>B<iframe src="https://evil.test"></iframe>C<style>p{}</style>D';
    assert.strictEqual(sanitizeRichText(input), 'ABCD');
  });

  it('drops event handler attributes', () => {
    const input = '<img src="https://cdn.test/a.png" onerror="alert(1)" alt="foto">';
    assert.strictEqual(sanitizeRichText(input), '<img src="https://cdn.test/a.png" alt="foto" />');
  });

  it('drops javascript and data URLs', () => {
    assert.strictEqual(sanitizeRichText('<a href="javascript:alert(1)">klik</a>'), '<a>klik</a>');
    assert.strictEqual(
      sanitizeRichText('<a href="java&#115;cript:alert(1)">klik</a>'),
      '<a>klik</a>'
    );
    assert.strictEqual(sanitizeRichText('<img src="data:image/svg+xml;base64,AA==">'), '<img />');
  });

  it('adds rel=noopener to blank-target links', () => {
    assert.strictEqual(
      sanitizeRichText('<a href="https://tembus.test" target="_blank">x</a>'),
      '<a href="https://tembus.test" target="_blank" rel="noopener noreferrer">x</a>'
    );
  });

  it('neutralizes a stray angle bracket that cannot start a tag', () => {
    assert.strictEqual(sanitizeRichText('5 < 10 dan <b>tebal</b>'), '5 &lt; 10 dan <b>tebal</b>');
  });

  it('removes unknown tags but keeps their text', () => {
    assert.strictEqual(sanitizeRichText('<marquee>halo</marquee>'), 'halo');
  });
});

describe('isSafeUrl', () => {
  it('accepts http, https, mailto, tel, and relative URLs', () => {
    for (const url of [
      'https://a.test/x',
      'http://a.test',
      'mailto:a@b.test',
      'tel:+62811',
      '/produk/1',
      '#top',
    ]) {
      assert.strictEqual(isSafeUrl(url), true, url);
    }
  });

  it('rejects executable and embedded schemes', () => {
    for (const url of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      'file:///etc/passwd',
    ]) {
      assert.strictEqual(isSafeUrl(url), false, url);
    }
  });
});

describe('sanitizeValue', () => {
  it('recurses through nested objects and arrays', () => {
    const input = {
      title: '<b>A</b>',
      nested: { list: ['<i>x</i>', 2, null] },
    };
    assert.deepStrictEqual(sanitizeValue(input), {
      title: 'A',
      nested: { list: ['x', 2, null] },
    });
  });
});
