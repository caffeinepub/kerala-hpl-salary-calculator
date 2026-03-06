import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import {
  useGetConfig,
  useIsCallerAdmin,
  useUpdateDA,
} from "@/hooks/useQueries";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

export default function AdminPage() {
  const { identity, login, clear, isLoggingIn, isInitializing } =
    useInternetIdentity();
  const isLoggedIn = !!identity;
  const principal = identity?.getPrincipal().toString() ?? "";

  const { data: config, isLoading: isConfigLoading } = useGetConfig();
  const { data: isAdmin, isLoading: isAdminLoading } = useIsCallerAdmin();

  const updateDA = useUpdateDA();

  const [daInput, setDaInput] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Pre-fill input when config loads
  useEffect(() => {
    if (config !== undefined && daInput === "") {
      setDaInput(String(config.daPercentage));
    }
  }, [config, daInput]);

  // Reset success flag after 3 seconds
  useEffect(() => {
    if (updateDA.isSuccess) {
      setSaveSuccess(true);
      const t = setTimeout(() => setSaveSuccess(false), 3000);
      return () => clearTimeout(t);
    }
  }, [updateDA.isSuccess]);

  function handleSave() {
    const value = Number.parseFloat(daInput);
    if (Number.isNaN(value) || value < 0 || value > 200) return;
    updateDA.mutate(value);
  }

  /* ─── Truncate principal ─── */
  function truncatePrincipal(p: string): string {
    if (p.length <= 16) return p;
    return `${p.slice(0, 8)}…${p.slice(-8)}`;
  }

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
      {/* Page heading */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-1"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
            <KeyRound className="w-4 h-4 text-accent-foreground" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground leading-tight">
              Admin Panel
            </h2>
            <p className="text-xs text-muted-foreground">
              Manage calculator settings
            </p>
          </div>
        </div>
      </motion.div>

      {/* Not logged in state */}
      <AnimatePresence mode="wait">
        {!isLoggedIn && (
          <motion.div
            key="login-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
          >
            <div className="bg-card card-shadow rounded-xl p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-secondary mx-auto flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-secondary-foreground" />
              </div>
              <div className="space-y-2">
                <p className="font-display font-semibold text-foreground text-lg">
                  Authentication Required
                </p>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  Sign in with your Internet Identity to access admin settings.
                </p>
              </div>

              {isInitializing ? (
                <div
                  data-ocid="admin.loading_state"
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-1"
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Initializing…
                </div>
              ) : (
                <Button
                  data-ocid="admin.login_button"
                  onClick={login}
                  disabled={isLoggingIn}
                  className="w-full sm:w-auto min-w-48 h-10 font-semibold"
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connecting…
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4 mr-2" />
                      Sign In
                    </>
                  )}
                </Button>
              )}
            </div>
          </motion.div>
        )}

        {/* Logged in state */}
        {isLoggedIn && (
          <motion.div
            key="admin-content"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="space-y-4"
          >
            {/* Identity card */}
            <div className="bg-card card-shadow rounded-xl px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground font-medium">
                    Logged in as
                  </p>
                  <p className="text-sm font-mono text-foreground truncate">
                    {truncatePrincipal(principal)}
                  </p>
                </div>
              </div>
              <Button
                data-ocid="admin.logout_button"
                variant="outline"
                size="sm"
                onClick={clear}
                className="flex-shrink-0 h-8 text-xs font-semibold border-border hover:bg-accent/50"
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                Sign Out
              </Button>
            </div>

            {/* Admin check loading */}
            {isAdminLoading && (
              <div
                data-ocid="admin.loading_state"
                className="bg-card card-shadow rounded-xl p-6 space-y-3"
              >
                <Skeleton className="h-4 w-32 rounded" />
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-10 w-24 rounded-lg" />
              </div>
            )}

            {/* Access denied */}
            {!isAdminLoading && isAdmin === false && (
              <motion.div
                data-ocid="admin.error_state"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-destructive/8 border border-destructive/25 rounded-xl p-6 flex items-start gap-3"
              >
                <ShieldAlert className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-destructive text-sm">
                    Access Denied
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Your account does not have administrator privileges. Contact
                    the system administrator to request access.
                  </p>
                </div>
              </motion.div>
            )}

            {/* Admin form */}
            {!isAdminLoading && isAdmin === true && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-card card-shadow rounded-xl p-6 space-y-5"
              >
                <div className="flex items-center gap-2 pb-1 border-b border-border">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-foreground text-sm">
                    Configuration Settings
                  </h3>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="admin-da-percent"
                      className="text-sm font-semibold text-foreground/80 tracking-wide uppercase text-[0.7rem]"
                    >
                      DA Percentage (%)
                    </Label>
                    {isConfigLoading ? (
                      <Skeleton className="h-10 w-full rounded-lg" />
                    ) : (
                      <Input
                        data-ocid="admin.da_percent.input"
                        id="admin-da-percent"
                        type="number"
                        value={daInput}
                        onChange={(e) => {
                          setDaInput(e.target.value);
                          updateDA.reset();
                          setSaveSuccess(false);
                        }}
                        className="font-mono max-w-xs"
                        min={0}
                        max={200}
                        step={0.1}
                        placeholder="e.g. 35"
                      />
                    )}
                    <p className="text-xs text-muted-foreground">
                      Current Dearness Allowance percentage applied to all
                      salary calculations. Changing this updates the value for
                      all users immediately.
                    </p>
                  </div>

                  {/* Feedback messages */}
                  <AnimatePresence>
                    {saveSuccess && (
                      <motion.div
                        data-ocid="admin.success_state"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 bg-success/10 border border-success/30 rounded-lg px-4 py-2.5 overflow-hidden"
                      >
                        <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                        <p className="text-sm font-medium text-success">
                          DA % updated successfully — all calculators will use{" "}
                          {daInput}% now.
                        </p>
                      </motion.div>
                    )}

                    {updateDA.isError && (
                      <motion.div
                        data-ocid="admin.error_state"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 bg-destructive/8 border border-destructive/25 rounded-lg px-4 py-2.5 overflow-hidden"
                      >
                        <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                        <p className="text-sm font-medium text-destructive">
                          {updateDA.error instanceof Error
                            ? updateDA.error.message
                            : "Failed to update DA %. Please try again."}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Button
                    data-ocid="admin.save_button"
                    onClick={handleSave}
                    disabled={
                      updateDA.isPending ||
                      isConfigLoading ||
                      daInput === "" ||
                      Number.isNaN(Number.parseFloat(daInput))
                    }
                    className="h-10 font-semibold min-w-28"
                  >
                    {updateDA.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
