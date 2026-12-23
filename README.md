# 🔁 Recur

- 📅 iCalendar `VEVENT` & `RRULE` recurrence ([RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545))
- 🏃 Lazy iterators that fast-forward instead of walking every occurrence
- ⚡️ Cached `contains` lookups for hot paths like "is it open right now?"
- 🔄 Parse ⇄ modify ⇄ stringify round-trips
- 🌍 Wallclock time or UTC
- 🪶 Zero dependencies, ESM only
- 🐦 Follow on [Twitter](https://twitter.com/rporsager)

<br>

## Getting started

### Installation
```bash
$ npm install recur
```

### Usage
Create a recurrence from an iCalendar string
```js
import Recur from 'recur'

const standup = Recur(`
DTSTART:20250106T090000
DTEND:20250106T091500
RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR
`)

standup.first()
// => Mon Jan 06 2025 09:00 as a ms timestamp

standup.between(new Date(2025, 0, 6), new Date(2025, 0, 12))
// => [Mon 6th 09:00, Wed 8th 09:00, Fri 10th 09:00] as ms timestamps

standup.contains(new Date(2025, 0, 8, 9, 10))
// => true
```

Or from a plain object
```js
const rent = Recur({
  dtstart : new Date(2025, 0, 31, 10),
  rrule   : {
    freq     : 'MONTHLY',
    interval : 1
  }
})

rent.toString()
// => 'DTSTART:20250131T100000\r\nRRULE:FREQ=MONTHLY;INTERVAL=1'
```

#### CommonJS

Recur is ESM only. From CommonJS, use `await import('recur')`, or in Node 20.19+ / 22.12+

```js
const { default: Recur } = require('recur')
```

## Table of Contents

* [Creating a recurrence](#creating-a-recurrence)
* [Querying occurrences](#querying-occurrences)
* [Modifying a recurrence](#modifying-a-recurrence)
* [Durations](#durations)
* [Time zones](#time-zones)
* [Supported RRULE parts](#supported-rrule-parts)
* [Quirks](#quirks)
* [Time helpers](#time-helpers)
* [Error handling](#error-handling)

## Creating a recurrence

### `Recur(input) -> recur`

`input` can be either an iCalendar string or an object.

#### From a string

Pass the lines of a `VEVENT`. Lines can be separated by `\n` or `\r\n`, folded lines are unfolded, and properties Recur doesn't know about (`SUMMARY`, `UID`, `BEGIN:VEVENT`, ...) are simply ignored, so you can usually pass a full event straight from an `.ics` file.

```js
const v = Recur(`
DTSTART:20210119T090000
DURATION:PT1H
EXDATE:20210124T090000
RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=MO
`)
```

The following `VEVENT` properties are read

```
DTSTART   : Start of the first occurrence
DTEND     : End of the first occurrence
DURATION  : Length of each occurrence (alternative to DTEND)
EXDATE    : Comma separated list of excluded occurrences (can be repeated)
RRULE     : The recurrence rule
```

All-day dates like `DTSTART;VALUE=DATE:20250101` are supported and become midnight.

#### From an object

Keys are the lowercased iCalendar names. Dates can be `Date` instances, ms timestamps or [ISO 8601 strings](#iso-8601-strings).

```js
const v = Recur({
  utc      : false,                            // Treat times as UTC instead of local (see Time zones)
  dtstart  : new Date(2025, 0, 1, 9),          // Date, ms timestamp or ISO string
  dtend    : new Date(2025, 0, 1, 10),         // Date, ms timestamp or ISO string
  duration : { hours: 1 },                     // Or seconds as a number - use instead of dtend
  exdate   : [new Date(2025, 0, 8, 9)],        // Array of Dates
  rrule    : {
    freq     : 'WEEKLY',                       // SECONDLY | MINUTELY | HOURLY | DAILY | WEEKLY | MONTHLY | YEARLY
    interval : 1,                              // Every n'th freq
    count    : 10,                             // Stop after n occurrences
    until    : new Date(2025, 11, 31),         // Stop after this date (inclusive)
    byday    : ['MO', 'WE'],                   // SU | MO | TU | WE | TH | FR | SA
    wkst     : 'MO'                            // Week start, defaults to MO
  }
})
```

Leaving out `rrule` gives you a single occurrence at `dtstart`.

## Querying occurrences

All occurrences are returned as ms timestamps (`Number`) — wrap them in `new Date(x)` if you need a `Date`.

### `recur.first([start]) -> Number`

Returns the first occurrence on or after `start` (or `DTSTART` if left out), or `undefined` if there are none.

```js
const v = Recur({
  dtstart : new Date(2025, 0, 1, 9), // Wednesday
  rrule   : { freq: 'WEEKLY', byday: ['FR'] }
})

new Date(v.first())
// => Fri Jan 03 2025 09:00
```

Pass the current time to get the next occurrence

```js
v.first(Date.now())
```

A handy trick is to snap `dtstart` to the first actual occurrence

```js
v.dtstart = v.first()
```

### `recur.between(start, end) -> Number[]`

Returns all occurrences from `start` up to and including `end`.

```js
const v = Recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY')

v.between(new Date(2025, 0, 1), new Date(2025, 1, 1)).length
// => 31
```

### `recur.contains(date) -> Boolean`

Returns `true` if `date` falls inside an occurrence, meaning from its start up to (but not including) its end as given by `DTEND` or `DURATION`.

```js
const shop = Recur({
  dtstart : new Date(2025, 0, 6, 10),
  dtend   : new Date(2025, 0, 6, 18),
  rrule   : { freq: 'WEEKLY', byday: ['MO', 'TU', 'WE', 'TH', 'FR'] }
})

shop.contains(new Date(2025, 0, 8, 17, 59)) // => true
shop.contains(new Date(2025, 0, 8, 18, 0))  // => false
shop.contains(new Date(2025, 0, 11, 12))    // => false (Saturday)
```

Without a duration `contains` only matches the exact start of an occurrence.

The answer is cached for the span of time where it can't change, so calling `contains` repeatedly with something like `Date.now()` is very cheap. The cache is reset whenever the recurrence is modified.

### `recur.iterator([start]) -> Iterator`

Returns a lazy iterator of occurrences, beginning at the first occurrence on or after `start` (or `DTSTART` if left out). Each call creates an independent iterator, so you can have several going at once.

```js
const v = Recur('DTSTART:20250101T090000\nRRULE:FREQ=HOURLY;INTERVAL=4')

for (const x of v.iterator(new Date(2025, 5, 1))) {
  if (x > someLimit)
    break
  // ...
}
```

Unless there's a `COUNT` or `EXDATE` involved, the iterator jumps straight to `start` instead of stepping through every occurrence since `DTSTART`, so querying far into the future of a `SECONDLY` rule is as fast as querying tomorrow.

> Recurrences without `COUNT` or `UNTIL` are infinite — make sure you `break` out of loops.

### `recur.utcDuration() -> Number`

Returns the length of each occurrence in ms, calculated from `DURATION` or from `DTEND - DTSTART`. Returns `0` if neither is set.

### `recur.toString() -> String`

Serializes back to iCalendar format with `\r\n` line endings and lines folded at 75 characters, as required by the spec.

```js
const v = Recur({ dtstart: new Date(2025, 0, 1, 9) })
v.rrule.freq = 'DAILY'
v.rrule.count = 5

v.toString()
// => 'DTSTART:20250101T090000\r\nRRULE:FREQ=DAILY;COUNT=5'
```

## Modifying a recurrence

Every property is a getter / setter, so you can modify the recurrence in place. Values are validated as they're set, and any cached iterators or `contains` results are invalidated.

```js
const v = Recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY')

v.rrule.interval = 2
v.rrule.until = new Date(2025, 1, 1)
v.exdate = [...v.exdate, new Date(2025, 0, 3, 9)]

v.rrule.count = 0
// => Error: COUNT: 0 is invalid - must be an int between 1 and 2147483647
```

A few setters adjust related properties for you

```
dtstart   : If moved past dtend, dtend is moved along to keep the same duration
dtend     : Clears duration (throws if before dtstart)
duration  : Clears dtend
exdate    : Setting an empty array removes EXDATE entirely
```

`recur.exdate` always returns an array, so pushing to it directly works too

```js
v.exdate.push(new Date(2025, 0, 5, 9))
```

> Note that mutating the array in place doesn't invalidate cached results — prefer assigning a new array.

## Durations

`duration` can be set as a number of seconds, or as an object in the same shape `DURATION` is parsed into

```js
{
  sign    : '+',   // '+' or '-'
  weeks   : 0,
  days    : 0,
  hours   : 1,
  minutes : 30,
  seconds : 0
}
```

Only the keys you need are required. Durations are serialized back to the iCalendar format, eg. `PT1H30M`.

## Time zones

Recur supports the two time forms from the spec that don't need a time zone database: floating local time and UTC.

### Floating local time

A time without a suffix, like `20250101T090000`, means 09:00 in the time zone of the environment running the code. Occurrences keep their wall-clock time across DST changes — a daily 09:00 event stays at 09:00 both before and after the clocks change.

### UTC

A `DTSTART` with a `Z` suffix, like `20250101T090000Z`, makes the whole recurrence UTC. Occurrences are calculated on the UTC calendar, so they fall on the same instant no matter where the code runs, and a daily 09:00Z event stays at 09:00 UTC year round (which in Copenhagen means 10:00 in winter and 11:00 in summer). Weekdays for `BYDAY` and month ends are UTC as well.

```js
const v = Recur(`
DTSTART:20250101T090000Z
DTEND:20250101T093000Z
RRULE:FREQ=DAILY;UNTIL=20250105T090000Z
`)

v.utc
// => true

new Date(v.first()).toISOString()
// => '2025-01-01T09:00:00.000Z'

v.toString()
// => 'DTSTART:20250101T090000Z\r\nDTEND:20250101T093000Z\r\nRRULE:FREQ=DAILY;UNTIL=20250105T090000Z'
```

When creating from an object, set `utc: true` — a `Date` is just an instant, so Recur can't tell from it alone which form you want. `utc` can also be changed later through `recur.utc`, which reinterprets the same instants and invalidates any cached results.

```js
const v = Recur({
  utc     : true,
  dtstart : new Date('2025-01-01T09:00:00Z'),
  rrule   : { freq: 'DAILY' }
})
```

A `Z` suffix on `DTEND`, `EXDATE` or `UNTIL` always means UTC, so mixing forms works — eg. a floating `DTSTART` with a UTC `UNTIL` stops at that exact instant. Without a suffix they follow `DTSTART`, so `UNTIL=20250105` in a UTC recurrence is midnight UTC. When serializing with `toString()` all dates are written in the form of the recurrence.

### ISO 8601 strings

Dates in objects, setters and queries like `contains` can also be ISO 8601 strings, which is handy for JSON. An offset or `Z` always gives that exact instant. Without one the string takes the form of the recurrence:

```
                             floating       utc: true
2025-01-01T09:00:00Z       : 09:00 UTC      09:00 UTC
2025-01-01T09:00:00+01:00  : 08:00 UTC      08:00 UTC
2025-01-01T09:00:00        : 09:00 local    09:00 UTC
2025-01-01                 : throws         00:00 UTC
```

Date-only strings throw in floating recurrences because JavaScript reads them as midnight UTC rather than local. All other strings throw as well.

> Unlike `DTSTART:...Z`, an ISO string ending in `Z` doesn't make the recurrence UTC. `JSON.stringify` writes every `Date` that way, so it says nothing about which form you want — set `utc: true` for that.

### Other time zones

`TZID` parameters are currently ignored, so `DTSTART;TZID=America/New_York:20250101T090000` is read as 09:00 floating local time. If you need occurrences in a specific zone, run in that zone (eg. with the `TZ` environment variable) or convert the results yourself.

## Supported RRULE parts

```
FREQ       : SECONDLY | MINUTELY | HOURLY | DAILY | WEEKLY | MONTHLY | YEARLY
INTERVAL   : All frequencies
COUNT      : All frequencies
UNTIL      : All frequencies (inclusive)
BYDAY      : WEEKLY and DAILY only - plain days only (MO, not 1MO or -1FR)
WKST       : WEEKLY
```

The remaining parts (`BYSECOND`, `BYMINUTE`, `BYHOUR`, `BYMONTHDAY`, `BYYEARDAY`, `BYWEEKNO`, `BYMONTH`, `BYSETPOS`, `BYDAY` with an ordinal prefix, and `BYDAY` with other frequencies than `WEEKLY` and `DAILY`) are parsed, validated and serialized, but aren't evaluated yet. Rather than silently producing wrong occurrences, querying a recurrence using any of them throws an [`Unsupported RRULE parts`](#unsupported-rrule-parts) error.

PRs implementing more of the spec are very welcome.

## Quirks

### MONTHLY and YEARLY clamp to the end of the month

Per the spec, a monthly rule starting on the 31st should skip months that don't have 31 days. Recur instead clamps to the last day of the month, which is what most people expect from "every month on the 31st":

```js
const v = Recur({ dtstart: new Date(2025, 0, 31, 10), rrule: { freq: 'MONTHLY' } })

v.between(new Date(2025, 0, 1), new Date(2025, 4, 1))
// => Jan 31, Feb 28, Mar 31, Apr 30
```

The same goes for yearly rules on February 29th, which fall on February 28th in non-leap years. This matches [RFC 7529](https://datatracker.ietf.org/doc/html/rfc7529#section-4) `RSCALE` with `SKIP=BACKWARD`. If spec-compliant `SKIP=OMIT` behaviour is needed it will be added as an option, but the current behaviour will stay the default so existing users aren't broken.

### EXDATE uses up COUNT

Per the spec, excluded dates still count towards `COUNT`, so `COUNT=6` with one `EXDATE` hit yields 5 occurrences. Raise `COUNT` if you want to make up for the excluded one.

## Time helpers

The time utilities Recur uses internally are exported as `t`

```js
import { t } from 'recur'

t.s, t.m, t.h, t.d, t.w            // Milliseconds in a second, minute, hour, day, week

t.fromDuration('PT1H30M')          // => { sign: '+', hours: 1, minutes: 30, ... }
t.toDuration({ hours: 1 })         // => 'PT1H'
t.toDuration(3600)                 // => 'PT1H' - numbers are seconds
t.durationMs({ hours: 1 })         // => 3600000

t.zonelessToLocal('20250101T090000')    // => Date at 09:00 local time
t.zonelessToUTC('20250101T090000')      // => Date at 09:00 UTC
t.localToZoneless(new Date())           // => '20250101T090000'
t.UTCToZoneless(new Date())             // => '20250101T080000'

t.isUTC('20250101T090000Z')             // => true
t.zonedToDate('20250101T090000Z')       // => Date - UTC if Z suffixed, otherwise local
t.zonedToDate('20250101T090000', true)  // => Date - always UTC
t.dateToZoned(new Date(), true)         // => '20250101T080000Z'

t.weekNumber(new Date(2025, 0, 1))      // => 1 (ISO 8601 week number)
t.yearDay(new Date(Date.UTC(2024, 1, 29))) // => 60
```

## Error handling

Errors are thrown synchronously, either when setting an invalid value or when querying a recurrence Recur can't evaluate.

##### Invalid values
> FREQ: FORTNIGHTLY is invalid - must be one of SECONDLY | MINUTELY | HOURLY | DAILY | WEEKLY | MONTHLY | YEARLY

Setters validate their input, and the message always starts with the iCalendar name of the property that failed, followed by what's allowed. Numbers must be integers within the ranges of the spec (eg. `BYMONTHDAY` between `-31` and `-1` or `1` and `31`), and dates must be valid `Date` instances, ms timestamps or [ISO 8601 strings](#iso-8601-strings).

##### DTEND before DTSTART
> DTEND = ... can not be lower than DTSTART = ...

An occurrence can't end before it starts. Set `dtstart` first if you're moving both.

##### Unsupported RRULE parts
> Unsupported RRULE parts: BYMONTHDAY

Thrown by `first`, `between`, `contains` and `iterator` when the rule uses a part that isn't evaluated yet. See [Supported RRULE parts](#supported-rrule-parts).

## License

[WTFPL](http://www.wtfpl.net/)
