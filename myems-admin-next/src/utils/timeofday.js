/**
 * Time-of-use period validators, a 1:1 port of the three functions defined in
 * myems-admin ModalAddTariffCtrl / ModalEditTariffCtrl (and the emission
 * factor twins). They operate on the raw "HH:mm:ss" strings stored on each
 * timeofuse row and preserve the legacy cross-day semantics:
 * - end <= start is a "wraps past midnight" period (only blocked when adding)
 * - overlap and full-day coverage normalise such ranges into [start, 24h) +
 *   [0, end] before comparing, with a 1-second tolerance for coverage gaps.
 */

// legacy isEndTimeBeforeStartTime: true when the interval is empty or the end
// is not strictly after the start (i.e. endSeconds <= startSeconds).
export function isEndTimeBeforeStartTime(startTime, endTime) {
  if (!startTime || !endTime) {
    return true;
  }
  const startSeconds = toSeconds(startTime);
  const endSeconds = toSeconds(endTime);
  return endSeconds <= startSeconds;
}

// legacy checkTimeOverlap: any two periods intersecting (pairwise).
export function checkTimeOverlap(timeofuseList) {
  if (!timeofuseList || timeofuseList.length <= 1) {
    return false;
  }
  const items = timeofuseList.map((time) => ({
    start: toSeconds(time.start_time_of_day),
    end: toSeconds(time.end_time_of_day)
  }));
  for (let i = 0; i < items.length; i += 1) {
    const { start: start1, end: end1 } = items[i];
    for (let j = i + 1; j < items.length; j += 1) {
      const { start: start2, end: end2 } = items[j];
      if (isOverlap(start1, end1, start2, end2)) {
        return true;
      }
    }
  }
  return false;
}

// legacy checkFullDayCoverage: normalised ranges must start at 0 and reach
// 24*3600, tolerating a 1-second gap.
export function checkFullDayCoverage(timeofuseList) {
  if (!timeofuseList || timeofuseList.length === 0) {
    return false;
  }
  const timeRanges = timeofuseList.map((item) => ({
    start: toSeconds(item.start_time_of_day),
    end: toSeconds(item.end_time_of_day)
  }));
  const normalizedRanges = [];
  timeRanges.forEach((range) => {
    if (range.end <= range.start) {
      normalizedRanges.push({ start: range.start, end: 24 * 3600 });
      normalizedRanges.push({ start: 0, end: range.end });
    } else {
      normalizedRanges.push(range);
    }
  });
  normalizedRanges.sort((a, b) => a.start - b.start);
  if (normalizedRanges[0].start !== 0) {
    return false;
  }
  let currentTime = 0;
  for (let i = 0; i < normalizedRanges.length; i += 1) {
    const range = normalizedRanges[i];
    if (range.start > currentTime + 1) {
      return false;
    }
    currentTime = Math.max(currentTime, range.end);
  }
  return currentTime >= 24 * 3600 - 1;
}

function toSeconds(timeStr) {
  const parts = timeStr.split(':');
  return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
}

// legacy isOverlap inner function (cross-day aware).
function isOverlap(start1, end1, start2, end2) {
  if (end1 <= start1) {
    return (start2 >= start1 || start2 <= end1) && (end2 >= start1 || end2 <= end1);
  }
  if (end2 <= start2) {
    return (start1 >= start2 || start1 <= end2) && (end1 >= start2 || end1 <= end2);
  }
  return Math.max(start1, start2) < Math.min(end1, end2);
}
