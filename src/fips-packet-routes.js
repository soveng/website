// Pick completed paths without reusing any current destination.
export function packetRouteChoices(sortedTips, branches, routes, progress, minY = .55) {
  const available = branch => branch && branch.arrival + branch.duration <= progress
    && !routes.some(route => route.at(-1) === branch);
  const tips = sortedTips.filter(available);
  const lower = tips.filter(tip => tip.end.y > minY);
  if (minY > .55 && !lower.length) return null;
  // On short screens the stem can finish before the first side shoots.
  return lower.length ? lower : tips.length ? tips : branches.filter(available);
}

export function packetRouteTip(choices, randomValue) {
  return choices[Math.floor(randomValue * choices.length)];
}
