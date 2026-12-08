const labels = {
  connecting: 'Conectando…',
  connected: 'Conectado',
  offline: 'Sin conexión',
}

export default function ConnectionBadge({ status }) {
  return <p className={'connection connection-' + status} role="status">
    <span aria-hidden="true" />{labels[status]}
  </p>
}
