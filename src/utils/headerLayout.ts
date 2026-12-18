export interface MeasuredItem {
  id: string;
  width: number;
}

export interface PriorityLayoutInput {
  containerWidth: number;
  brandWidth: number;
  ctaWidth: number;
  burgerWidth: number;
  gapWidth: number;
  paddingX: number;
  navItems: MeasuredItem[];
  secondaryControls: MeasuredItem[];
}

export interface PriorityLayoutResult {
  visibleNavIds: string[];
  overflowNavIds: string[];
  visibleControlIds: string[];
  overflowControlIds: string[];
  needsBurger: boolean;
}

/**
 * Pure Priority+ calculation:
 * 1. Brand + Telegram CTA are always kept visible in the top bar.
 * 2. Secondary controls stay visible unless even with 0 nav links they exceed containerWidth.
 * 3. Nav links drop right-to-left into the overflow drawer whenever they don't fit,
 *    reserving room for the burger button whenever any link or control overflows.
 */
export function computeHeaderOverflow(input: PriorityLayoutInput): PriorityLayoutResult {
  const {
    containerWidth,
    brandWidth,
    ctaWidth,
    burgerWidth,
    gapWidth,
    paddingX,
    navItems,
    secondaryControls,
  } = input;

  const innerBudget = Math.max(0, containerWidth - paddingX);

  // First assume all secondary controls are visible; compute max nav budget
  const calcControlsWidth = (ctrls: MeasuredItem[]) =>
    ctrls.reduce((acc, c) => acc + c.width, 0) + Math.max(0, ctrls.length - 1) * gapWidth;

  const controlsToKeep = [...secondaryControls];
  const overflowControlIds: string[] = [];

  // Base width without nav items and without burger = brand + cta + controls + gaps
  const minRightWithoutBurger = (ctrls: MeasuredItem[]) => {
    const cw = calcControlsWidth(ctrls);
    const items = 2 + (ctrls.length > 0 ? 1 : 0);
    return brandWidth + ctaWidth + cw + Math.max(0, items - 1) * gapWidth;
  };

  // Try fitting ALL nav items with ALL controls (no burger needed)
  const totalNavWidth =
    navItems.reduce((acc, n) => acc + n.width, 0) + Math.max(0, navItems.length - 1) * gapWidth;
  const fullRowWidth =
    brandWidth +
    ctaWidth +
    totalNavWidth +
    calcControlsWidth(controlsToKeep) +
    gapWidth * (navItems.length > 0 ? 2 : 1);

  if (fullRowWidth <= innerBudget) {
    return {
      visibleNavIds: navItems.map((n) => n.id),
      overflowNavIds: [],
      visibleControlIds: controlsToKeep.map((c) => c.id),
      overflowControlIds: [],
      needsBurger: false,
    };
  }

  // Otherwise burger IS needed; drop secondary controls from the end if even brand + cta + controls + burger don't fit
  while (
    controlsToKeep.length > 0 &&
    minRightWithoutBurger(controlsToKeep) + burgerWidth + gapWidth > innerBudget
  ) {
    const dropped = controlsToKeep.pop();
    if (dropped) overflowControlIds.unshift(dropped.id);
  }

  // Remaining space for nav items alongside brand + cta + kept controls + burger
  const fixedWithBurger =
    brandWidth +
    ctaWidth +
    burgerWidth +
    calcControlsWidth(controlsToKeep) +
    gapWidth * (controlsToKeep.length > 0 ? 3 : 2);

  let remainingForNav = Math.max(0, innerBudget - fixedWithBurger);
  const visibleNavIds: string[] = [];
  const overflowNavIds: string[] = [];

  for (let i = 0; i < navItems.length; i += 1) {
    const item = navItems[i];
    const needed = item.width + (visibleNavIds.length > 0 ? gapWidth : 0);
    if (overflowNavIds.length === 0 && needed <= remainingForNav) {
      visibleNavIds.push(item.id);
      remainingForNav -= needed;
    } else {
      overflowNavIds.push(item.id);
    }
  }

  return {
    visibleNavIds,
    overflowNavIds,
    visibleControlIds: controlsToKeep.map((c) => c.id),
    overflowControlIds,
    needsBurger: overflowNavIds.length > 0 || overflowControlIds.length > 0,
  };
}
