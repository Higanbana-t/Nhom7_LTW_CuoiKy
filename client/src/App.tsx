import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { HomePage } from './pages/Home/HomePage';
import { MoviesPage } from './pages/Home/MoviesPage';
import { NotFoundPage } from './pages/Home/NotFoundPage';
import { LoginPage } from './pages/Auth/LoginPage';
import { RegisterPage } from './pages/Auth/RegisterPage';
import { MovieDetailPage } from './pages/Booking/MovieDetailPage';
import { SeatSelectionPage } from './pages/Booking/SeatSelectionPage';
import { BookingConfirmPage } from './pages/Tickets/BookingConfirmPage';
import { MyTicketsPage } from './pages/Tickets/MyTicketsPage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { DashboardPage } from './pages/Admin/DashboardPage';
import { ManageMoviesPage } from './pages/Admin/ManageMoviesPage';
import { ManageRoomsPage } from './pages/Admin/ManageRoomsPage';
import { ManageShowtimesPage } from './pages/Admin/ManageShowtimesPage';
import { ManageCouponsPage } from './pages/Admin/ManageCouponsPage';
import { ManageBookingsPage } from './pages/Admin/ManageBookingsPage';

export const App = () => (
  <Provider store={store}>
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/movies/:id" element={<MovieDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/booking/confirm" element={<BookingConfirmPage />} />
                <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
                <Route path="/my-tickets" element={<MyTicketsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute requireAdmin />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="movies" element={<ManageMoviesPage />} />
                <Route path="rooms" element={<ManageRoomsPage />} />
                <Route path="showtimes" element={<ManageShowtimesPage />} />
                <Route path="coupons" element={<ManageCouponsPage />} />
                <Route path="bookings" element={<ManageBookingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </Provider>
);


export default App;
