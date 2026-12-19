export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex w-full min-h-screen bg-background">{children}</div>;
}