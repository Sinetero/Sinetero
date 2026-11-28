// The dashboard menu, grouped. Used by the sidebar and the page title.
import {
  FolderTree,
  Home,
  Image as ImageIcon,
  Info,
  Instagram,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  Phone,
  Quote,
  Ruler,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Star,
  Table,
  Tag,
  Truck,
  User,
  Users,
  Video,
} from 'lucide-react'

const item = (label, href, icon) => ({ label, href, icon })

// The screens behind the single "Home Page" entry.
export const HOME_TABS = [
  item('Hero Section', '/admin/hero-slides', ImageIcon),
  item('Homepage Sections', '/admin/home-sections', LayoutTemplate),
  item('Testimonials', '/admin/testimonials', Quote),
  item('Instagram Feed', '/admin/lookbook', Instagram),
  item('Video Section', '/admin/video-section', Video),
  item('Announcements', '/admin/announcements', Megaphone),
]

export const ADMIN_NAV = [
  { title: null, items: [item('Dashboard', '/admin', LayoutDashboard)] },
  {
    title: 'Sales',
    items: [
      item('Orders', '/admin/orders', ShoppingCart),
      item('Customers', '/admin/customers', Users),
      item('Manage Coupons', '/admin/settings/coupons', Tag),
      item('Reviews', '/admin/reviews', Star),
      item('Inquiries', '/admin/inquiries', MessageSquare),
      item('Subscribers', '/admin/subscribers', Mail),
    ],
  },
  {
    title: 'Catalog',
    items: [
      item('Categories', '/admin/categories', FolderTree),
      item('Products', '/admin/products', Package),
      item('Size Chart', '/admin/size-chart', Ruler),
      item('Size Guide Page', '/admin/size-guide', Table),
    ],
  },
  {
    title: 'Website',
    items: [
      item('Home Page', HOME_TABS[0].href, Home),
      item('Shop Banner', '/admin/shop-banner', ShoppingBag),
      item('About Page', '/admin/about-section', Info),
      item('Global FAQs', '/admin/settings/faqs', Settings),
    ],
  },
  {
    title: 'Settings',
    items: [
      item('Store Contact', '/admin/settings/contact', Phone),
      item('Shipping Settings', '/admin/settings/shipping', Truck),
      item('Manage Profile', '/admin/settings/profile', User),
    ],
  },
]

export const isCurrent = (href, pathname) => {
  if (href === '/admin') return pathname === '/admin'
  // "Home Page" stays highlighted on every one of its tabs.
  if (href === HOME_TABS[0].href) return HOME_TABS.some((tab) => pathname.startsWith(tab.href))
  return pathname.startsWith(href)
}
