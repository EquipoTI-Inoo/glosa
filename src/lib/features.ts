export const features = {
  dueDiligence: false,
  playbook: false,
  timesheet: false,
} as const;

export const hiddenModulePaths = [
  ...(features.dueDiligence ? [] : ["/due-diligence"]),
  ...(features.playbook ? [] : ["/playbook"]),
  ...(features.timesheet ? [] : ["/horas"]),
];

export function isHiddenModule(path: string) {
  return hiddenModulePaths.some((hidden) => path === hidden || path.startsWith(`${hidden}/`));
}
