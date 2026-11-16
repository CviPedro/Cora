export const COLLECTION_COLORS = [
  { name: "Vinho", bg: "#7A2232", fg: "#ECE4D7" },
  { name: "Brasa", bg: "#C2542F", fg: "#ECE4D7" },
  { name: "Rosa argila", bg: "#D38B7C", fg: "#342220" },
  { name: "Açafrão", bg: "#C48A29", fg: "#342220" },
  { name: "Oliva", bg: "#8A8F3B", fg: "#342220" },
  { name: "Nuvem", bg: "#5F7F95", fg: "#ECE4D7" },
  { name: "Cacau", bg: "#342220", fg: "#ECE4D7" },
] as const;

export function colorFg(bg: string) {
  return COLLECTION_COLORS.find((c) => c.bg === bg)?.fg ?? "#ECE4D7";
}