import { NavLink } from "react-router";

const overview = {
  path: "/",
  title: "Overview",
  icon: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
};

const groups = [
  {
    title: "Administration",
    items: [
      {
        path: "/users",
        title: "Users",
        icon: "M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M20 20v-2a4 4 0 0 0-2-3.46 M16 4.17a3 3 0 0 1 0 5.66",
      },
      {
        path: "/roles",
        title: "Roles",
        icon: "M12 3 4.5 6v5.5c0 4.3 3.3 7.6 7.5 9.5 4.2-1.9 7.5-5.2 7.5-9.5V6L12 3z M9 12l2 2 4-4",
      },
      {
        path: "/permissions",
        title: "Permissions",
        icon: "M14.5 13a4.5 4.5 0 1 0-3.5-3.5L4 16.5V20h3.5l2-2h2v-2l3-3z M16 8h.01",
      },
      {
        path: "/parameters",
        title: "Parameters",
        icon: "M4 6h4m4 0h8M4 12h10m4 0h2M4 18h4m4 0h8 M8 4v4m6 2v4m-6 2v4",
      },
    ],
  },
  {
    title: "Tools",
    items: [
      {
        path: "/files",
        title: "Files",
        icon: "M5 19V6a1 1 0 0 1 1-1h5l2 2h5a1 1 0 0 1 1 1v2 M3 19h16l2-8H5l-2 8z",
      },
      {
        path: "/api-lab",
        title: "API Lab",
        icon: "M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M8 10l2 2-2 2m5 0h3",
      },
    ],
  },
];

function SidebarLink({ item }) {
  return (
    <NavLink className="sidebar-link" to={item.path} end={item.path === "/"}>
      <span className="sidebar-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d={item.icon} />
        </svg>
      </span>
      <span>{item.title}</span>
    </NavLink>
  );
}

export default function ConsoleSidebar() {
  return (
    <aside className="sidebar">
      <nav className="sidebar-nav" aria-label="Console navigation">
        <SidebarLink item={overview} />
        {groups.map(({ title, items }) => (
          <div className="sidebar-group" key={title}>
            <p className="sidebar-group-label">{title}</p>
            <ul className="sidebar-list" aria-label={title}>
              {items.map((item) => (
                <li key={item.path}>
                  <SidebarLink item={item} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
