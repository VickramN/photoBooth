import { Navigate, Route, Routes, useLocation } from "react-router";
import { RequireAuth } from "./auth/RequireAuth";
import { LoginPage } from "./pages/LoginPage";
import { MapPage } from "./pages/MapPage";
import { RegisterPage } from "./pages/RegisterPage";
import { NewAlbumPage } from "./pages/NewAlbumPage";
import { AlbumPage } from "./pages/AlbumPage";
import { AlbumModal } from "./components/AlbumModal";
import { UploadTray } from "./components/UploadTray";
import { readAlbumState } from "./albums/albumNavigation";

function App() {
  const location = useLocation();
  const { backgroundLocation } = readAlbumState(location.state);
  return (
    <>
      <Routes location={backgroundLocation ?? location}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/map" element={<MapPage />} />
          <Route path="/albums/new" element={<NewAlbumPage />} />
          <Route path="albums/:id" element={<AlbumPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>

      {backgroundLocation && (
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/albums/:id" element={<AlbumModal />} />
          </Route>
        </Routes>
      )}
      <UploadTray />
    </>
  );
}

export default App;
