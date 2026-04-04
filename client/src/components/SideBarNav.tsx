import "./SideBarNav.css";
import { useState } from "react";
import { NavLink, type NavLinkRenderProps } from "react-router-dom";
import useAuth from "../hooks/useAuth.ts";
import useHasNewFollowers from "../hooks/useNewFollowers.ts";

/**
 * The SideBarNav component contains the primary naviagation menu. It
 * highlights the currently selected page and triggers navigation when the
 * menu items are clicked.
 */
export default function SideBarNav() {
  const [showOptions, setShowOptions] = useState<boolean>(false);
  const { username } = useAuth();

  const toggleOptions = () => {
    setShowOptions(!showOptions);
  };

  const hasNewFollowers = useHasNewFollowers();

  const navClass = ({ isActive }: NavLinkRenderProps) =>
    `menu_button ${isActive ? "menu_selected" : ""}`;

  return (
    <div className="sideBarNav">
      <NavLink to="/" className={navClass}>
        Home
      </NavLink>
      <NavLink to="/games" className={navClass}>
        Games
      </NavLink>
      <NavLink to="/forum" className={navClass}>
        Forum
      </NavLink>
      <NavLink to="/dm" className={navClass}>
        Direct Messages
      </NavLink>
      <NavLink to="/connections" className={navClass}>
        Connections
        {hasNewFollowers && <span className="new-follower-dot" />}
      </NavLink>
      <NavLink to="/achievements" className={navClass}>
        Achievements
      </NavLink>
      <NavLink
        to={`/profile/${username}`}
        id="menu_user"
        className={navClass}
        onClick={toggleOptions}
      >
        Profile
      </NavLink>
    </div>
  );
}
