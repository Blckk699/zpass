// Organizer area: the 1120 px desktop grid (48 px margins), 24 px gutters on phones. No frame around it.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <div className="zp-container pt-6 pb-12 lg:pt-12">{children}</div>;
}
