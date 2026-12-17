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
  const DEFAULT_MESSAGE_START_AT = 10.88;
  const MESSAGE_FADE_SEC = 0.20;
  const MESSAGE_TITLE_REVEAL_SEC = 1.58;
  const DETAILS_DELAY_SEC = 1.40;
  const DETAILS_FADE_SEC = 0.86;
  const MESSAGE_TOTAL_SEC = DETAILS_DELAY_SEC + DETAILS_FADE_SEC; // 2.26s -> desktop done at 13.14s
  const DEFAULT_MESSAGE_DONE_AT = DEFAULT_MESSAGE_START_AT + MESSAGE_TOTAL_SEC;
  const DEFAULT_CURSOR_HOLD_SEC = 0.2;
  const DEFAULT_MOBILE_FINAL_HOLD_SEC = 1.15;
  const DEFAULT_MOBILE_FADE_OUT_SEC = 0.55;
  const STANZA_FADE_SEC = 0.28;

  function smoothstep(a, b, x) {
    if (b <= a) return x >= b ? 1 : 0;
    const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return f * f * (3 - 2 * f);
  }

  function normalizeBeats(beats) {
    if (!Array.isArray(beats)) return [];
    const out = [];
    for (const item of beats) {
      if (!Array.isArray(item) || item.length < 2) continue;
      const at = Number(item[0]);
      if (!Number.isFinite(at)) continue;
      const clampedAt = Math.max(0, at);
      const text = item[1] == null ? '' : String(item[1]);
      out.push({ at: clampedAt, text, chars: Array.from(text), stanza: -1 });
    }
    return out;
  }

  function groupStanzas(normalizedBeats) {
    const stanzas = [];
    let current = null;

    for (let i = 0; i < normalizedBeats.length; i++) {
      const beat = normalizedBeats[i];
      const isBlank = beat.text.trim() === '';

      // Timed blank lines (at > 0) split stanzas on narrow/mobile screens.
      // Blank lines at t === 0 stay as visual spacing inside the opening stanza.
      if (isBlank && beat.at > 0) {
        beat.stanza = -1;
        if (current && current.hasContent) {
          stanzas.push(current);
          current = null;
        }
        continue;
      }

      if (!current) {
        const prevStart = stanzas.length > 0 ? stanzas[stanzas.length - 1].startAt : 0;
        current = {
          index: stanzas.length,
          startAt: stanzas.length === 0 ? 0 : Math.max(prevStart, beat.at),
          indices: [],
          hasContent: false
        };
      }
      beat.stanza = current.index;
      current.indices.push(i);
      if (!isBlank) {
        if (!current.hasContent && current.index > 0) {
          const prevStart = stanzas[stanzas.length - 1].startAt;
          current.startAt = Math.max(prevStart, beat.at);
        }
        current.hasContent = true;
      }
    }

    if (current && current.hasContent) {
      stanzas.push(current);
    } else if (current) {
      for (const idx of current.indices) {
        normalizedBeats[idx].stanza = -1;
      }
    }

    return stanzas.map(s => ({
      index: s.index,
      startAt: s.startAt,
      indices: s.indices
    }));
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
    const messageStartAt = Number.isFinite(opts.messageStartAt) && opts.messageStartAt >= 0
      ? opts.messageStartAt
      : DEFAULT_MESSAGE_START_AT;
    const messageDoneAt = Number.isFinite(opts.messageDoneAt) && opts.messageDoneAt >= 0
      ? opts.messageDoneAt
      : messageStartAt + MESSAGE_TOTAL_SEC;
    const cursorHoldSec = Number.isFinite(opts.cursorHoldSec) && opts.cursorHoldSec >= 0
      ? opts.cursorHoldSec
      : DEFAULT_CURSOR_HOLD_SEC;
    const mobileFinalHoldSec = Number.isFinite(opts.mobileFinalHoldSec) && opts.mobileFinalHoldSec >= 0
      ? opts.mobileFinalHoldSec
      : DEFAULT_MOBILE_FINAL_HOLD_SEC;
    const mobileFadeOutSec = Number.isFinite(opts.mobileFadeOutSec) && opts.mobileFadeOutSec > 0
      ? opts.mobileFadeOutSec
      : DEFAULT_MOBILE_FADE_OUT_SEC;

    const normalized = normalizeBeats(beats);
    const stanzas = groupStanzas(normalized);

    let lastTypingEnd = 0;
    for (const beat of normalized) {
      let beatEnd = beat.at;
      if (beat.at > 0 && beat.chars.length > 1) {
        beatEnd = beat.at + beat.chars.length / rate;
      }
      if (beatEnd > lastTypingEnd) lastTypingEnd = beatEnd;
    }

    const storyDoneAt = normalized.length > 0 ? lastTypingEnd + cursorHoldSec : 0;
    const messageDuration = Math.max(0.01, messageDoneAt - messageStartAt);
    const detailsDelay = Math.min(DETAILS_DELAY_SEC, messageDuration * 0.62);
    const textDoneAt = Math.max(storyDoneAt, messageDoneAt);

    const hasMobileStory = stanzas.length > 0;
    const mobileStoryHoldUntil = hasMobileStory ? storyDoneAt + mobileFinalHoldSec : 0;
    const mobileStoryFadeEnd = hasMobileStory ? mobileStoryHoldUntil + mobileFadeOutSec : 0;
    const mobileMessageStartAt = hasMobileStory
      ? Math.max(messageStartAt, mobileStoryFadeEnd - 0.08)
      : messageStartAt;
    const mobileMessageDoneAt = mobileMessageStartAt + messageDuration;
    const mobileTextDoneAt = Math.max(mobileStoryFadeEnd, mobileMessageDoneAt, messageDoneAt);

    return {
      beats: normalized,
      stanzas,
      charsPerSec: rate,
      storyDoneAt,
      messageStartAt,
      messageDoneAt,
      messageDuration,
      detailsDelay,
      textDoneAt,
      mobileStoryHoldUntil,
      mobileStoryFadeEnd,
      mobileMessageStartAt,
      mobileMessageDoneAt,
      mobileTextDoneAt
    };
  }

  function evaluateStage(timeline, t, isNarrow) {
    const time = Math.max(0, Number.isFinite(t) ? t : 0);
    const storyDone = time >= timeline.storyDoneAt;
    const detailsDelay = Number.isFinite(timeline.detailsDelay) ? timeline.detailsDelay : DETAILS_DELAY_SEC;
    const messageDuration = Number.isFinite(timeline.messageDuration) ? timeline.messageDuration : MESSAGE_TOTAL_SEC;
    const titleRevealSec = Math.min(MESSAGE_TITLE_REVEAL_SEC, messageDuration);

    if (!isNarrow) {
      const msgStart = timeline.messageStartAt;
      const detailsStart = msgStart + detailsDelay;
      const detailsEnd = msgStart + messageDuration;
      const titleProgress = Math.max(0, Math.min(1, (time - msgStart) / titleRevealSec));
      const messageOpacity = smoothstep(msgStart, msgStart + MESSAGE_FADE_SEC, time);
      const detailsOpacity = smoothstep(detailsStart, detailsEnd, time);
      return {
        activeStanzaIndex: null,
        storyOpacity: smoothstep(0, 0.55, time),
        storyDone,
        titleProgress,
        messageOpacity,
        detailsOpacity,
        interactive: detailsOpacity > 0.5,
        finished: time >= timeline.textDoneAt
      };
    }

    const stanzas = timeline.stanzas || [];
    let activeStanzaIndex = null;
    let storyOpacity = 0;

    if (stanzas.length > 0) {
      let active = stanzas[0];
      for (let i = 1; i < stanzas.length; i++) {
        if (time >= stanzas[i].startAt) {
          active = stanzas[i];
        } else {
          break;
        }
      }
      activeStanzaIndex = active.index;

      const fadeIn = active.index === 0
        ? smoothstep(0, 0.45, time)
        : smoothstep(active.startAt, active.startAt + STANZA_FADE_SEC, time);

      let fadeOut = 1;
      const next = stanzas[active.index + 1];
      if (next) {
        const span = Math.max(0, next.startAt - active.startAt);
        if (span > 0.04) {
          const fadeEnd = Math.max(active.startAt + 0.02, next.startAt - Math.min(0.03, span * 0.2));
          const fadeStart = Math.max(active.startAt, fadeEnd - Math.min(0.27, span * 0.5));
          fadeOut = 1 - smoothstep(fadeStart, fadeEnd, time);
        }
      } else {
        fadeOut = 1 - smoothstep(timeline.mobileStoryHoldUntil, timeline.mobileStoryFadeEnd, time);
      }

      storyOpacity = fadeIn * fadeOut;
    }

    const msgStart = timeline.mobileMessageStartAt;
    const detailsStart = msgStart + detailsDelay;
    const detailsEnd = msgStart + messageDuration;
    const titleProgress = Math.max(0, Math.min(1, (time - msgStart) / titleRevealSec));
    const messageOpacity = smoothstep(msgStart, msgStart + MESSAGE_FADE_SEC, time);
    const detailsOpacity = smoothstep(detailsStart, detailsEnd, time);

    return {
      activeStanzaIndex,
      storyOpacity,
      storyDone,
      titleProgress,
      messageOpacity,
      detailsOpacity,
      interactive: detailsOpacity > 0.5,
      finished: time >= timeline.mobileTextDoneAt
    };
  }

  return {
    DEFAULT_CHARS_PER_SEC,
    DEFAULT_MESSAGE_START_AT,
    DEFAULT_MESSAGE_DONE_AT,
    normalizeBeats,
    groupStanzas,
    sliceBeatText,
    computeStoryCompletion,
    evaluateStage
  };
});
