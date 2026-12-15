import { Link, useNavigate } from "react-router";
import { CreateAlbumForm } from "../components/CreateAlbumForm";

export function NewAlbumPage() {
  const navigate = useNavigate();

  return (
    <main className="page-center">
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">New album</h1>
          <Link to="/map" className="link text-sm">
            Back to map
          </Link>
        </div>
        <CreateAlbumForm
          initialLocation={null}
          onCreated={() => navigate("/map")}
        />
      </div>
    </main>
  );
}
