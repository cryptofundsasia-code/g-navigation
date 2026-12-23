export const labels = {
  none: ['◎', 'Chờ chỉ dẫn'], straight: ['↑', 'Đi thẳng'], left: ['↰', 'Rẽ trái'],
  right: ['↱', 'Rẽ phải'], keep_left: ['↖', 'Đi bên trái'], keep_right: ['↗', 'Đi bên phải'],
  uturn: ['↶', 'Quay đầu'], roundabout: ['⟳', 'Vào vòng xoay'],
  merge: ['⤴', 'Nhập làn'], exit: ['↗', 'Ra khỏi đường']
}
const numeric = ['seq','session','step','meters','remaining','eta','speed','limit']
export function valid(f) {
  return f && f.v === 1 && numeric.every(k => Number.isInteger(f[k]) && f[k]>=0 && f[k]<=2147483647)
    && f.seq > 0 && f.session > 0 && f.meters <= f.remaining && f.speed <= 999 && f.limit <= 999
    && ['active','paused','arrived','ended'].includes(f.state)
    && typeof f.turn === 'string' && Object.prototype.hasOwnProperty.call(labels, f.turn)
    && typeof f.buzz === 'boolean' && typeof f.overspeed === 'boolean'
    && f.overspeed === (f.limit > 0 && f.speed > f.limit)
}

// Bind a receiver to the trip selected by the host, never by an incoming packet.
export function receiver(session, render, vibrate = () => {}) {
  let last = 0, ended = false
  return frame => {
    if (ended || !valid(frame) || frame.session !== session || frame.seq <= last) return false
    last = frame.seq
    ended = frame.state === 'ended'
    const signal = frame.buzz && (frame.state === 'active' || frame.state === 'arrived')
    render(frame)
    if (signal) vibrate()
    return true
  }
}
