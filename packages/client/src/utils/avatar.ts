const GRADIENTS = [
  'linear-gradient(135deg, #FF6B6B, #EE5A24)',
  'linear-gradient(135deg, #007AFF, #5856D6)',
  'linear-gradient(135deg, #34C759, #00C7BE)',
  'linear-gradient(135deg, #FF9500, #FF3B30)',
  'linear-gradient(135deg, #AF52DE, #5856D6)',
  'linear-gradient(135deg, #5AC8FA, #007AFF)',
  'linear-gradient(135deg, #FF2D55, #AF52DE)',
  'linear-gradient(135deg, #FFCC00, #FF9500)',
];

export function getAvatarGradient(name: string): string {
  return GRADIENTS[(name || '?').charCodeAt(0) % GRADIENTS.length];
}

export function getInitial(name: string): string {
  return (name || '?')[0].toUpperCase();
}
