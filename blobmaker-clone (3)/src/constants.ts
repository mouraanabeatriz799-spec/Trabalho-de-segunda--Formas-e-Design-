
export const PALETTES = [
  {
    name: "Classic",
    colors: ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"]
  },
  {
    name: "Pastel",
    colors: ["#fecaca", "#fed7aa", "#fef08a", "#bbf7d0", "#bfdbfe", "#ddd6fe"]
  },
  {
    name: "Neon",
    colors: ["#39ff14", "#ff00ff", "#00ffff", "#ffff00", "#ff0000", "#0000ff"]
  },
  {
    name: "Dark Mode",
    colors: ["#1e293b", "#334155", "#475569", "#64748b", "#94a3b8", "#cbd5e1"]
  },
  {
    name: "Earth",
    colors: ["#78350f", "#92400e", "#b45309", "#d97706", "#f59e0b", "#fbbf24"]
  }
];

export const AI_SYSTEM_INSTRUCTION = `
You are a design assistant for a tool called Blobmaker. 
The user will provide a style description. 
You must return a JSON object with the following properties:
- complexity: a number between 3 and 12
- contrast: a number between 0 and 0.8
- color: a hex color code that matches the style

Example:
User: "soft and minimalist"
Response: {"complexity": 4, "contrast": 0.2, "color": "#f0f0f0"}

User: "chaotic organic style"
Response: {"complexity": 12, "contrast": 0.7, "color": "#333333"}
`;
