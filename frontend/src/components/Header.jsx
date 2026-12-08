import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../hooks/useAuth";
import "../styles/Header.css";

export default function Header() {
  const navigate = useNavigate();
  const { currentUser: user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [residents, setResidents] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);

  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const isAdmin = user?.role === "ADMIN" || user?.role === "HOSTEL_ADMIN";
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  // Click-outside-to-close & Escape key support for both popover and search dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lazy-load residents and rooms on first search focus
  const loadSearchIndex = async () => {
    if (dataLoaded) return;
    setDataLoaded(true);
    try {
      const requests = [API.get("/rooms").catch(() => null)];
      if (isAdmin || isSuperAdmin) {
        requests.unshift(API.get("/users").catch(() => null));
      } else {
        requests.unshift(Promise.resolve(null));
      }

      const [usersRes, roomsRes] = await Promise.all(requests);
      if (usersRes?.data?.success && Array.isArray(usersRes.data.data)) {
        setResidents(usersRes.data.data);
      }
      if (roomsRes?.data?.success && Array.isArray(roomsRes.data.data)) {
        setRooms(roomsRes.data.data);
      }
    } catch {
      // Silently ignore search index failures
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { residents: [], rooms: [] };

    const matchedResidents = residents
      .filter((r) =>
        [
          r?.name,
          r?.phone,
          r?.email,
          r?.application_number,
          r?.aadhar_number,
          r?.room_number,
          r?.block_number
        ].some((val) => String(val ?? "").toLowerCase().includes(q))
      )
      .slice(0, 5);

    const matchedRooms = rooms
      .filter((rm) =>
        [
          rm?.room_number,
          rm?.block_number,
          `block ${rm?.block_number}`,
          `room ${rm?.room_number}`,
          rm?.room_type,
          rm?.ac_status,
          rm?.status
        ].some((val) => String(val ?? "").toLowerCase().includes(q))
      )
      .slice(0, 5);

    return { residents: matchedResidents, rooms: matchedRooms };
  }, [searchQuery, residents, rooms]);

  const initials = useMemo(() => {
    const name = user?.name || user?.email || "U";
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [user]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const handleProfileClick = () => {
    setMenuOpen(false);
    navigate("/user-profile");
  };

  const handleSettingsClick = () => {
    setMenuOpen(false);
    if (isSuperAdmin) {
      navigate("/superadmin/dashboard");
    } else if (isAdmin) {
      navigate("/manage-rooms");
    } else {
      navigate("/user-profile");
    }
  };

  const hasResults =
    searchResults.residents.length > 0 || searchResults.rooms.length > 0;

  return (
    <header className="app-header">
      <div className="app-header-left">
        <span className="app-header-brand">Hostel Management</span>
        <span className="app-header-status">
          <span className="app-header-dot" />
          Online
        </span>
      </div>

      <div className="app-header-right">
        {/* Global Resident & Room Search */}
        <div className="header-search-wrap" ref={searchRef}>
          <div className="header-search-input-box">
            <span className="header-search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              className="header-search-input"
              placeholder="Search residents or rooms..."
              value={searchQuery}
              onFocus={() => {
                loadSearchIndex();
                if (searchQuery.trim()) setSearchOpen(true);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setSearchOpen(Boolean(val.trim()));
              }}
              aria-label="Search residents and rooms"
            />
            {searchQuery && (
              <button
                type="button"
                className="header-search-clear"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim() && (
            <div className="header-search-dropdown" role="listbox">
              {!hasResults ? (
                <div className="header-search-empty">
                  No matching residents or rooms found.
                </div>
              ) : (
                <>
                  {searchResults.residents.length > 0 && (
                    <div>
                      <div className="header-search-section-label">Residents</div>
                      {searchResults.residents.map((r) => (
                        <button
                          key={`res-${r.id}`}
                          type="button"
                          className="header-search-item"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            navigate(`/edit-resident/${r.id}`, { state: { resident: r } });
                          }}
                        >
                          <div className="header-search-item-main">
                            <span className="header-search-item-title">{r.name}</span>
                            <span className="header-search-item-sub">
                              {r.phone || r.email || "No contact"}
                            </span>
                          </div>
                          <span className="header-search-item-tag">
                            {r.block_number && r.room_number
                              ? `B${r.block_number}-${r.room_number}`
                              : "RESIDENT"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.rooms.length > 0 && (
                    <div>
                      <div className="header-search-section-label">Rooms</div>
                      {searchResults.rooms.map((rm) => (
                        <button
                          key={`rm-${rm.id}`}
                          type="button"
                          className="header-search-item"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            navigate(`/room/${rm.block_number}/${rm.room_number}`);
                          }}
                        >
                          <div className="header-search-item-main">
                            <span className="header-search-item-title">
                              Block {rm.block_number} · Room {rm.room_number}
                            </span>
                            <span className="header-search-item-sub">
                              {rm.room_type?.replace("_", " ")} · {rm.ac_status}
                            </span>
                          </div>
                          <span className="header-search-item-tag">{rm.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* User Profile Avatar & Popover Menu */}
        <div className="header-profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="header-avatar-btn"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <div className="header-avatar-circle">
              {user?.photo ? (
                <img src={user.photo} alt={user?.name || "User"} />
              ) : (
                initials
              )}
            </div>
            <div className="header-avatar-meta">
              <span className="header-avatar-name">{user?.name || "User"}</span>
              <span className="header-avatar-role">{user?.role || "USER"}</span>
            </div>
            <span className="header-avatar-caret" aria-hidden="true">▾</span>
          </button>

          {menuOpen && (
            <div className="header-profile-popover" role="menu">
              <div className="popover-user-info">
                <div className="popover-user-name">{user?.name || "Portal User"}</div>
                <div className="popover-user-email">{user?.email || user?.phone || ""}</div>
                <span className="popover-role-pill">{user?.role || "USER"}</span>
              </div>

              <div className="popover-menu-list">
                <button
                  type="button"
                  role="menuitem"
                  className="popover-menu-item"
                  onClick={handleProfileClick}
                >
                  <span>👤</span> Profile
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="popover-menu-item"
                  onClick={handleSettingsClick}
                >
                  <span>⚙️</span> Settings
                </button>
                <div className="popover-menu-divider" />
                <button
                  type="button"
                  role="menuitem"
                  className="popover-menu-item danger"
                  onClick={handleLogout}
                >
                  <span>🚪</span> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
