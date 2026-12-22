export const get = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('rush.' + k)) ?? d
  } catch {
    return d
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('rush.' + k, JSON.stringify(v))
  } catch {}
}
