// 서버의 Engine 값과 같아야 한다.
export const ENGINES = [
  { id: "claude", label: "Claude" },
  { id: "codex", label: "Codex" },
];

export function engineLabel(id) {
  return ENGINES.find((engine) => engine.id === id)?.label ?? id;
}
