/**
 * Subject-isolated encyclopedia lookup for the companion shell.
 * Uses the same-origin search API when the Express host is present,
 * and falls back to the static encyclopedia JSON on Firebase Hosting.
 */
const global = typeof window !== 'undefined' ? window : globalThis;

(function (global) {
  'use strict';

  var ALIASES = {
    bio: 'biology', biology: 'biology', biologie: 'biology',
    deu: 'german', german: 'german', deutsch: 'german',
    eng: 'english', english: 'english', englisch: 'english',
    frz: 'french', french: 'french', franzoesisch: 'french', 'französisch': 'french',
    geo: 'geography', geography: 'geography', geografie: 'geography', erdkunde: 'geography',
    hist: 'history', history: 'history', geschichte: 'history',
    ler: 'ler', ethik: 'ler', ethics: 'ler',
    math: 'math', maths: 'math', mathematik: 'math',
    pb: 'politische_bildung', pol: 'politische_bildung', politik: 'politische_bildung', politische_bildung: 'politische_bildung',
    phys: 'physics', physics: 'physics', physik: 'physics',
    wat: 'wat',
    ai: 'ai', ki: 'ai', 'künstliche intelligenz': 'ai', 'kuenstliche intelligenz': 'ai', 'artificial intelligence': 'ai'
  };

  var SYNONYMS = {
    photosynthese: ['fotosynthese'],
    photosynthesis: ['fotosynthese', 'photosynthese'],
    fotosynthese: ['photosynthese'],
    glucose: ['glukose', 'glucose'],
    glukose: ['glucose'],
    hallucination: ['halluzination'],
    halluzination: ['hallucination'],
    overfitting: ['überanpassung', 'ueberanpassung'],
    'überanpassung': ['overfitting'],
    rag: ['retrieval']
  };

  var STOP = {
    aber: 1, auch: 1, dass: 1, eine: 1, einem: 1, einen: 1, einer: 1, eines: 1,
    'für': 1, oder: 1, und: 1, von: 1, with: 1, from: 1, that: 1, this: 1, have: 1,
    what: 1, when: 1, your: 1, meine: 1, dein: 1, deine: 1, nicht: 1, nach: 1,
    'über': 1, bitte: 1, 'erkläre': 1, explain: 1, notes: 1, notiz: 1, notizen: 1
  };

  var bookCache = {};
  var indexCache = null;

  function normalizeSubject(subjectId) {
    var key = String(subjectId || '').trim().toLowerCase();
    return ALIASES[key] || key;
  }

  function looksLikeAi(query) {
    return /\b(ki|ai|künstliche intelligenz|artificial intelligence|sprachmodell|halluzination|hallucination|overfitting|überanpassung)\b/i.test(query || '');
  }

  function inferSubject(query) {
    var q = String(query || '').toLowerCase();
    if (looksLikeAi(q)) return 'ai';
    if (/fotosynthese|photosynthese|photosynthesis|chloroplast|zellatmung/.test(q)) return 'biology';
    if (/\bohm|hooke|newton|stromstärke|widerstand/.test(q)) return 'physics';
    if (/gleichung|bruch|hauptnenner|lineare funktion/.test(q)) return 'math';
    if (/passé|etre|être|französ/.test(q)) return 'french';
    return '';
  }

  function resolveSubject(subjectCode, subjectName, query) {
    if (looksLikeAi(query)) return 'ai';
    var fromCode = normalizeSubject(subjectCode);
    if (fromCode && fromCode !== 'general' && fromCode !== 'all' && ALIASES[String(subjectCode || '').trim().toLowerCase()]) {
      return fromCode;
    }
    var fromName = normalizeSubject(subjectName);
    if (fromName && ALIASES[String(subjectName || '').trim().toLowerCase()]) return fromName;
    return inferSubject(query);
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .split(/[^a-zäöüß0-9]+/i)
      .map(function (token) { return token.trim(); })
      .filter(function (token) { return token.length >= 4 && !STOP[token]; });
  }

  function expand(tokens) {
    var out = {};
    tokens.forEach(function (token) {
      out[token] = 1;
      (SYNONYMS[token] || []).forEach(function (syn) { out[syn] = 1; });
    });
    return Object.keys(out);
  }

  function excerptFromPage(text) {
    var definition = /DEFINITION\s+([\s\S]{40,320}?)(?:\n[A-ZÄÖÜ /-]{4,}|\nPROZESS|$)/.exec(text || '');
    var source = (definition && definition[1] ? definition[1] : text || '').replace(/\s+/g, ' ').trim();
    return source.slice(0, 280);
  }

  function searchBooks(books, query, limit) {
    var tokens = expand(tokenize(query));
    if (!tokens.length) return [];
    var hits = [];
    (books || []).forEach(function (book) {
      (book.pages || []).forEach(function (page) {
        var hay = String(page.text || '').toLowerCase();
        var heading = String(page.text || '').split('\n').slice(0, 2).join(' ').toLowerCase();
        var definitionHay = excerptFromPage(page.text).toLowerCase();
        var score = 0;
        tokens.forEach(function (token) {
          if (heading.indexOf(token) !== -1) score += 6;
          else if (hay.indexOf(token) !== -1) score += 1;
          if (definitionHay.indexOf(token) !== -1) score += 3;
          var occurrences = hay.split(token).length - 1;
          if (occurrences > 1) score += Math.min(occurrences, 4);
        });
        var cardIds = Array.isArray(page.cardIds) ? page.cardIds : [];
        var atomic = cardIds.filter(function (id) { return String(id).split('-').length >= 4; });
        if (atomic.length) score += 1;
        if (!cardIds.length) score *= 0.35;
        if (cardIds.length > 6) score *= 0.2;
        if (score <= 0) return;
        hits.push({
          subjectId: book.subjectId,
          titleDe: book.titleDe,
          titleEn: book.titleEn,
          page: page.page,
          cardIds: cardIds,
          excerpt: excerptFromPage(page.text),
          score: score
        });
      });
    });
    hits.sort(function (a, b) { return b.score - a.score || a.page - b.page; });
    return hits.slice(0, limit || 4);
  }

  function citationFor(hit, languageMode) {
    if (!hit) return '';
    var title = languageMode === 'de_only' ? hit.titleDe : hit.titleEn;
    return title + ' S. ' + hit.page;
  }

  async function readJson(url) {
    var res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) return null;
    var type = String(res.headers.get('content-type') || '');
    if (type.indexOf('json') === -1) return null;
    return res.json();
  }

  async function loadIndex() {
    if (indexCache) return indexCache;
    var parsed = await readJson('/data/encyclopedias/index.json');
    indexCache = parsed && Array.isArray(parsed.subjects) ? parsed.subjects : [];
    return indexCache;
  }

  async function loadBooks(subjectId) {
    var normalized = normalizeSubject(subjectId);
    if (bookCache[normalized]) return bookCache[normalized];
    var index = await loadIndex();
    var metas = normalized === 'ai'
      ? index.filter(function (entry) { return String(entry.subjectId || '').indexOf('ai_') === 0; })
      : index.filter(function (entry) { return entry.subjectId === normalized; });
    var books = [];
    for (var i = 0; i < metas.length; i++) {
      var book = await readJson('/data/encyclopedias/' + metas[i].file);
      if (book && Array.isArray(book.pages)) books.push(book);
    }
    bookCache[normalized] = books;
    return books;
  }

  async function searchViaApi(subjectId, query, languageMode, limit) {
    try {
      var res = await fetch('/api/encyclopedia/search', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjectId: subjectId, query: query, languageMode: languageMode, limit: limit || 4 })
      });
      if (!res.ok) return null;
      var type = String(res.headers.get('content-type') || '');
      if (type.indexOf('json') === -1) return null;
      var json = await res.json();
      return json && Array.isArray(json.hits) ? json.hits : null;
    } catch (_) {
      return null;
    }
  }

  function noteOverlap(noteText, excerpt) {
    var words = tokenize(noteText);
    var hay = String(excerpt || '').toLowerCase();
    var hits = words.filter(function (word) { return hay.indexOf(word) !== -1; });
    return hits.length;
  }

  async function lookup(params) {
    var query = String((params && params.query) || '').trim();
    var languageMode = params && params.languageMode === 'de_only' ? 'de_only' : 'en_de';
    var subjectId = resolveSubject(params && params.subjectCode, params && params.subjectName, query);
    if (!subjectId || !query) return { subjectId: subjectId || '', hits: [], citation: '', excerpt: '' };
    var hits = await searchViaApi(subjectId, query, languageMode, 4);
    if (!hits) {
      var books = await loadBooks(subjectId);
      hits = searchBooks(books, query, 4);
    }
    var top = hits[0] || null;
    return {
      subjectId: subjectId,
      hits: hits,
      citation: citationFor(top, languageMode),
      excerpt: top ? top.excerpt : ''
    };
  }

  function crossCheckNotes(notes, hits, languageMode) {
    var de = languageMode === 'de_only';
    var usable = (notes || []).filter(function (note) { return note && String(note.text || note.snippet || '').trim(); });
    if (!usable.length || !hits || !hits.length) {
      return {
        verdict: 'partial',
        summary: de
          ? 'Keine Notiz zum Abgleich gefunden. Lade eine Notiz hoch oder frage mit einem Fachbegriff.'
          : 'No note was available to check. Upload a note, or ask with a subject term.'
      };
    }
    var matched = 0;
    var missing = [];
    hits.slice(0, 3).forEach(function (hit) {
      var best = 0;
      usable.forEach(function (note) {
        best = Math.max(best, noteOverlap(note.text || note.snippet || '', hit.excerpt));
      });
      if (best >= 1) matched += 1;
      else missing.push(citationFor(hit, languageMode));
    });
    if (matched > 0 && missing.length === 0) {
      return {
        verdict: 'verified',
        summary: de
          ? 'Deine Notizen stimmen mit ' + matched + ' Enzyklopädie-Stelle(n) überein: ' + hits.slice(0, matched).map(function (hit) { return citationFor(hit, languageMode); }).join(', ') + '.'
          : 'Your notes match ' + matched + ' encyclopedia page(s): ' + hits.slice(0, matched).map(function (hit) { return citationFor(hit, languageMode); }).join(', ') + '.'
      };
    }
    if (matched > 0) {
      return {
        verdict: 'partial',
        summary: de
          ? 'Teilweise bestätigt (' + matched + '). Noch nicht in den Notizen: ' + missing.join(', ') + '.'
          : 'Partly confirmed (' + matched + '). Not yet in the notes: ' + missing.join(', ') + '.'
      };
    }
    return {
      verdict: 'partial',
      summary: de
        ? 'Die Notizen nennen diese Enzyklopädie-Stellen noch nicht: ' + missing.join(', ') + '.'
        : 'The notes do not yet cover these encyclopedia pages: ' + missing.join(', ') + '.'
    };
  }

  function isNotesCheck(query) {
    var q = String(query || '').toLowerCase();
    return q.indexOf('cross-check') !== -1
      || q.indexOf('notizen prüfen') !== -1
      || q.indexOf('notizen checken') !== -1
      || (q.indexOf('notes') !== -1 && q.indexOf('check') !== -1)
      || q.indexOf('gegen die enzyklop') !== -1
      || q.indexOf('gegen enzyklop') !== -1;
  }

  var api = {
    normalizeSubject: normalizeSubject,
    resolveSubject: resolveSubject,
    searchBooks: searchBooks,
    lookup: lookup,
    crossCheckNotes: crossCheckNotes,
    isNotesCheck: isNotesCheck,
    citationFor: citationFor
  };

  global.ZenoEncyclopedia = api;
})(global);

export default global.ZenoEncyclopedia;
