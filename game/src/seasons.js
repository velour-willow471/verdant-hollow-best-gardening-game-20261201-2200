// Verdant Hollow — the season calendar: four seasons, six days each, one
// year of twenty-four days, with weather that follows the season.
// Pure state and helpers; the render module draws the calendar from this.

import { DAY_SECONDS, DAYS_PER_SEASON, SEASONS, FESTIVAL_DAY } from './config.js';

export function newCalendar() {
  return {
    season: 0, // index into SEASONS: 0 spring, 1 summer, 2 autumn, 3 winter
    day: 1, // 1-based day inside the season
    dayClock: 0, // seconds into the current day
    year: 1,
    raining: false,
    rainLeft: 0,
    rainCooldown: 8, // seconds before the first rain roll of the day
    festivalShown: false, // the Harvest Festival overlay has been shown
  };
}

export function seasonDef(cal) {
  return SEASONS[cal.season];
}

export function seasonName(cal) {
  return SEASONS[cal.season].name;
}

// Fraction of the current day that has passed, 0..1.
export function dayProgress(cal) {
  return Math.min(1, cal.dayClock / DAY_SECONDS);
}

// The day number inside the whole year, 1..24.
export function yearDay(cal) {
  return cal.season * DAYS_PER_SEASON + cal.day;
}

// True on the last day of autumn, once the day is over: festival time.
export function isFestivalDay(cal) {
  return cal.season === FESTIVAL_DAY.season && cal.day === FESTIVAL_DAY.day;
}

// Advance the clock by dt seconds. Returns 'day' when a day ends,
// 'festival' when the Harvest Festival day ends, 'year' when a year ends.
export function tickCalendar(cal, dt, rng) {
  cal.dayClock += dt;
  if (cal.raining) {
    cal.rainLeft -= dt;
    if (cal.rainLeft <= 0) cal.raining = false;
  } else {
    cal.rainCooldown -= dt;
    if (cal.rainCooldown <= 0) {
      cal.rainCooldown = 6 + rng.next() * 10;
      if (rng.chance(SEASONS[cal.season].rainChance * 0.35)) {
        cal.raining = true;
        cal.rainLeft = 8 + rng.next() * 8;
      }
    }
  }
  if (cal.dayClock < DAY_SECONDS) return null;
  cal.dayClock = 0;
  cal.raining = false;
  cal.rainCooldown = 8;
  if (isFestivalDay(cal) && !cal.festivalShown) {
    cal.festivalShown = true;
    return 'festival';
  }
  cal.day += 1;
  if (cal.day > DAYS_PER_SEASON) {
    cal.day = 1;
    cal.season += 1;
    if (cal.season > 3) {
      cal.season = 0;
      cal.year += 1;
      cal.festivalShown = false; // a new year earns a new festival
      return 'year';
    }
  }
  return 'day';
}

// Start the festival overlay over again after the player closes it:
// the day rolls on into winter.
export function closeFestival(cal) {
  cal.day += 1;
  if (cal.day > DAYS_PER_SEASON) {
    cal.day = 1;
    cal.season = 3;
  }
}
