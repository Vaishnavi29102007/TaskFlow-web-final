export const formatDate = (dateStr) => {
  if (!dateStr) return 'No deadline';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const toDateInputValue = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDeadlineMeta = (dueDate, status) => {
  if (!dueDate) {
    return { state: 'none', label: 'No due date', isOverdue: false, isUrgent: false };
  }
  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (status === 'Completed') {
    return { state: 'completed', label: formatDate(dueDate), isOverdue: false, isUrgent: false };
  }

  if (diffMs < 0) {
    return {
      state: 'overdue',
      label: `Overdue (${formatDate(dueDate)})`,
      isOverdue: true,
      isUrgent: true,
    };
  }

  if (diffDays <= 2) {
    return {
      state: 'urgent',
      label: diffDays <= 1 ? `Due soon (${formatDate(dueDate)})` : `${diffDays}d left`,
      isOverdue: false,
      isUrgent: true,
    };
  }

  return {
    state: 'normal',
    label: formatDate(dueDate),
    isOverdue: false,
    isUrgent: false,
  };
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'U';
