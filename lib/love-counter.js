'use strict';

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LoveCounter = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MS_PER_DAY = 86400000;
  const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const EARLY_MILESTONES = [100, 200, 300, 365, 500];

  function parseIsoDate(isoDate) {
    if (typeof isoDate !== 'string') return null;
    const match = ISO_DATE_RE.exec(isoDate.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return null;
    }
    return { year, month, day };
  }

  function computeNextMilestone(totalDays) {
    if (totalDays <= 0) {
      return { targetDays: 100, daysLeft: 100, isToday: false };
    }
    for (const target of EARLY_MILESTONES) {
      if (totalDays === target) {
        return { targetDays: target, daysLeft: 0, isToday: true };
      }
      if (totalDays < target) {
        return { targetDays: target, daysLeft: target - totalDays, isToday: false };
      }
    }
    if (totalDays % 500 === 0) {
      return { targetDays: totalDays, daysLeft: 0, isToday: true };
    }
    const target = Math.ceil(totalDays / 500) * 500;
    return { targetDays: target, daysLeft: target - totalDays, isToday: false };
  }

  function calculateLoveDuration(startIsoDate, nowInput, options) {
    const opts = options || {};
    const inclusive = opts.inclusive !== undefined ? Boolean(opts.inclusive) : true;
    const tzMinutes = Number.isFinite(opts.timezoneOffsetMinutes) ? opts.timezoneOffsetMinutes : 420;

    const start = parseIsoDate(startIsoDate);
    if (!start) {
      throw new RangeError('Invalid ISO date (expected YYYY-MM-DD): ' + String(startIsoDate));
    }

    const nowMs = nowInput instanceof Date
      ? nowInput.getTime()
      : (typeof nowInput === 'number' ? nowInput : Date.now());
    if (!Number.isFinite(nowMs)) {
      throw new RangeError('Invalid nowDate timestamp');
    }

    const shifted = new Date(nowMs + tzMinutes * 60000);
    const curYear = shifted.getUTCFullYear();
    const curMonth = shifted.getUTCMonth() + 1; // 1-12
    const curDay = shifted.getUTCDate();
    const hours = shifted.getUTCHours();
    const minutes = shifted.getUTCMinutes();
    const seconds = shifted.getUTCSeconds();

    const startDayMs = Date.UTC(start.year, start.month - 1, start.day);
    const currentDayMs = Date.UTC(curYear, curMonth - 1, curDay);
    const elapsedDays = Math.floor((currentDayMs - startDayMs) / MS_PER_DAY);

    if (elapsedDays < 0) {
      return {
        isBeforeStart: true,
        elapsedDays: 0,
        totalDays: 0,
        years: 0,
        months: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        nextMilestone: computeNextMilestone(0)
      };
    }

    let years = curYear - start.year;
    let months = curMonth - start.month;
    let days = curDay - start.day;

    if (days < 0) {
      const daysInPrevMonth = new Date(Date.UTC(curYear, curMonth - 1, 0)).getUTCDate();
      days = curDay + Math.max(0, daysInPrevMonth - start.day);
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const totalDays = inclusive ? elapsedDays + 1 : elapsedDays;

    return {
      isBeforeStart: false,
      elapsedDays,
      totalDays,
      years,
      months,
      days,
      hours,
      minutes,
      seconds,
      nextMilestone: computeNextMilestone(totalDays)
    };
  }

  function formatNumberVi(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatLoveCounterDisplay(duration, displayStartDate) {
    const startLabel = displayStartDate || '04.04.2024';
    const headline = formatNumberVi(duration.totalDays) + ' ngày bên nhau';

    const parts = [];
    if (duration.years > 0) parts.push(duration.years + ' năm');
    if (duration.months > 0) parts.push(duration.months + ' tháng');
    if (duration.days > 0 || parts.length === 0) parts.push(duration.days + ' ngày');

    const detail = 'từ ' + startLabel + ' · ' + parts.join(' ');

    let milestoneNote = '';
    const m = duration.nextMilestone;
    if (m && !duration.isBeforeStart) {
      if (m.isToday) {
        milestoneNote = 'Hôm nay tròn ' + formatNumberVi(m.targetDays) + ' ngày bên nhau!';
      } else if (m.daysLeft > 0 && m.daysLeft <= 30) {
        milestoneNote = 'Còn ' + m.daysLeft + ' ngày nữa chạm mốc ' + formatNumberVi(m.targetDays) + ' ngày';
      }
    }

    return { headline, detail, milestoneNote };
  }

  return {
    parseIsoDate,
    calculateLoveDuration,
    formatNumberVi,
    formatLoveCounterDisplay
  };
});
