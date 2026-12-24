/**
 * Lightweight imperative hover bridge between JobsPage cards and JobsScene 3D field.
 * Mutated in place so hovering cards triggers zero React re-renders.
 */
export const jobsHoverBridge: { hoveredIndex: number | null } = {
  hoveredIndex: null,
};

export function setHoveredJobIndex(index: number | null): void {
  jobsHoverBridge.hoveredIndex = index;
}
