import { Navigate } from "react-router";
import { useProfile } from "../auth/useAuth";
import { RegisterForm } from "../components/RegisterForm";

export function RegisterPage() {
  const { data: profile } = useProfile();

  if (profile) {
    return <Navigate to="/map" replace />;
  }

  return (
    <main>
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <RegisterForm />
    </main>
  );
}
