import {
  faFolderOpen,
  faKey,
  faShieldHalved,
  faSliders,
  faTableCellsLarge,
  faTerminal,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { NavLink } from "react-router";

const overview = {
  path: "/",
  title: "Overview",
  icon: faTableCellsLarge,
};

const groups = [
  {
    title: "Administration",
    items: [
      {
        path: "/users",
        title: "Users",
        icon: faUsers,
      },
      {
        path: "/roles",
        title: "Roles",
        icon: faShieldHalved,
      },
      {
        path: "/permissions",
        title: "Permissions",
        icon: faKey,
      },
      {
        path: "/parameters",
        title: "Parameters",
        icon: faSliders,
      },
    ],
  },
  {
    title: "Tools",
    items: [
      {
        path: "/files",
        title: "Files",
        icon: faFolderOpen,
      },
      {
        path: "/api-lab",
        title: "API Lab",
        icon: faTerminal,
      },
    ],
  },
];

function SidebarLink({ item }) {
  return (
    <NavLink className="sidebar-link" to={item.path} end={item.path === "/"}>
      <span className="sidebar-icon" aria-hidden="true">
        <FontAwesomeIcon icon={item.icon} />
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
