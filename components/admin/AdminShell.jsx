import AdminSidebar from '@/components/admin/Sidebar'
import AdminHeader from '@/components/admin/Header'
import HomeTabs from '@/components/admin/HomeTabs'
import { AdminSidebarProvider } from '@/context/AdminSidebarContext'
import { ToastProvider } from '@/context/ToastContext'

export default function AdminShell({ children }) {
  return (
    <ToastProvider>
      <AdminSidebarProvider>
        <div className="admin-shell flex h-screen overflow-hidden bg-[#F8F9FA] text-[#0B1727] font-sans selection:bg-[#FDB714] selection:text-ink">
          <AdminSidebar />
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">
            <AdminHeader />
            <main className="relative flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
              <HomeTabs />
              {children}
            </main>
          </div>
        </div>
      </AdminSidebarProvider>
    </ToastProvider>
  )
}
