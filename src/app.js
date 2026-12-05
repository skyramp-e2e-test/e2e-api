'use strict';

const express = require('express');
const { createStore } = require('./store');
const { roundTo } = require('./roundTo');

const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 20;

function validateTags(tags) {
  if (tags === undefined) return null;
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string')) {
    return 'tags must be an array of strings';
  }
  if (tags.length > MAX_TAGS) return `tags must have at most ${MAX_TAGS} entries`;
  for (const tag of tags) {
    const t = tag.trim();
    if (t === '') return 'tags must not be empty';
    if (t.length > MAX_TAG_LENGTH) return `tags must be at most ${MAX_TAG_LENGTH} characters`;
  }
  return null;
}

function normalizeTags(tags) {
  return tags.map((t) => t.trim().toLowerCase());
}

function validateItem(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  const { name, description } = body;
  if (!partial || name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') {
      return 'name is required and must be a non-empty string';
    }
  }
  if (description !== undefined && typeof description !== 'string') {
    return 'description must be a string';
  }
  const tagError = validateTags(body.tags);
  if (tagError) return tagError;
  if (partial && name === undefined && description === undefined && body.tags === undefined) {
    return 'At least one of name or description must be provided';
  }
  return null;
}

function pickFields({ name, description, tags }) {
  const fields = {};
  if (name !== undefined) fields.name = name.trim();
  if (description !== undefined) fields.description = description;
  if (tags !== undefined) fields.tags = normalizeTags(tags);
  return fields;
}

function tagFilter(query) {
  if (query.tag === undefined) return { tag: null };
  if (typeof query.tag !== 'string') return { error: 'tag must be a single string' };
  return { tag: query.tag.trim().toLowerCase() };
}

function createApp({ store = createStore() } = {}) {
  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: roundTo(process.uptime(), 2) });
  });

  const router = express.Router();

  const MAX_LIMIT = 100;

  router.get('/', (req, res) => {
    let items = store.list();

    const { tag, error: tagError } = tagFilter(req.query);
    if (tagError) return res.status(400).json({ error: tagError });
    if (tag !== null) items = items.filter((item) => item.tags.includes(tag));

    if (req.query.q !== undefined) {
      if (typeof req.query.q !== 'string') {
        return res.status(400).json({ error: 'q must be a single string' });
      }
      const needle = req.query.q.toLowerCase();
      items = items.filter((item) => item.name.toLowerCase().includes(needle));
    }

    if (req.query.sort !== undefined) {
      if (req.query.sort !== 'name') {
        return res.status(400).json({ error: "sort must be 'name'" });
      }
      items = [...items].sort((a, b) =>
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
      );
    }

    if (req.query.offset !== undefined) {
      const rawOffset = String(req.query.offset);
      if (!/^\d+$/.test(rawOffset)) {
        return res.status(400).json({ error: 'offset must be a non-negative integer' });
      }
      items = items.slice(Number(rawOffset));
    }

    if (req.query.limit === undefined) return res.json(items);

    const raw = String(req.query.limit);
    if (!/^\d+$/.test(raw)) {
      return res.status(400).json({ error: 'limit must be a positive integer' });
    }
    const limit = Number(raw);
    if (limit < 1) {
      return res.status(400).json({ error: 'limit must be a positive integer' });
    }
    if (limit > MAX_LIMIT) {
      return res.status(400).json({ error: `limit must not exceed ${MAX_LIMIT}` });
    }
    return res.json(items.slice(0, limit));
  });

  //router.get('/', (req, res) => {
  //  res.json(store.list());
  //});

  router.get('/count', (req, res) => {
    const { error: tagError } = tagFilter(req.query);
    if (tagError) return res.status(400).json({ error: tagError });
    return res.json({ count: store.list().length });
  });

  router.get('/:id', (req, res) => {
    const item = store.get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    return res.json(item);
  });

  router.post('/', (req, res) => {
    const error = validateItem(req.body);
    if (error) return res.status(400).json({ error });
    return res.status(201).json(store.create(pickFields(req.body)));
  });

  router.put('/:id', (req, res) => {
    const error = validateItem(req.body);
    if (error) return res.status(400).json({ error });
    const fields = { description: '', tags: [], ...pickFields(req.body) };
    const item = store.update(req.params.id, fields);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    return res.json(item);
  });

  router.patch('/:id', (req, res) => {
    const error = validateItem(req.body, { partial: true });
    if (error) return res.status(400).json({ error });
    const item = store.update(req.params.id, pickFields(req.body));
    if (!item) return res.status(404).json({ error: 'Item not found' });
    return res.json(item);
  });

  router.delete('/:id', (req, res) => {
    if (!store.remove(req.params.id)) return res.status(404).json({ error: 'Item not found' });
    return res.status(204).end();
  });

  app.use('/api/items', router);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found', path: req.path });
  });

  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON' });
    }
    return res.status(err.status || 500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
