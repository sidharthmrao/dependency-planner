function taskMap(tasks) {
  return new Map(tasks.map((task) => [task.id, task]));
}

export function getPriorityRanks(tasks) {
  const ranks = new Map();
  const currentPath = getCriticalPath(tasks);
  if (!currentPath.available) return ranks;

  const byId = taskMap(tasks);
  const ready = tasks.filter((task) =>
    !task.completed && task.dependencyIds.every((id) => !byId.has(id) || byId.get(id).completed),
  );
  const candidates = ready.map((task) => {
    const afterCompletion = tasks.map((item) => item.id === task.id ? { ...item, completed: true } : item);
    const nextPath = getCriticalPath(afterCompletion);
    return { id: task.id, reduction: currentPath.totalHours - nextPath.totalHours };
  }).sort((a, b) => b.reduction - a.reduction);

  let currentRank = 0;
  let previousReduction;
  candidates.forEach((candidate) => {
    const tied = previousReduction !== undefined
      && Math.abs(candidate.reduction - previousReduction) <= 1e-9 * Math.max(1, Math.abs(previousReduction));
    if (!tied) currentRank += 1;
    ranks.set(candidate.id, { rank: currentRank, criticalPathReduction: candidate.reduction });
    previousReduction = candidate.reduction;
  });

  return ranks;
}

export function getCriticalPath(tasks) {
  if (tasks.length === 0) {
    return { available: false, missingCount: 0, taskIds: [], edgeIds: [], totalHours: 0 };
  }
  const remainingTasks = tasks.filter((task) => !task.completed);
  const missingCount = remainingTasks.filter(
    (task) => !Number.isFinite(task.estimatedHours) || task.estimatedHours <= 0,
  ).length;
  if (missingCount > 0) {
    return { available: false, missingCount, taskIds: [], edgeIds: [], totalHours: 0 };
  }

  const byId = taskMap(remainingTasks);
  const memo = new Map();
  const visiting = new Set();

  function longestPathTo(id) {
    if (memo.has(id)) return memo.get(id);
    if (visiting.has(id)) throw new Error('Dependency cycle detected');
    visiting.add(id);

    const task = byId.get(id);
    let best = { totalHours: 0, taskIds: [] };
    for (const dependencyId of task.dependencyIds) {
      if (!byId.has(dependencyId)) continue;
      const candidate = longestPathTo(dependencyId);
      if (candidate.totalHours > best.totalHours) best = candidate;
    }

    const result = {
      totalHours: best.totalHours + task.estimatedHours,
      taskIds: [...best.taskIds, id],
    };
    visiting.delete(id);
    memo.set(id, result);
    return result;
  }

  try {
    let longest = { totalHours: 0, taskIds: [] };
    for (const task of remainingTasks) {
      const candidate = longestPathTo(task.id);
      if (candidate.totalHours > longest.totalHours) longest = candidate;
    }
    return {
      available: true,
      missingCount: 0,
      ...longest,
      edgeIds: longest.taskIds.slice(1).map((id, index) => `${longest.taskIds[index]}->${id}`),
    };
  } catch {
    return { available: false, missingCount: 0, taskIds: [], edgeIds: [], totalHours: 0 };
  }
}
