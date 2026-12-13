import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminLayout from "./components/admin/AdminLayout";
import ProtectedRoute from "./components/admin/ProtectedRoute";
import Dashboard from "./pages/admin/Dashboard";
import InternshipsManagement from "./pages/admin/InternshipsManagement";
import ActivitiesManagement from "./pages/admin/ActivitiesManagement";
import GalleryManagement from "./pages/admin/GalleryManagement";
import { Authors } from "./pages/admin/Authors";
import PublicationsManagement from "./pages/admin/PublicationsManagement";
import TeamManagement from "./pages/admin/TeamManagement";
import ChaptersManagement from "./pages/admin/ChaptersManagement";
import TestimonialsManagement from "./pages/admin/TestimonialsManagement";
import MembershipManagement from "./pages/admin/MembershipManagement";
import Messages from "./pages/admin/Messages";
import UsersManagement from "./pages/admin/UsersManagement";
import Settings from "./pages/admin/Settings";
import AdminLogin from "./pages/admin/Login";
import Activity from "./pages/admin/Activity";

const queryClient = new QueryClient();

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={
        <>
          <ScrollToTop />
          <Outlet />
        </>
      }
    >
      {/* Admin auth */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="alumni" element={<InternshipsManagement />} />
        <Route path="activities" element={<ActivitiesManagement />} />
        <Route path="events" element={<Navigate to="/admin/activities" replace />} />
        <Route path="gallery" element={<GalleryManagement />} />
        <Route path="authors" element={<Authors />} />
        <Route path="publications" element={<PublicationsManagement />} />
        <Route path="team" element={<TeamManagement />} />
        <Route path="chapters" element={<ChaptersManagement />} />
        <Route path="testimonials" element={<TestimonialsManagement />} />
        <Route path="messages" element={<Messages />} />
        <Route path="membership" element={<MembershipManagement />} />
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <UsersManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="activity"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <Activity />
            </ProtectedRoute>
          }
        />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Route>,
  ),
);
const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <RouterProvider router={router} />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
