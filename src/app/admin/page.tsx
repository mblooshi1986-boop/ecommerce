import AdminPanel from "@/components/AdminPanel";
import AuthGate from "@/components/AuthGate";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
      <AuthGate>
        <AdminPanel />
      </AuthGate>
    </div>
  );
}
