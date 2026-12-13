import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import crest from "@/site/assets/crest.webp";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { signInWithPassword } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";

const AdminLogin = () => {
  const [visible, show] = useState(false),
    [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshProfile } = useAuth();
  const { toast } = useToast();

  const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unexpected error");

  const from = (location.state as { from?: string })?.from ?? "/admin";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setIsLoading(true);
    try {
      const signedIn = await signInWithPassword(email.trim(), password);
      if (!signedIn) throw Error("Could not start a session. Please try again.");
      await refreshProfile(signedIn.user.id);
      toast({ title: "Signed in", description: "Welcome back to the admin panel." });
      navigate(from, { replace: true });
    } catch (error: unknown) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="portal">
      <section className="front">
        <a href="/" className="flex items-center gap-3 font-bold text-2xl">
          <img width="58" height="58" className="rounded-full bg-white p-0.5" src={crest} alt="" />
          HEAL Pakistan
        </a>
        <div>
          <div className="goldrule" />{" "}
          <h1>
            Reach the
            <br />
            <em>Unreached.</em>
          </h1>
        </div>
      </section>
      <section className="signin">
        <a href="/" className="flex items-center gap-2 self-end font-bold hover:underline">
          Visit website <ArrowUpRight size={17} />
        </a>
        <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto py-10 space-y-5">
          <div className="eyebrow flex items-center gap-2">
            <LockKeyhole size={15} /> Staff portal
          </div>
          <h2 className="text-5xl font-bold tracking-tight">Welcome back</h2>
          <p className="text-muted-foreground pb-3">Sign in to your HEAL Pakistan workspace.</p>
          <label className="block" htmlFor="email">
            Email address
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <div>
            <label htmlFor="pass">Password</label>
            <div className="relative">
              <Input
                id="pass"
                className="pr-12"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                className="absolute right-0 inset-y-0 px-4"
                type="button"
                onClick={() => show(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
          {message && (
            <p role="alert" className="text-destructive">
              {message}
            </p>
          )}
          <Button className="w-full h-12 text-base justify-between px-5" disabled={isLoading}>
            {isLoading ? "Signing in…" : "Sign in"}
            <ArrowRight />
          </Button>
        </form>
        <p className="text-sm text-muted-foreground text-center">
          Need access? Contact your HEAL Pakistan administrator.
        </p>
      </section>
    </main>
  );
};
export default AdminLogin;
