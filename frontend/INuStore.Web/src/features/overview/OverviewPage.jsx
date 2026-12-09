import { Link } from "react-router";

const demos = [
  {
    to: "/users",
    title: "Users",
    text: "Browse users by page, load more results, and manage account roles.",
  },
  {
    to: "/roles",
    title: "Roles",
    text: "Create roles and assign or remove permissions.",
  },
  {
    to: "/permissions",
    title: "Permissions",
    text: "Find and edit permissions.",
  },
  {
    to: "/parameters",
    title: "Parameters",
    text: "Find settings by key and update their values.",
  },
  {
    to: "/files",
    title: "Files",
    text: "Try direct, presigned URL, and multipart uploads.",
  },
  {
    to: "/api-lab",
    title: "API Lab",
    text: "View a sample request and JSON response.",
  },
];

export default function OverviewPage() {
  return (
    <>
      <header className="overview-banner">
        <h1>Overview</h1>
        <p>Manage users, permissions, and file uploads with demo data.</p>
        <Link className="button-link" to="/users">
          View users <span aria-hidden="true">&nbsp;→</span>
        </Link>
      </header>
      <nav className="demo-grid" aria-label="Features">
        {demos.map(({ to, title, text }) => (
          <Link className="demo-card" key={to} to={to}>
            <h2>
              {title}{" "}
              <span className="card-arrow" aria-hidden="true">
                →
              </span>
            </h2>
            <p>{text}</p>
          </Link>
        ))}
      </nav>
    </>
  );
}
