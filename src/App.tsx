import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import Index from "./pages/Index";
import About from "./pages/About";
import Activities from "./pages/Activities";
import ActivityDetail from "./pages/ActivityDetail";
import ChapterDetail from "./pages/ChapterDetail";
import Alumni from "./pages/Alumni";
import Publications from "./pages/Publications";
import PublicationDetail from "./pages/PublicationDetail";
import Collaborators from "./pages/Collaborators";
import Testimonials from "./pages/Testimonials";
import Team from "./pages/Team";
import Join from "./pages/Join";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminLayout from "./components/admin/AdminLayout";
import ProtectedRoute from "./components/admin/ProtectedRoute";
import Dashboard from "./pages/admin/Dashboard";
import AlumniManagement from "./pages/admin/AlumniManagement";
import ActivitiesManagement from "./pages/admin/ActivitiesManagement";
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

const LegacyEventToActivityRedirect = () => {
  const { slug } = useParams();
  return <Navigate to={slug ? `/activities/${slug}` : "/activities"} replace />;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/programs" element={<Navigate to="/" replace />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/activities/:slug" element={<ActivityDetail />} />
          <Route path="/events" element={<Navigate to="/activities" replace />} />
          <Route path="/events/:slug" element={<LegacyEventToActivityRedirect />} />
          <Route path="/chapters/:slug" element={<ChapterDetail />} />
          <Route path="/alumni" element={<Alumni />} />
          <Route path="/publications" element={<Publications />} />
          <Route path="/publications/:publicationId" element={<PublicationDetail />} />
          <Route path="/collaborators" element={<Collaborators />} />
          <Route path="/testimonials" element={<Testimonials />} />
          <Route path="/team" element={<Team />} />
          <Route path="/join" element={<Join />} />
          <Route path="/contact" element={<Contact />} />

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
            <Route path="alumni" element={<AlumniManagement />} />
            <Route path="activities" element={<ActivitiesManagement />} />
            <Route path="events" element={<Navigate to="/admin/activities" replace />} />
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
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
