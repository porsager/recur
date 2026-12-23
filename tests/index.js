import t from 'sin/test'
import time from '../src/time.js'
import recur from '../src/index.js'

t`iterator works`(() => {
  const v = recur(
    'DTSTART:19900106T220000\nDTEND:19900106T220500\nRRULE:FREQ=WEEKLY;BYDAY=SA'
  )

  return [
    v.iterator().next().value,
    new Date(1990, 0, 6, 22).getTime()
  ]
})

t`iterator works with count`(() => {
  const v = recur(
    'DTSTART:19900106T220000\nDTEND:19900106T220500\nRRULE:FREQ=WEEKLY;BYDAY=SA;COUNT=1'
  )

  const i = v.iterator()

  return [
    [i.next().done, i.next().done].join(''),
    'falsetrue'
  ]
})

t`toString`(() => {
  const v = recur(
    'DTSTART:19900106T220000\nDTEND:19900106T220500\nRRULE:FREQ=WEEKLY;BYDAY=SA'
  )

  return [
    'DTSTART:19900106T220000\r\nDTEND:19900106T220500\r\nRRULE:FREQ=WEEKLY;BYDAY=SA',
    v.toString()
  ]
})

t`iterator with start works`(() => {
  const v = recur(
    'DTSTART:20200106T220000\nDTEND:20200106T220500\nRRULE:FREQ=WEEKLY;BYDAY=SA'
  )

  return [
    v.iterator(new Date(2020, 0, 6, 22)).next().value,
    new Date(2020, 0, 11, 22).getTime()
  ]
})

t`between works`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 20, 9),
    rrule: {
      freq: 'WEEKLY'
    }
  })

  return [
    v.iterator().next().value,
    new Date(2021, 0, 20, 9).getTime()
  ]
})

t`contain works`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 20, 9, 0),
    dtend: new Date(2021, 0, 20, 9, 30),
    rrule: {
      freq: 'WEEKLY',
      byday: ['WE']
    }
  })

  return [
    v.contains(new Date(2021, 0, 27, 9, 29, 59, 999)),
    true
  ]
})

t`contain works with multiple`(() => {
  const v = recur({
    dtstart: new Date('2023-01-02T13:00'),
    dtend: new Date('2023-01-02T17:00'),
    rrule: {
      freq: 'WEEKLY',
      byday: ['SA', 'SU']
    }
  })

  return [
    v.contains(new Date('2023-01-07T14:00')),
    true
  ]
})

t`first works`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 20, 9, 0),
    dtend: new Date(2021, 0, 20, 9, 30),
    rrule: {
      freq: 'WEEKLY',
      byday: ['WE']
    }
  })

  v.dtstart = v.first()

  return [
    v.first(),
    new Date(2021, 0, 20, 9, 0).getTime()
  ]
})


t`week between works`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 1),
    rrule: {
      freq: 'WEEKLY'
    }
  })

  return [
    v.between(new Date(2025, 0, 1), new Date(2025, 0, 20)).length,
    3
  ]
})


t`daily between a month`(() => {
  const v = recur({
    dtstart: new Date('2025-01-01T00:00:00'),
    rrule: {
      freq: 'DAILY'
    }
  })

  const xs = v.between(
      new Date('2025-01-01T00:00:00'),
      new Date('2025-01-31T00:00:00')
    )

  return [
    xs.length,
    31
  ]
})

t`monthly between`(() => {
  const v = recur({
    dtstart: new Date('2025-01-01T00:00:00'),
    rrule: {
      freq: 'MONTHLY'
    }
  })

  const xs = v.between(
      new Date('2025-01-01T00:00:00'),
      new Date('2025-12-01T00:00:00')
    )

  return [ xs.length, 12 ]
})

t`quartely (monthly between with interval 3)`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 1),
    rrule: {
      freq: 'MONTHLY',
      interval: 3
    }
  })

  return [v.between(new Date(2025, 0, 1), new Date(2025, 11, 31)).length, 4]
})

t`single event`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 1)
  })

  return [ v.between(new Date(2025, 0, 1), new Date(2025, 11, 31)).length, 1]
})

t`daily fast-forward lands on exact occurrence`(() => {
  const v = recur({
    dtstart: new Date(2020, 0, 1, 9),
    rrule: {
      freq: 'DAILY'
    }
  })
  return [
    v.iterator(new Date(2026, 4, 1, 0)).next().value,
    new Date(2026, 4, 1, 9).getTime()
  ]
})

t`daily with interval fast-forward stays on cycle`(() => {
  const v = recur({
    dtstart: new Date(2020, 0, 1, 9),
    rrule: {
      freq: 'DAILY',
      interval: 3
    }
  })
  const first = v.iterator(new Date(2025, 0, 1)).next().value
  return [
    (first - new Date(2020, 0, 1, 9).getTime()) % (time.d * 3),
    0
  ]
})

t`hourly fast-forward count over a day`(() => {
  const v = recur({
    dtstart: new Date(2024, 0, 1, 8, 30),
    rrule: {
      freq: 'HOURLY'
    }
  })
  return [
    v.between(new Date(2024, 0, 1, 8, 30), new Date(2024, 0, 2, 8, 30)).length,
    25
  ]
})

t`weekly fast-forward single day`(() => {
  const v = recur({
    dtstart: new Date(2020, 0, 6, 12),
    rrule: {
      freq: 'WEEKLY',
      byday: ['MO']
    }
  })
  return [
    new Date(v.iterator(new Date(2026, 4, 1)).next().value).getDay(),
    1
  ]
})

t`weekly interval 2 multi-day fast-forward`(() => {
  const v = recur({
    dtstart: new Date(2020, 0, 1, 12),
    rrule: {
      freq: 'WEEKLY',
      interval: 2,
      byday: ['MO', 'WE', 'FR']
    }
  })
  return [
    [1, 3, 5].includes(new Date(v.iterator(new Date(2025, 5, 1)).next().value).getDay()),
    true
  ]
})

t`weekly between count`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 6, 9),
    rrule: {
      freq: 'WEEKLY',
      byday: ['MO']
    }
  })
  return [
    v.between(new Date(2025, 0, 6), new Date(2025, 2, 31)).length,
    12
  ]
})

t`exdate excludes the right occurrence`(() => {
  const v = recur(
    'DTSTART:20210119T090000\nEXDATE:20210124T090000\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=MO\n'
  )
  return [
    v.between(new Date(2021, 0, 19), new Date(2021, 1, 10)).some(d =>
      d === new Date(2021, 0, 24, 9).getTime()
    ),
    false
  ]
})

t`reused instance matches fresh instance`(() => {
  const mk = () => recur({
    dtstart: new Date(2020, 0, 1, 9),
    rrule: {
      freq: 'DAILY'
    }
  })
  const reused = mk()
  reused.iterator(new Date(2021, 0, 1)).next()
  reused.between(new Date(2022, 0, 1), new Date(2022, 0, 10))
  return [
    reused.iterator(new Date(2023, 0, 1)).next().value,
    mk().iterator(new Date(2023, 0, 1)).next().value
  ]
})

t`concurrent iterators on one instance stay independent`(() => {
  const v = recur({
    dtstart: new Date(2020, 0, 1, 9),
    rrule: {
      freq: 'DAILY'
    }
  })
  const i1 = v.iterator()
  const i2 = v.iterator(new Date(2021, 0, 1))
  const a = i1.next().value
  const b = i2.next().value
  return [
    a < b && a === new Date(2020, 0, 1, 9).getTime(),
    true
  ]
})

t`yearDay returns correct day number`(() => {
  return [
    time.yearDay(new Date(Date.UTC(2024, 1, 29))),
    60
  ]
})

t`yearDay Jan 1 is day 1`(() => {
  return [
    time.yearDay(new Date(Date.UTC(2025, 0, 1))),
    1
  ]
})

t`daily occurrence keeps local time across DST`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 1, 9),
    rrule: {
      freq: 'DAILY'
    }
  })
  const d = new Date(v.iterator(new Date(2021, 2, 29)).next().value)
  return [
    d.getHours() + ':' + d.getMinutes(),
    '9:0'
  ]
})

t`contains at exact occurrence start`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    dtend: new Date(2025, 0, 1, 9, 30),
    rrule: {
      freq: 'DAILY'
    }
  })
  return [
    v.contains(new Date(2025, 0, 8, 9, 0, 0, 0)),
    true
  ]
})

t`contains at last ms of duration`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    dtend: new Date(2025, 0, 1, 9, 30),
    rrule: {
      freq: 'DAILY'
    }
  })
  return [
    v.contains(new Date(2025, 0, 8, 9, 29, 59, 999)),
    true
  ]
})

t`contains is exclusive at duration end`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    dtend: new Date(2025, 0, 1, 9, 30),
    rrule: {
      freq: 'DAILY'
    }
  })
  return [
    v.contains(new Date(2025, 0, 8, 9, 30, 0, 0)),
    false
  ]
})

t`count caps total occurrences`(() => {
  const v = recur('DTSTART:20200101T090000\nRRULE:FREQ=DAILY;COUNT=10')
  let n = 0
  const i = v.iterator()
  while (!i.next().done && n < 100) n++
  return [ n, 10 ]
})

t`count exhausted when seeking past all occurrences`(() => {
  const v = recur('DTSTART:20200101T090000\nRRULE:FREQ=DAILY;COUNT=10')
  return [
    v.iterator(new Date(2021, 0, 1)).next().done,
    true
  ]
})

t`until is inclusive on exact boundary`(() => {
  const v = recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY;UNTIL=20250105T090000')
  return [
    v.between(new Date(2025, 0, 1), new Date(2025, 0, 31)).length,
    5
  ]
})

t`Monthly progresses correctly`(() => {
  const v = recur('DTSTART:20251231T230000\nRRULE:FREQ=MONTHLY')
  const iter = v.iterator()
  iter.next()
  iter.next()
  const date = new Date(iter.next().value)
  return [
    1,
    date.getMonth()
  ]
})

t`weekly without byday stays on dtstart weekday`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 12), // Wednesday
    rrule: { freq: 'WEEKLY' }
  })
  const i = v.iterator()
  i.next()
  return [
    new Date(i.next().value).getDay(),
    3
  ]
})

t`weekly default byday uses wall-clock day near midnight`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 23, 30),
    rrule: { freq: 'WEEKLY' }
  })
  const i = v.iterator()
  i.next()
  return [
    new Date(i.next().value).getDay(),
    3
  ]
})

t`monthly with interval clamps against the target month`(() => {
  const v = recur({
    dtstart: new Date(2025, 11, 31, 9), // Dec 31
    rrule: { freq: 'MONTHLY', interval: 2 }
  })
  const i = v.iterator()
  i.next()
  const d = new Date(i.next().value)
  return [
    d.getMonth() + '-' + d.getDate(),
    '1-28'
  ]
})

t`yearly yields successive years`(() => {
  const v = recur({
    dtstart: new Date(2025, 3, 15, 9),
    rrule: { freq: 'YEARLY' }
  })
  const i = v.iterator()
  i.next()
  return [
    new Date(i.next().value).getFullYear(),
    2026
  ]
})

t`yearly clamps leap day`(() => {
  const v = recur({
    dtstart: new Date(2024, 1, 29, 9),
    rrule: { freq: 'YEARLY' }
  })
  const i = v.iterator()
  i.next()
  const d = new Date(i.next().value)
  return [
    d.getMonth() + '-' + d.getDate(),
    '1-28'
  ]
})

t`until is inclusive per RFC 5545`(() => {
  const v = recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY;UNTIL=20250105T090000')
  return [
    v.between(new Date(2025, 0, 1), new Date(2025, 0, 31)).length,
    5
  ]
})

t`parses CRLF line endings`(() => {
  const v = recur('DTSTART:20250101T090000\r\nRRULE:FREQ=DAILY\r\n')
  return [
    v.iterator().next().value,
    new Date(2025, 0, 1, 9).getTime()
  ]
})

t`parses folded DTSTART line`(() => {
  const v = recur('DTSTART:20210119T09\n 0000\nRRULE:FREQ=DAILY')
  return [
    v.iterator().next().value,
    new Date(2021, 0, 19, 9).getTime()
  ]
})

// Property parameters are skipped; times are treated as floating local time
t`parses DTSTART with TZID param`(() => {
  const v = recur('DTSTART;TZID=Europe/Copenhagen:20260131T230000\nRRULE:FREQ=DAILY')
  return [
    v.iterator().next().value,
    new Date(2026, 0, 31, 23).getTime()
  ]
})

t`parses all-day VALUE=DATE dtstart`(() => {
  const v = recur('DTSTART;VALUE=DATE:20250101\nRRULE:FREQ=DAILY')
  return [
    v.iterator().next().value,
    new Date(2025, 0, 1).getTime()
  ]
})

t`dtstart and dtend can be any mix of dates and timestamps`(() => {
  const start = new Date(2025, 0, 1, 9)
      , end = new Date(2025, 0, 1, 10)

  return [
    [
      { dtstart: +start, dtend: +end },
      { dtstart: +start, dtend: end },
      { dtstart: start, dtend: +end },
      { dtend: +end, dtstart: +start }
    ].map(x => recur(x).utcDuration()).join(','),
    [time.h, time.h, time.h, time.h].join(',')
  ]
})

t`dates without a suffix are utc when dtstart is`(() => {
  const v = recur(
    'DTEND:20250101T040000\nEXDATE:20250102T030000\nDTSTART:20250101T030000Z\nRRULE:FREQ=DAILY;UNTIL=20250104'
  )

  return [
    [v.dtend, ...v.exdate, v.rrule.until].map(x => x.toISOString()).join(','),
    '2025-01-01T04:00:00.000Z,2025-01-02T03:00:00.000Z,2025-01-04T00:00:00.000Z'
  ]
})

t`utc until with a floating dtstart is an exact instant`(() => {
  const v = recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY;UNTIL=20250104T230000Z')

  return [
    [v.utc, v.rrule.until.toISOString()].join(','),
    'false,2025-01-04T23:00:00.000Z'
  ]
})

t`iso strings without an offset are local when floating`(() => {
  const v = recur({
    dtstart: '2025-01-01T09:00',
    dtend: '2025-01-01T10:00:00',
    exdate: ['2025-01-02T09:00'],
    rrule: { freq: 'DAILY', until: '2025-01-04T09:00:00.000' }
  })

  return [
    v.toString(),
    'DTSTART:20250101T090000\r\nDTEND:20250101T100000\r\nEXDATE:20250102T090000\r\nRRULE:FREQ=DAILY;UNTIL=20250104T090000'
  ]
})

t`iso strings without an offset are utc when utc`(() => {
  const v = recur({
    dtstart: '2025-01-01T09:00',
    dtend: '2025-01-01T10:00:00',
    exdate: ['2025-01-02T09:00'],
    rrule: { freq: 'DAILY', until: '2025-01-05' },
    utc: true
  })

  return [
    v.toString(),
    'DTSTART:20250101T090000Z\r\nDTEND:20250101T100000Z\r\nEXDATE:20250102T090000Z\r\nRRULE:FREQ=DAILY;UNTIL=20250105T000000Z'
  ]
})

t`iso strings with an offset are exact instants`(() => [
  [false, true].flatMap(utc =>
    ['2025-01-01T09:00:00Z', '2025-01-01T09:00:00+05:00'].map(dtstart =>
      recur({ utc, dtstart }).dtstart.toISOString()
    )
  ).join(','),
  '2025-01-01T09:00:00.000Z,2025-01-01T04:00:00.000Z,2025-01-01T09:00:00.000Z,2025-01-01T04:00:00.000Z'
])

t`iso string ending in Z does not make the recurrence utc`(() => [
  recur({ dtstart: '2025-01-01T09:00:00.000Z' }).utc,
  false
])

t`setters accept iso strings`(() => {
  const v = recur({ dtstart: new Date(2025, 0, 1, 9) })
  v.dtstart = '2025-01-02T09:00'

  return [
    v.first(),
    new Date(2025, 0, 2, 9).getTime()
  ]
})

t`ambiguous date strings throw`(() => [
  ['2025-01-01', '2025-01-01 09:00', '01/02/2025', '20250101T090000Z', '2025-13-01T09:00'].filter(dtstart => {
    try {
      recur({ dtstart })
      return true
    } catch (e) {
      return !e.message.startsWith('DTSTART: ')
    }
  }).join(','),
  ''
])

t`parsed DURATION yields correct utcDuration`(() => {
  const v = recur('DTSTART:20250101T090000\nDURATION:PT30M\nRRULE:FREQ=DAILY')
  return [
    v.utcDuration(),
    30 * time.m
  ]
})

t`contains is false outside a parsed DURATION window`(() => {
  const v = recur('DTSTART:20250101T090000\nDURATION:PT30M\nRRULE:FREQ=DAILY')
  return [
    v.contains(new Date(2025, 0, 8, 9, 45)),
    false
  ]
})

t`contains is true inside a parsed DURATION window`(() => {
  const v = recur('DTSTART:20250101T090000\nDURATION:PT30M\nRRULE:FREQ=DAILY')
  return [
    v.contains(new Date(2025, 0, 8, 9, 15)),
    true
  ]
})

t`query methods throw on invalid dates instead of looping`(() => {
  const v = recur('DTSTART:20250101T090000\nDTEND:20250101T100000\nRRULE:FREQ=DAILY')

  return [
    [
      () => v.contains(NaN),
      () => v.contains(undefined),
      () => v.contains('nope'),
      () => v.contains(new Date(NaN)),
      () => v.first('nope'),
      () => v.iterator(NaN),
      () => v.between(new Date(2025, 0, 1), 'nope')
    ].map(fn => {
      try {
        return fn()
      } catch (e) {
        return e.message.split(':')[0]
      }
    }).join(','),
    'date,date,date,date,start,start,end'
  ]
})

t`query methods accept iso strings`(() => {
  const v = recur('DTSTART:20250101T090000\nDTEND:20250101T100000\nRRULE:FREQ=DAILY')

  return [
    [
      v.contains('2025-01-02T09:30'),
      v.contains('2025-01-02T10:00'),
      v.first('2025-01-02T09:01') === new Date(2025, 0, 3, 9).getTime(),
      v.between('2025-01-01T00:00', '2025-01-03T09:00').length
    ].join(','),
    'true,false,true,3'
  ]
})

t`byday throws with frequencies that would ignore it`(() => [
  ['SECONDLY', 'MINUTELY', 'HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].filter(freq => {
    try {
      recur({ dtstart: new Date(2025, 0, 1, 9), rrule: { freq, byday: ['MO'] } }).first()
      return true
    } catch (e) {
      return e.message !== 'Unsupported RRULE parts: BYDAY WITH ' + freq
    }
  }).join(','),
  'DAILY,WEEKLY'
])

t`repeated exdate lines are combined`(() => {
  const v = recur('DTSTART:20250101T090000\nEXDATE:20250102T090000,20250103T090000\nEXDATE:20250104T090000\nRRULE:FREQ=DAILY')

  return [
    v.exdate.map(x => x.getDate()).join(','),
    '2,3,4'
  ]
})

t`exdate uses up count`(() => {
  const days = (exdate, start) => [
    ...recur({
      dtstart: new Date(2025, 0, 1, 9),
      exdate: exdate.map(x => new Date(2025, 0, x, 9)),
      rrule: { freq: 'DAILY', count: 4 }
    }).iterator(start)
  ].map(x => new Date(x).getDate()).join('')

  return [
    [days([2]), days([1]), days([4]), days([6]), days([1, 2, 3, 4]), days([2], new Date(2025, 0, 3))].join(','),
    '134,234,123,1234,,34'
  ]
})

t`numeric durations are serialized`(() => [
  [3600, 5400, 90, 86400, -900, 0].map(time.toDuration).join(','),
  'PT1H,PT1H30M,PT1M30S,PT24H,-PT15M,PT0S'
])

t`undefined values are ignored`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    dtend: new Date(2025, 0, 1, 10),
    duration: undefined,
    exdate: undefined
  })

  return [
    [v.utcDuration(), recur({ dtstart: new Date(2025, 0, 1, 9), dtend: undefined }).utcDuration()].join(','),
    time.h + ',0'
  ]
})

t`a recurrence can be copied`(() => {
  const xs = [
    'DTSTART:20250101T090000\r\nRRULE:FREQ=DAILY',
    'DTSTART:20250101T090000Z\r\nDTEND:20250101T100000Z\r\nEXDATE:20250102T090000Z\r\nRRULE:FREQ=WEEKLY;BYDAY=MO',
    'DTSTART:20250101T090000\r\nDURATION:PT1H\r\nRRULE:FREQ=DAILY;COUNT=2'
  ]

  return [
    xs.map(x => recur(recur(x)).toString().split('\r\n').sort().join()).join('|'),
    xs.map(x => x.split('\r\n').sort().join()).join('|')
  ]
})

t`toString includes rrule set via setters`(() => {
  const v = recur({ dtstart: new Date(2025, 0, 1, 9) })
  v.rrule.freq = 'DAILY'
  return [
    v.toString().includes('RRULE:FREQ=DAILY'),
    true
  ]
})

t`byday setter preserves ordinal prefix`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    rrule: { freq: 'MONTHLY', byday: ['2MO'] }
  })
  return [
    v.rrule.byday[0],
    '2MO'
  ]
})

t`setters invalidate cached iterator`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    rrule: { freq: 'DAILY' }
  })
  v.between(new Date(2025, 0, 1), new Date(2025, 0, 11)) // warms the cache
  v.rrule.interval = 2
  return [
    v.between(new Date(2025, 0, 1), new Date(2025, 0, 11)).length,
    5
  ]
})

t`first accepts a start`(() => {
  const v = recur('DTSTART:20250101T090000\nRRULE:FREQ=DAILY;COUNT=3')
      , second = new Date(2025, 0, 2, 9)

  return [
    [v.first(second), v.first(+second + 1), v.first(new Date(2025, 0, 4))].join(','),
    [+second, +new Date(2025, 0, 3, 9), undefined].join(',')
  ]
})

t`first works without byday`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 20, 9),
    rrule: { freq: 'DAILY' }
  })
  return [
    v.first(),
    new Date(2021, 0, 20, 9).getTime()
  ]
})

t`count setter error mentions COUNT`(() => {
  const v = recur({ dtstart: new Date(2025, 0, 1, 9), rrule: { freq: 'DAILY' } })
  let msg = ''
  try {
    v.rrule.count = 0
  } catch (e) {
    msg = e.message
  }
  return [
    msg.includes('COUNT'),
    true
  ]
})

t`bymonthday setter error mentions BYMONTHDAY`(() => {
  const v = recur({ dtstart: new Date(2025, 0, 1, 9), rrule: { freq: 'MONTHLY' } })
  let msg = ''
  try {
    v.rrule.bymonthday = [45]
  } catch (e) {
    msg = e.message
  }
  return [
    msg.includes('BYMONTHDAY'),
    true
  ]
})

t`moving dtstart keeps duration relative to new dtstart`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    dtend: new Date(2025, 0, 1, 9, 30),
    rrule: { freq: 'DAILY' }
  })
  v.dtstart = new Date(2025, 1, 1, 9)
  return [
    v.dtend.getTime(),
    new Date(2025, 1, 1, 9, 30).getTime()
  ]
})

t`toDuration zero duration is valid`(() => {
  return [
    time.toDuration({ sign: '+', years: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }),
    'PT0S'
  ]
})

t`toString uses CRLF line delimiters`(() => {
  const v = recur('DTSTART:20250101T090000\nDTEND:20250101T093000\nRRULE:FREQ=DAILY')
  return [
    v.toString().includes('\r\n'),
    true
  ]
})

t`unsupported rrule parts throw instead of being ignored`(() => {
  const v = recur({
    dtstart: new Date(2025, 0, 1, 9),
    rrule: { freq: 'MONTHLY', bymonthday: [15] }
  })
  let threw = false
  try {
    v.between(new Date(2025, 0, 1), new Date(2025, 5, 1))
  } catch (e) {
    threw = true
  }
  return [
    threw,
    true
  ]
})

t`between only yields dates matching byday`(() => {
  const v = recur({
    dtstart: new Date(2021, 0, 20, 9), // Wednesday
    rrule: { freq: 'WEEKLY', byday: ['MO'] }
  })
  const xs = v.between(new Date(2021, 0, 20), new Date(2021, 1, 10))
  return [
    xs.every(d => new Date(d).getDay() === 1),
    true
  ]
})

t`daily byday filters instead of being ignored`(() => {
  const v = recur('DTSTART:20260417T000000\nDTEND:20260417T235900\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  const xs = v.between(new Date(2026, 3, 17), new Date(2026, 4, 3))
  return [
    xs.map(x => new Date(x).getDate()).join(','),
    '18,21,23,25,28,30,2'
  ]
})

t`daily byday drops a dtstart that does not match`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    v.first(),
    new Date(2026, 3, 18).getTime()
  ]
})

t`daily byday keeps a dtstart that does match`(() => {
  const v = recur('DTSTART:20260421T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    v.first(),
    new Date(2026, 3, 21).getTime()
  ]
})

t`daily byday matches the equivalent weekly rule`(() => {
  const daily = recur('DTSTART:20260417T090000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  const weekly = recur('DTSTART:20260417T090000\nRRULE:FREQ=WEEKLY;BYDAY=TU,TH,SA')
  return [
    daily.between(new Date(2026, 3, 1), new Date(2026, 6, 1)).join(','),
    weekly.between(new Date(2026, 3, 1), new Date(2026, 6, 1)).join(',')
  ]
})

t`daily byday matches weekly for every byday subset`(() => {
  const days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  let mismatched = 0
  for (let m = 1; m < 128; m++) {
    const byday = days.filter((x, i) => m & (1 << i)).join(',')
    const a = recur(`DTSTART:20260417T090000\nRRULE:FREQ=DAILY;BYDAY=${byday}`)
    const b = recur(`DTSTART:20260417T090000\nRRULE:FREQ=WEEKLY;BYDAY=${byday}`)
    const from = new Date(2026, 3, 1)
        , to = new Date(2026, 5, 1)

    a.between(from, to).join(',') === b.between(from, to).join(',') || mismatched++
  }

  return [ mismatched, 0 ]
})

t`daily byday listing all seven days equals plain daily`(() => {
  const filtered = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR,SA,SU')
  const plain = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY')
  return [
    filtered.between(new Date(2026, 3, 17), new Date(2026, 4, 17)).join(','),
    plain.between(new Date(2026, 3, 17), new Date(2026, 4, 17)).join(',')
  ]
})

t`daily byday with interval filters the cycle`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=2;BYDAY=TU,TH,SA')
  const xs = v.between(new Date(2026, 3, 17), new Date(2026, 4, 10))
  return [
    xs.map(x => new Date(x).getMonth() + '-' + new Date(x).getDate()).join(','),
    '3-21,3-23,3-25,4-5,4-7,4-9'
  ]
})

t`daily byday interval 3 with one day is a 21 day cycle`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=3;BYDAY=MO')
  const xs = v.between(new Date(2026, 3, 17), new Date(2026, 5, 30))
  return [
    xs.map(x => new Date(x).getMonth() + '-' + new Date(x).getDate()).join(','),
    '3-20,4-11,5-1,5-22'
  ]
})

t`daily byday interval 7 keeps the dtstart weekday`(() => {
  const v = recur('DTSTART:20260421T000000\nRRULE:FREQ=DAILY;INTERVAL=7;BYDAY=TU')
  const xs = v.between(new Date(2026, 3, 21), new Date(2026, 4, 13))
  return [
    xs.map(x => new Date(x).getDate()).join(','),
    '21,28,5,12'
  ]
})

t`daily byday that can never match yields nothing`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=7;BYDAY=TU,TH,SA')
  return [
    v.first(),
    undefined
  ]
})

t`daily byday that can never match returns an empty between`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=14;BYDAY=MO')
  return [
    v.between(new Date(2026, 0, 1), new Date(2030, 0, 1)).length,
    0
  ]
})

t`daily byday that can never match is done immediately`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=21;BYDAY=SA,SU')
  return [
    v.iterator().next().done,
    true
  ]
})

t`unsatisfiable byday behaves like until before dtstart`(() => {
  const never = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=7;BYDAY=TU')
  const past = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;UNTIL=20200101T000000')
  return [
    never.first() + '/' + never.between(new Date(2026, 0, 1), new Date(2027, 0, 1)).length,
    past.first() + '/' + past.between(new Date(2026, 0, 1), new Date(2027, 0, 1)).length
  ]
})

t`empty byday array yields nothing rather than looping`(() => {
  const v = recur({
    dtstart: new Date(2026, 3, 17),
    rrule: { freq: 'DAILY', byday: [] }
  })

  return [
    v.between(new Date(2026, 0, 1), new Date(2027, 0, 1)).length,
    0
  ]
})

t`daily byday count caps emitted occurrences not skipped days`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA;COUNT=4')
  const xs = v.between(new Date(2026, 3, 17), new Date(2026, 5, 1))
  return [
    xs.length + ':' + xs.map(x => new Date(x).getDate()).join(','),
    '4:18,21,23,25'
  ]
})

t`daily byday until is inclusive on the boundary`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA;UNTIL=20260425T000000')
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 5, 1)).length,
    4
  ]
})

t`daily byday excludes an exdate`(() => {
  const v = recur('DTSTART:20260417T000000\nEXDATE:20260421T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 4, 1)).some(d =>
      d === new Date(2026, 3, 21).getTime()
    ),
    false
  ]
})

t`daily byday filter survives fast-forward`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  const xs = v.between(new Date(2027, 0, 1), new Date(2027, 0, 15))
  return [
    xs.every(d => [2, 4, 6].includes(new Date(d).getDay())),
    true
  ]
})

t`daily byday fast-forward lands on the first matching day`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    v.iterator(new Date(2027, 0, 1)).next().value,
    new Date(2027, 0, 2).getTime()
  ]
})

t`daily byday contains respects the filter`(() => {
  const v = recur('DTSTART:20260417T000000\nDTEND:20260417T235900\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    [
      v.contains(new Date(2026, 3, 18, 12)), // Saturday
      v.contains(new Date(2026, 3, 20, 12)), // Monday
      v.contains(new Date(2026, 3, 17, 12))  // Friday, the dtstart day
    ].join(','),
    'true,false,false'
  ]
})

t`daily byday keeps local time across DST`(() => {
  const v = recur('DTSTART:20260326T090000\nRRULE:FREQ=DAILY;BYDAY=MO,TH')
  const xs = v.between(new Date(2026, 2, 26), new Date(2026, 3, 20))
  return [
    xs.every(x => {
      const d = new Date(x)
      return d.getHours() === 9 && d.getMinutes() === 0
    }),
    true
  ]
})

t`daily byday ignores wkst`(() => {
  const mo = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA;WKST=MO')
  const su = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA;WKST=SU')
  return [
    mo.between(new Date(2026, 3, 17), new Date(2026, 4, 17)).join(','),
    su.between(new Date(2026, 3, 17), new Date(2026, 4, 17)).join(',')
  ]
})

t`daily byday works through the object api`(() => {
  const v = recur({ dtstart: new Date(2026, 3, 17), rrule: { freq: 'DAILY', byday: ['TU', 'TH', 'SA'] } })
  return [
    v.first(),
    new Date(2026, 3, 18).getTime()
  ]
})

t`daily byday setter invalidates the cached iterator`(() => {
  const v = recur({ dtstart: new Date(2026, 3, 17), rrule: { freq: 'DAILY' } })
  v.between(new Date(2026, 3, 17), new Date(2026, 3, 30))
  v.rrule.byday = ['TU', 'TH', 'SA']
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 3, 30)).length,
    6
  ]
})

t`daily byday round-trips through toString`(() => {
  const v = recur('DTSTART:20260417T000000\nDTEND:20260417T235900\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA')
  return [
    v.toString(),
    'DTSTART:20260417T000000\r\nDTEND:20260417T235900\r\nRRULE:FREQ=DAILY;BYDAY=TU,TH,SA'
  ]
})

t`daily without byday is unaffected`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY')
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 3, 21)).map(x =>
      new Date(x).getDate()
    ).join(','),
    '17,18,19,20,21'
  ]
})

t`daily with interval and no byday is unaffected`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=DAILY;INTERVAL=5')
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 3, 30)).map(x =>
      new Date(x).getDate()
    ).join(','),
    '17,22,27'
  ]
})

t`weekly byday is unaffected by the daily filter`(() => {
  const v = recur('DTSTART:20260417T000000\nRRULE:FREQ=WEEKLY;BYDAY=TU,TH')
  return [
    v.between(new Date(2026, 3, 17), new Date(2026, 4, 1)).map(x =>
      new Date(x).getDate()
    ).join(','),
    '21,23,28,30'
  ]
})
