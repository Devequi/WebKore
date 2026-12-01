export function AuthenticatedContent({ className = "", children }) {
  return <main className={className + " authenticated-content"}>{children}</main>;
}
