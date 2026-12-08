export default function Avatar({ name, id = '', size = '' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()
  const color = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4
  return <span className={'avatar avatar-' + color + ' ' + size} aria-hidden="true">{initials}</span>
}
