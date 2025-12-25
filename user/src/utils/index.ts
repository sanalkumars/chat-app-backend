export function usernameFromEmail(email:string) {
  if (typeof email !== 'string') return '';
  const at = email.indexOf('@');
  return at > 0 ? email.slice(0, at) : email; // fallback to full if no '@'
}


