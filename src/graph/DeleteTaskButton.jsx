import React from 'react';
import { Trash2 } from 'lucide-react';

export default function DeleteTaskButton({ task, onDelete }) {
  return (
    <button
      type="button"
      className="button danger-outline task-delete-button"
      data-delete-task-id={task.id}
      aria-label={`Delete task: ${task.title}`}
      onClick={(event) => onDelete(task, event.currentTarget)}
    >
      <Trash2 size={16} aria-hidden="true" />
      Delete task
    </button>
  );
}
