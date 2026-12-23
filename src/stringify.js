import t from './time.js'

const veventStringers = {
  dtstart: (x, utc) => t.dateToZoned(x, utc),
  dtend: (x, utc) => t.dateToZoned(x, utc),
  duration: x => t.toDuration(x),
  exdate: (xs, utc) => xs.map(x => t.dateToZoned(x, utc))
}

const rruleStringers = {
  until: (x, utc) => t.dateToZoned(x, utc)
}

export default function stringify(v, r) {
  const vevent = []
      , rrule = []
      , utc = !!v.utc

  Object.entries(r).forEach(([k, x]) => {
    if (x == null)
      return
    const value = String(k in rruleStringers ? rruleStringers[k](x, utc) : x)
    value && rrule.push(k.toUpperCase() + '=' + value)
  })

  Object.entries(v).forEach(([k, x]) =>
    k !== 'rrule' && k !== 'utc' && x != null && vevent.push(
      lines(
        k.toUpperCase().replace(/_/g, '-') +
        ':' +
        (k in veventStringers ? veventStringers[k](x, utc) : x)
      )
    )
  )

  rrule.length && vevent.push(lines('RRULE:' + rrule.join(';')))
  return vevent.join('\r\n')
}

function lines(s) {
  if (s.length <= 75)
    return s

  let a = s.slice(0, 75)
  for (let i = 75; i < s.length; i += 74)
    a += '\r\n ' + s.slice(i, i + 74)

  return a
}
