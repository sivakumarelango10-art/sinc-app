import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useConversations } from '../messaging/hooks/useConversations';
import {
  Home,
  Compass,
  MessageSquare,
  Bell,
  Search,
  Bookmark,
  User,
  Settings,
  Plus,
  LogOut,
} from 'lucide-react';
import { useMediaQuery, DESKTOP_QUERY } from '../lib/useMediaQuery';

export interface SidebarNavigationProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onOpenCreatePost?: () => void;
  isMobileOpen?: boolean;
  isOpen?: boolean;
  onCloseMobile?: () => void;
  onToggleSidebar?: () => void;
  currentUser?: any;
  currentProfile?: any;
  unreadNotificationsCount?: number;
  unreadMessagesCount?: number;
}

const fmtBadge = (n?: number) => (n && n > 0 ? (n > 99 ? '99+' : String(n)) : null);

/**
 * Primary navigation.
 * Desktop (≥1024px): always on screen — expanded with labels, or collapsed to an icon column.
 * Below 1024px: an off-canvas drawer opened from the header.
 */
export default function SidebarNavigation({
  activeTab,
  onSelectTab,
  onOpenCreatePost,
  isOpen = true,
  onCloseMobile,
  unreadNotificationsCount,
}: SidebarNavigationProps) {
  const { user, logout } = useAuth();
  const { unreadCount: messagesUnread } = useConversations(user?.id);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // On desktop the rail is always interactive; on smaller screens only while the drawer is open.
  const interactive = isDesktop || isOpen;
  const collapsed = isDesktop && !isOpen;

  const primary = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'domains', label: 'Domains', icon: Compass },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: fmtBadge(messagesUnread) },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: fmtBadge(unreadNotificationsCount) },
    { id: 'search', label: 'Explore', icon: Search },
  ];
  const secondary = [
    { id: 'saved', label: 'Saved', icon: Bookmark },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const userName = user?.name || user?.username || 'Member';
  const handle = user?.username ? `@${user.username}` : '';
  const initials = userName.split(' ').filter(Boolean).map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();

  const go = (tabId: string) => {
    onSelectTab(tabId);
    if (!isDesktop && onCloseMobile) onCloseMobile();
  };

  const renderItem = (item: { id: string; label: string; icon: any; badge?: string | null }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id || (item.id === 'saved' && activeTab === 'saved');
    return (
      <button
        key={item.id}
        type="button"
        tabIndex={interactive ? 0 : -1}
        className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
        onClick={() => go(item.id)}
        aria-current={isActive ? 'page' : undefined}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? (item.badge ? `${item.label}, ${item.badge} unread` : item.label) : undefined}
      >
        <span className="nav-item-icon-wrapper">
          <Icon size={20} className="nav-icon" strokeWidth={isActive ? 2.25 : 1.9} />
          {item.badge && <span className="nav-icon-badge">{item.badge}</span>}
        </span>
        <span className="nav-item-text">{item.label}</span>
        {item.badge && <span className="nav-pill-badge">{item.badge}</span>}
      </button>
    );
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${!isDesktop && isOpen ? 'backdrop-visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sidebar-navigation ${isOpen ? 'sidebar-open' : 'sidebar-collapsed'} ${collapsed ? 'is-rail' : ''}`}
        aria-label="Main navigation"
        aria-hidden={!interactive}
      >
        <div className="sidebar-action-container">
          <button
            type="button"
            className="sidebar-create-post-btn"
            tabIndex={interactive ? 0 : -1}
            onClick={() => {
              onOpenCreatePost?.();
              if (!isDesktop) onCloseMobile?.();
            }}
            title={collapsed ? 'Create post' : undefined}
            aria-label={collapsed ? 'Create post' : undefined}
          >
            <Plus size={18} strokeWidth={2.4} />
            <span>Create post</span>
          </button>
        </div>

        <nav className="sidebar-nav-list" aria-label="Primary">
          {primary.map(renderItem)}
          <div className="sidebar-nav-divider" role="separator" />
          {secondary.map(renderItem)}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-user-card"
            onClick={() => go('profile')}
            tabIndex={interactive ? 0 : -1}
            title={collapsed ? userName : undefined}
            aria-label={`View your profile, ${userName}`}
          >
            <span className="sidebar-user-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="avatar-img" />
              ) : (
                <span className="avatar-initials">{initials}</span>
              )}
            </span>
            <span className="sidebar-user-info">
              <span className="sidebar-user-name">{userName}</span>
              {handle && <span className="sidebar-user-handle">{handle}</span>}
            </span>
          </button>

          <button
            type="button"
            className="sidebar-logout-btn"
            tabIndex={interactive ? 0 : -1}
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
