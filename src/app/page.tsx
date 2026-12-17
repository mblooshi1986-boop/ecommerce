import AuthGate from "@/components/AuthGate";
import GymTracker from "@/components/GymTracker";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
      <AuthGate>
        <GymTracker />
      </AuthGate>
    </div>
  );
}
