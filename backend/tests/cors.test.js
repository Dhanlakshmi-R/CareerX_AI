/**
 * CORS configuration tests.
 *
 * These run without a database: they exercise the origin normalisation that
 * protects the split Vercel (frontend) + Render (API) deployment from the
 * common "allowed origin has a trailing slash / whitespace" misconfiguration.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCorsOptions,
  getAllowedOrigins,
  normalizeOrigin,
} from '../config/cors.js';

const checkOrigin = (options, origin) =>
  new Promise((resolve, reject) => {
    options.origin(origin, (error, allowed) => {
      if (error) reject(error);
      else resolve(allowed);
    });
  });

describe('CORS origin normalisation', () => {
  it('strips whitespace, trailing slashes, paths and casing', () => {
    assert.equal(
      normalizeOrigin('  https://CareerX-AI.Vercel.App/  '),
      'https://careerx-ai.vercel.app'
    );
    assert.equal(
      normalizeOrigin('https://careerx-ai.vercel.app/login?from=email'),
      'https://careerx-ai.vercel.app'
    );
    assert.equal(normalizeOrigin(''), '');
  });

  it('builds a deduplicated production allowlist from comma-separated values', () => {
    const origins = getAllowedOrigins({
      NODE_ENV: 'production',
      CLIENT_ORIGIN: 'https://careerx-ai.vercel.app/, https://careerx-ai.vercel.app',
      CORS_EXTRA_ORIGINS: 'https://www.example.com',
    });

    assert.deepEqual(origins, [
      'https://careerx-ai.vercel.app',
      'https://www.example.com',
    ]);
    assert.ok(!origins.includes('http://localhost:5173'));
  });

  it('always keeps localhost available outside production', () => {
    const origins = getAllowedOrigins({ NODE_ENV: 'development', CLIENT_ORIGIN: '' });
    assert.ok(origins.includes('http://localhost:5173'));
    assert.ok(origins.includes('http://127.0.0.1:5173'));
  });

  it('falls back to the known deployments when production config is missing', () => {
    const origins = getAllowedOrigins({ NODE_ENV: 'production', CLIENT_ORIGIN: '   ,  ' });
    assert.ok(origins.includes('https://career-x-ai-psi.vercel.app'));
    assert.ok(origins.includes('https://careerx-ai-qhpj.vercel.app'));
    assert.ok(!origins.includes('http://localhost:5173'));
  });
});

describe('CORS request decisions', () => {
  const productionEnv = {
    NODE_ENV: 'production',
    CLIENT_ORIGIN: 'https://careerx-ai.vercel.app/',
  };

  it('allows the configured frontend origin despite a trailing slash', async () => {
    const options = buildCorsOptions(productionEnv);
    await assert.doesNotReject(checkOrigin(options, 'https://careerx-ai.vercel.app'));
  });

  it('rejects an origin that is not on the allowlist', async () => {
    const options = buildCorsOptions(productionEnv);
    await assert.rejects(checkOrigin(options, 'https://evil.example.com'), /Not allowed by CORS/);
  });

  it('allows requests without an Origin header', async () => {
    const options = buildCorsOptions(productionEnv);
    await assert.doesNotReject(checkOrigin(options, undefined));
  });

  it('still allows the known frontend when CLIENT_ORIGIN is unset', async () => {
    const options = buildCorsOptions({ NODE_ENV: 'production' });
    await assert.doesNotReject(checkOrigin(options, 'https://career-x-ai-psi.vercel.app'));
    await assert.rejects(checkOrigin(options, 'https://evil.example.com'), /Not allowed by CORS/);
  });

  it('supports an opt-in pattern for rotating preview domains', async () => {
    const options = buildCorsOptions({
      NODE_ENV: 'production',
      CLIENT_ORIGIN: 'https://careerx-ai.vercel.app',
      CORS_ALLOWED_ORIGIN_PATTERNS: '^https://careerx-ai-[a-z0-9-]+\\.vercel\\.app$',
    });

    await assert.doesNotReject(
      checkOrigin(options, 'https://careerx-ai-git-main-team.vercel.app')
    );
    await assert.rejects(
      checkOrigin(options, 'https://someone-else.vercel.app'),
      /Not allowed by CORS/
    );
  });
});
