export function greet(name) {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('Expected a non-empty string');
  }
  return `Hello, ${name}!`;
}
