import type { BlockActivityComponent, WorldBlockKind } from "../types";
import { ProblemAnswerActivity } from "./ProblemAnswerActivity";
import { VideoHookActivity } from "./VideoHookActivity";

/**
 * Pluggable Block Activity Registry.
 * Maps each block.kind cleanly to its dedicated activity component
 * without modifying WorldCanvas or core lesson routing.
 */
const registry = new Map<WorldBlockKind, BlockActivityComponent>([
  ["video.story", VideoHookActivity],
  ["text.question", ProblemAnswerActivity],
  ["riddle", ProblemAnswerActivity],
]);

export function registerBlockRenderer(
  kind: WorldBlockKind,
  component: BlockActivityComponent,
): void {
  registry.set(kind, component);
}

export function getBlockRenderer(kind: WorldBlockKind): BlockActivityComponent {
  return registry.get(kind) ?? ProblemAnswerActivity;
}

export function listRegisteredBlockKinds(): WorldBlockKind[] {
  return Array.from(registry.keys());
}
