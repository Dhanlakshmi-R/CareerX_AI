import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVELOPMENT_API_URL,
  PRODUCTION_API_URL,
  normalizeApiBase,
  resolveApiBaseUrl,
} from '../src/services/apiUrl.js';

describe('API base URL resolution', () => {
  it('defaults a production build to the deployed Render API', () => {
    assert.equal(
      resolveApiBaseUrl({ configured: undefined, production: true }),
      PRODUCTION_API_URL
    );
    assert.equal(PRODUCTION_API_URL, 'https://careerx-ai-p9iw.onrender.com/api');
  });

  it('never lets a production build point at localhost', () => {
    const localValues = [
      'http://localhost:5000/api',
      'http://127.0.0.1:5000/api',
      ' http://localhost:5000 ',
    ];

    localValues.forEach((configured) => {
      assert.equal(
        resolveApiBaseUrl({ configured, production: true }),
        PRODUCTION_API_URL
      );
    });
  });

  it('keeps a valid absolute production URL and appends /api', () => {
    assert.equal(
      resolveApiBaseUrl({
        configured: ' https://careerx-ai-p9iw.onrender.com/\n',
        production: true,
      }),
      'https://careerx-ai-p9iw.onrender.com/api'
    );
    assert.equal(
      resolveApiBaseUrl({
        configured: 'https://api.example.com/api/',
        production: true,
      }),
      'https://api.example.com/api'
    );
  });

  it('uses the local backend during development', () => {
    assert.equal(
      resolveApiBaseUrl({ configured: undefined, production: false }),
      DEVELOPMENT_API_URL
    );
    assert.equal(
      resolveApiBaseUrl({
        configured: 'http://localhost:5000/api',
        production: false,
      }),
      DEVELOPMENT_API_URL
    );
  });

  it('normalises trailing slashes without duplicating /api', () => {
    assert.equal(normalizeApiBase('https://example.com/api/'), 'https://example.com/api');
    assert.equal(normalizeApiBase(' https://example.com '), 'https://example.com/api');
  });
});
