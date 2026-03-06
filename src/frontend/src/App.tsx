import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Calculator,
  ChevronDown,
  IndianRupee,
  Info,
  KeyRound,
  TrendingDown,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import AdminPage from "./AdminPage";
import { useGetConfig } from "./hooks/useQueries";

/* ─── Types ─── */
type HRAClass = "A" | "B" | "C" | "D";
type Page = "calculator" | "admin";

interface CalculationResult {
  fullSalary: number;
  adjustedSalary: number;
  reduction: number;
  calcHRA: number;
  dutyPayDA: number;
  hplPayDA: number;
  fullAllowances: number;
}

/* ─── Helpers ─── */
function getDaysInCurrentMonth(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function formatINR(n: number): string {
  return n.toLocaleString("en-IN");
}

const HRA_CONFIG: Record<
  HRAClass,
  { percent: number; min: number; max: number; label: string }
> = {
  A: { percent: 10, min: 2300, max: 10000, label: "Class A (10%)" },
  B: { percent: 8, min: 2000, max: 8000, label: "Class B (8%)" },
  C: { percent: 6, min: 1500, max: 6000, label: "Class C (6%)" },
  D: { percent: 4, min: 1200, max: 4000, label: "Class D (4%)" },
};

function calculate(
  basic: number,
  daPercent: number,
  hraClass: HRAClass,
  otherAllow: number,
  monthDays: number,
  hplDays: number,
): CalculationResult {
  const {
    percent: hraPercent,
    min: hraMin,
    max: hraMax,
  } = HRA_CONFIG[hraClass];

  let calcHRA = basic * (hraPercent / 100);
  calcHRA = Math.max(hraMin, Math.min(hraMax, calcHRA));

  const fullDutyMonthly = basic + (basic * daPercent) / 100;

  let hplMonthly: number;
  if (basic <= 50200) {
    hplMonthly = basic / 2 + (basic * daPercent) / 100;
    const min65 = 0.65 * fullDutyMonthly;
    if (hplMonthly < min65) hplMonthly = min65;
  } else {
    const halfBasic = basic / 2;
    hplMonthly = halfBasic + (halfBasic * daPercent) / 100;
  }

  const dutyDays = monthDays - hplDays;
  const dutyPayDAExact = (fullDutyMonthly * dutyDays) / monthDays;
  const hplPayDAExact = (hplMonthly * hplDays) / monthDays;
  const totalPayDA = Math.round(dutyPayDAExact + hplPayDAExact);
  let dutyPayDA = Math.round(dutyPayDAExact);
  let hplPayDA = Math.round(hplPayDAExact);
  if (dutyPayDA + hplPayDA !== totalPayDA) {
    hplPayDA = totalPayDA - dutyPayDA;
  }

  const fullAllowances = Math.round(calcHRA + otherAllow);
  const fullSalary = Math.round(fullDutyMonthly + calcHRA + otherAllow);
  const adjustedSalary = totalPayDA + fullAllowances;
  const reduction = fullSalary - adjustedSalary;

  return {
    fullSalary,
    adjustedSalary,
    reduction,
    calcHRA: Math.round(calcHRA),
    dutyPayDA,
    hplPayDA,
    fullAllowances,
  };
}

/* ─── Sub-components ─── */
function FieldGroup({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold text-foreground/80 tracking-wide uppercase text-[0.7rem]">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ResultRow({
  label,
  value,
  prominent,
}: {
  label: string;
  value: number;
  prominent?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 ${prominent ? "py-1" : ""}`}
    >
      <span
        className={`${prominent ? "text-base font-semibold text-foreground" : "text-sm text-muted-foreground"}`}
      >
        {label}
      </span>
      <span
        className={`font-mono tabular-nums ${prominent ? "text-lg font-bold text-foreground" : "text-sm font-medium text-foreground"}`}
      >
        ₹{formatINR(value)}
      </span>
    </div>
  );
}

/* ─── Main App ─── */
export default function App() {
  const [page, setPage] = useState<Page>("calculator");

  /* ─── Calculator state ─── */
  const [basicPay, setBasicPay] = useState("");
  const [hraClass, setHraClass] = useState<HRAClass>("A");
  const [daPercent, setDaPercent] = useState("35");
  const [otherAllowances, setOtherAllowances] = useState("0");
  const [monthDays, setMonthDays] = useState("");
  const [hplDays, setHplDays] = useState("0");
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState("");
  const [hasCalculated, setHasCalculated] = useState(false);

  /* ─── Load DA % from backend ─── */
  const { data: config, isLoading: isConfigLoading } = useGetConfig();

  useEffect(() => {
    setMonthDays(String(getDaysInCurrentMonth()));
  }, []);

  // Sync DA% from server config when it loads
  useEffect(() => {
    if (config !== undefined) {
      setDaPercent(String(config.daPercentage));
    }
  }, [config]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const basic = Number.parseFloat(basicPay);
    const da = Number.parseFloat(daPercent);
    const other = Number.parseFloat(otherAllowances) || 0;
    const mDays = Number.parseInt(monthDays);
    const hDays = Number.parseInt(hplDays) || 0;

    if (!basic || basic <= 0) {
      setError("Please enter a valid Basic Pay.");
      return;
    }
    if (hDays > mDays) {
      setError("HPL days cannot exceed total days in the month.");
      return;
    }

    const res = calculate(basic, da, hraClass, other, mDays, hDays);
    setResult(res);
    setHasCalculated(true);

    // Scroll to result on mobile
    setTimeout(() => {
      document
        .getElementById("result-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  }

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Calculator className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-semibold text-foreground text-base leading-tight">
              HPL Salary Calculator
            </h1>
            <p className="text-xs text-muted-foreground">
              Kerala Government · 11th Pay Revision
            </p>
          </div>

          {/* Nav */}
          <nav className="flex items-center gap-1">
            {page === "admin" ? (
              <Button
                data-ocid="nav.calculator_link"
                variant="ghost"
                size="sm"
                onClick={() => setPage("calculator")}
                className="h-8 text-xs font-semibold gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <Calculator className="w-3.5 h-3.5" />
                Calculator
              </Button>
            ) : (
              <Button
                data-ocid="nav.admin_link"
                variant="ghost"
                size="sm"
                onClick={() => setPage("admin")}
                className="h-8 text-xs font-semibold gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Admin
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Page Content */}
      <AnimatePresence mode="wait">
        {page === "calculator" ? (
          <motion.main
            key="calculator"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.25 }}
            className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6"
          >
            {/* Hero text */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-1"
            >
              <h2 className="font-display text-3xl font-bold text-foreground leading-tight">
                Half Pay Leave
                <br />
                <span className="text-primary">Salary Estimate</span>
              </h2>
              <p className="text-sm text-muted-foreground max-w-md">
                Calculate your adjusted monthly salary during HPL periods per
                Kerala Pay Revision rules.
              </p>
            </motion.div>

            {/* Input Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="bg-card card-shadow rounded-xl p-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Row 1: Basic Pay + HRA Class */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FieldGroup
                      label="Basic Pay"
                      hint="Your current basic pay from pay slip"
                    >
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input
                          data-ocid="calculator.basic_pay.input"
                          id="basicPay"
                          type="number"
                          placeholder="e.g. 48000"
                          value={basicPay}
                          onChange={(e) => setBasicPay(e.target.value)}
                          className="pl-8 font-mono"
                          required
                          min={1}
                        />
                      </div>
                    </FieldGroup>

                    <FieldGroup
                      label="HRA Class"
                      hint="Your city/town classification"
                    >
                      <Select
                        value={hraClass}
                        onValueChange={(v) => setHraClass(v as HRAClass)}
                      >
                        <SelectTrigger
                          data-ocid="calculator.hra_class.select"
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(HRA_CONFIG) as HRAClass[]).map(
                            (cls) => (
                              <SelectItem key={cls} value={cls}>
                                {HRA_CONFIG[cls].label}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    </FieldGroup>
                  </div>

                  {/* Row 2: DA % + Other Allowances */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FieldGroup
                      label="DA %"
                      hint={
                        isConfigLoading
                          ? "Loading from server…"
                          : "Loaded from server"
                      }
                    >
                      <div className="relative">
                        {isConfigLoading ? (
                          <Skeleton className="h-10 w-full rounded-lg" />
                        ) : (
                          <Input
                            data-ocid="calculator.da_percent.input"
                            id="daPercent"
                            type="number"
                            value={daPercent}
                            onChange={(e) => setDaPercent(e.target.value)}
                            className="font-mono"
                            min={0}
                            max={200}
                            step={0.1}
                          />
                        )}
                      </div>
                    </FieldGroup>

                    <FieldGroup
                      label="Other Allowances"
                      hint="Special pay, NPA, etc. (optional)"
                    >
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input
                          data-ocid="calculator.other_allowances.input"
                          id="otherAllowances"
                          type="number"
                          value={otherAllowances}
                          onChange={(e) => setOtherAllowances(e.target.value)}
                          className="pl-8 font-mono"
                          min={0}
                        />
                      </div>
                    </FieldGroup>
                  </div>

                  {/* Row 3: Days in Month + HPL Days */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FieldGroup
                      label="Days in Month"
                      hint="Total days in the leave month"
                    >
                      <Input
                        data-ocid="calculator.month_days.input"
                        id="monthDays"
                        type="number"
                        value={monthDays}
                        onChange={(e) => setMonthDays(e.target.value)}
                        className="font-mono"
                        min={28}
                        max={31}
                      />
                    </FieldGroup>

                    <FieldGroup
                      label="HPL Days"
                      hint="Number of Half Pay Leave days"
                    >
                      <Input
                        data-ocid="calculator.hpl_days.input"
                        id="hplDays"
                        type="number"
                        value={hplDays}
                        onChange={(e) => setHplDays(e.target.value)}
                        className="font-mono"
                        min={0}
                        max={31}
                      />
                    </FieldGroup>
                  </div>

                  {/* Error state */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        data-ocid="calculator.error_state"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-start gap-2.5 bg-destructive/8 border border-destructive/25 rounded-lg px-4 py-3 overflow-hidden"
                      >
                        <Info className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-destructive font-medium">
                          {error}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Button
                    data-ocid="calculator.submit_button"
                    type="submit"
                    className="w-full h-11 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-colors"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Calculate Salary
                    <ChevronDown className="w-4 h-4 ml-2 opacity-60" />
                  </Button>
                </form>
              </div>
            </motion.div>

            {/* Results */}
            <AnimatePresence>
              {hasCalculated && result && (
                <motion.div
                  id="result-section"
                  data-ocid="calculator.result.section"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 24 }}
                  transition={{
                    duration: 0.45,
                    ease: [0.25, 0.46, 0.45, 0.94],
                  }}
                >
                  <div className="bg-card result-shadow rounded-xl overflow-hidden">
                    {/* Result header banner */}
                    <div className="bg-primary px-6 py-4">
                      <p className="text-primary-foreground/70 text-xs font-semibold uppercase tracking-widest mb-1">
                        Calculation Result
                      </p>
                      <div
                        data-ocid="calculator.success_state"
                        className="flex items-baseline gap-3 flex-wrap"
                      >
                        <span className="text-primary-foreground/80 text-sm font-medium">
                          Adjusted Salary with HPL
                        </span>
                        <span className="font-display font-bold text-3xl text-primary-foreground tracking-tight font-mono">
                          ₹{formatINR(result.adjustedSalary)}
                        </span>
                      </div>
                    </div>

                    <div className="px-6 py-5 space-y-4">
                      {/* Summary rows */}
                      <div className="space-y-3">
                        <ResultRow
                          label="Full Monthly Salary (no HPL)"
                          value={result.fullSalary}
                          prominent
                        />

                        {result.reduction > 0 && (
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                              <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                              Salary Reduction
                            </span>
                            <span className="font-mono tabular-nums text-sm font-semibold text-destructive">
                              −₹{formatINR(result.reduction)}
                            </span>
                          </div>
                        )}
                      </div>

                      <Separator />

                      {/* Breakdown */}
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                          Breakdown
                        </p>
                        <div className="bg-muted/60 rounded-lg px-4 py-4 space-y-2.5">
                          <ResultRow
                            label="House Rent Allowance (HRA)"
                            value={result.calcHRA}
                          />
                          <ResultRow
                            label="Duty Days Pay + DA"
                            value={result.dutyPayDA}
                          />
                          <ResultRow
                            label="HPL Days Pay + DA"
                            value={result.hplPayDA}
                          />
                          <ResultRow
                            label="Total Allowances"
                            value={result.fullAllowances}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Disclaimer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex items-start gap-2.5 bg-muted/50 rounded-lg px-4 py-3"
            >
              <Info className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Estimate based on Kerala 11th Pay Revision rules. Figures
                rounded to nearest rupee. For official pay bill, refer SPARK
                system.
              </p>
            </motion.div>
          </motion.main>
        ) : (
          <motion.div
            key="admin"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col"
          >
            <AdminPage />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-border mt-8">
        <div className="max-w-2xl mx-auto px-4 py-4 text-center">
          <p className="text-xs text-muted-foreground">
            © {currentYear}. Built with{" "}
            <span className="text-destructive">♥</span> using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(
                typeof window !== "undefined" ? window.location.hostname : "",
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
