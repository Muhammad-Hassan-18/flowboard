export function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
}

export function isToday(date) {
  if (!date) return false;
  const d = new Date(date);
  const today = new Date();
  return d.toDateString() === today.toDateString();
}

export function isOverdue(date, time) {
  if (!date) return false;
  const now = new Date();
  const due = new Date(date);
  if (time) {
    const [h, m] = time.split(':');
    due.setHours(parseInt(h, 10), parseInt(m, 10));
  } else {
    due.setHours(23, 59, 59);
  }
  return due < now;
}

export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

export function getMonthStartDay(year, month) {
  return new Date(year, month, 1).getDay();
}
