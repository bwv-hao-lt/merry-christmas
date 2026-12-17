'use strict';

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StoryTimeline = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_CHARS_PER_SEC = 26;
  const DEFAULT_MESSAGE_DONE_AT = 13.14;
  const DEFAULT_CURSOR_HOLD_SEC = 0.2;

  function normalizeBeats(beats) {
    if (!Array.isArray(beats)) return [];
    const out = [];
    for (const item of beats) {
      if (!Array.isArray(item) || item.length < 2) continue;
      const at = Number(item[0]);
      if (!Number.isFinite(at)) continue;
      const clampedAt = Math.max(0, at);
      const text = item[1] == null ? '' : String(item[1]);
      out.push({ at: clampedAt, text, chars: Array.from(text) });
    }
    return out;
  }

  function sliceBeatText(beat, t, charsPerSec) {
    const rate = Number.isFinite(charsPerSec) && charsPerSec > 0 ? charsPerSec : DEFAULT_CHARS_PER_SEC;
    if (t < beat.at) return null;
    if (beat.at <= 0 || beat.chars.length === 0) return beat.text;
    const count = Math.floor((t - beat.at) * rate) + 1;
    if (count >= beat.chars.length) return beat.text;
    return beat.chars.slice(0, count).join('');
  }

  function computeStoryCompletion(beats, options) {
    const opts = options || {};
    const rate = Number.isFinite(opts.charsPerSec) && opts.charsPerSec > 0
      ? opts.charsPerSec
      : DEFAULT_CHARS_PER_SEC;
    const messageDoneAt = Number.isFinite(opts.messageDoneAt) && opts.messageDoneAt >= 0
      ? opts.messageDoneAt
      : DEFAULT_MESSAGE_DONE_AT;
    const cursorHoldSec = Number.isFinite(opts.cursorHoldSec) && opts.cursorHoldSec >= 0
      ? opts.cursorHoldSec
      : DEFAULT_CURSOR_HOLD_SEC;

    const normalized = normalizeBeats(beats);
    let lastTypingEnd = 0;
    for (const beat of normalized) {
      let beatEnd = beat.at;
      if (beat.at > 0 && beat.chars.length > 1) {
        beatEnd = beat.at + beat.chars.length / rate;
      }
      if (beatEnd > lastTypingEnd) lastTypingEnd = beatEnd;
    }

    const storyDoneAt = normalized.length > 0 ? lastTypingEnd + cursorHoldSec : 0;
    const textDoneAt = Math.max(storyDoneAt, messageDoneAt);

    return {
      beats: normalized,
      charsPerSec: rate,
      storyDoneAt,
      messageDoneAt,
      textDoneAt
    };
  }

  return {
    DEFAULT_CHARS_PER_SEC,
    DEFAULT_MESSAGE_DONE_AT,
    normalizeBeats,
    sliceBeatText,
    computeStoryCompletion
  };
});
