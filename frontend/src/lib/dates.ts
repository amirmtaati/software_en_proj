export function clinicDate(offset = 0) {
  const date = new Date(Date.now() + offset * 86400000)
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tehran' })
}

export function persianDate(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('fa-IR', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}
