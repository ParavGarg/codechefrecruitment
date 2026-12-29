export function getLevel(value) {
  if (value <= 39) {
    return { key: "low", label: "Low" };
  }
  if (value <= 69) {
    return { key: "medium", label: "Medium" };
  }
  return { key: "high", label: "High" };
}
