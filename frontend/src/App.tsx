import { Navigate, Route, Routes } from "react-router";
import { RequireAuth } from "./auth/RequireAuth";
import { LoginPage } from "./pages/LoginPage";
import { MapPage } from "./pages/MapPage";
import { RegisterPage } from "./pages/RegisterPage";
import { NewAlbumPage } from "./pages/NewAlbumPage";
import { UploadTray } from "./components/UploadTray";

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/map" element={<MapPage />} />
          <Route path="/albums/new" element={<NewAlbumPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>
      <UploadTray />
    </>
  );
}

export default App;
