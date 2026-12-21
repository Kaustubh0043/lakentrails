import "./admin.css";
import "./workspace.css";
import "./overview.css";

export const metadata = {
  title: "Resort management | Lake N Trails",
  robots: { index: false, follow: false, archive: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="resort-admin">{children}</main>;
}
