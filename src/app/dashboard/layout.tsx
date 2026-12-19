export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">{children}</div>;
}
