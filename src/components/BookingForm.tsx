import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  ClockIcon,
  HourglassIcon,
  MapPinIcon,
  NavigationIcon,
} from "./Icons";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIMES = Array.from({ length: 24 * 6 }, (_, i) => {
  const h = String(Math.floor(i / 6)).padStart(2, "0");
  const m = String((i % 6) * 10).padStart(2, "0");
  return `${h}:${m}`;
});

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function BookingForm() {
  const [service, setService] = useState<"one-way" | "hourly">("one-way");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [hours, setHours] = useState("2");
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const today = useMemo(() => startOfDay(new Date()), []);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const dateRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!dateRef.current?.contains(e.target as Node)) setDateOpen(false);
      if (!timeRef.current?.contains(e.target as Node)) setTimeOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const startWeekday = (first.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells: Array<number | null> = Array.from({ length: startWeekday }, () => null);
    for (let d = 1; d <= count; d++) cells.push(d);
    return cells;
  }, [month]);

  const canPrev = month > new Date(today.getFullYear(), today.getMonth(), 1);

  const locate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(() => {
      setPickup("Current location");
    });
  };

  return (
    <div className="booking-panel relative mx-auto w-full max-w-[1320px] px-gutter sm:pb-[clamp(20px,4svh,40px)] lg:pb-[clamp(28px,5.8svh,76px)]">
      <div className="flex justify-center max-lg:hidden">
        <div className="relative">
          <ServiceToggle service={service} onChange={setService} desktop />
        </div>
      </div>

      <form
        className="relative mt-4 rounded-[28px] bg-card p-3 text-foreground shadow-[0_6px_32px_rgb(35_26_15/0.07)] dark:bg-secondary lg:mt-5 lg:p-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="mb-1 flex justify-center lg:hidden">
          <div className="relative w-full">
            <ServiceToggle service={service} onChange={setService} />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center">
          <div className="search-field search-pickup lg:flex-[1.3]">
            <CircleDotIcon />
            <div className="group/place relative [&_label]:!translate-y-0 [&_label]:!text-[13px] [&_label]:!font-sans [&_label]:!font-semibold [&_label]:!text-foreground">
              <div className="relative flex items-center">
                <div className="relative min-w-0 flex-1">
                  <input
                    type="text"
                    className="peer flex h-[22px] w-full rounded-none border-0 border-input bg-transparent p-0 font-sans text-base leading-[22px] shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-base"
                    autoComplete="off"
                    id="chauffeur-pickup"
                    placeholder="Pickup address"
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                  />
                  <label
                    className="pointer-events-none absolute start-3 top-1/2 z-10 origin-left -translate-y-1/2 font-mono text-xs font-medium text-muted-foreground transition-all peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-foreground peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 rtl:origin-right"
                    htmlFor="chauffeur-pickup"
                  >
                    Pickup address
                  </label>
                </div>
                <button
                  type="button"
                  className="search-locate grid size-10 shrink-0 items-center justify-items-end text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none disabled:cursor-default"
                  aria-label="Use my current location"
                  title="Use my current location"
                  onClick={locate}
                >
                  <NavigationIcon className="lucide lucide-navigation h-4 w-4 translate-y-px" />
                </button>
              </div>
            </div>
          </div>

          <span aria-hidden="true" className="mx-2 shrink-0 border-t border-hairline dark:border-border lg:mx-0 lg:h-12 lg:border-s lg:border-t-0" />

          {service === "one-way" ? (
            <div className="search-field lg:flex-[1.3]">
              <MapPinIcon />
              <div className="group/place relative [&_label]:!translate-y-0 [&_label]:!text-[13px] [&_label]:!font-sans [&_label]:!font-semibold [&_label]:!text-foreground">
                <div className="relative flex items-center">
                  <div className="relative min-w-0 flex-1">
                    <input
                      type="text"
                      className="peer flex h-[22px] w-full rounded-none border-0 border-input bg-transparent p-0 font-sans text-base leading-[22px] shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-base"
                      autoComplete="off"
                      id="chauffeur-dropoff"
                      placeholder="Destination"
                      value={dropoff}
                      onChange={(e) => setDropoff(e.target.value)}
                    />
                    <label
                      className="pointer-events-none absolute start-3 top-1/2 z-10 origin-left -translate-y-1/2 font-mono text-xs font-medium text-muted-foreground transition-all peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-foreground peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 rtl:origin-right"
                      htmlFor="chauffeur-dropoff"
                    >
                      Destination
                    </label>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="search-field lg:flex-[1.3]">
              <HourglassIcon />
              <div className="relative">
                <label htmlFor="chauffeur-hours" className="block text-[13px] font-semibold">
                  Duration
                </label>
                <div>
                  <div className="relative">
                    <select
                      id="chauffeur-hours"
                      className="h-[22px] w-full appearance-none truncate bg-transparent pe-6 text-base leading-[22px] outline-none"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                    >
                      {Array.from({ length: 23 }, (_, i) => i + 2).map((h) => (
                        <option key={h} value={h}>
                          {h} hours · {h * 40} km included
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute end-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>
          )}

          <span aria-hidden="true" className="mx-2 shrink-0 border-t border-hairline dark:border-border lg:mx-0 lg:h-12 lg:border-s lg:border-t-0" />

          <div className="search-schedule grid grid-cols-[1fr_auto_1fr] lg:contents">
            <div className="search-field lg:flex-1" ref={dateRef}>
              <CalendarDaysIcon />
              <div className="relative">
                <label htmlFor="chauffeur-date" className="block text-[13px] font-semibold">
                  Date
                </label>
                <div>
                  <div className="relative">
                    <button
                      id="chauffeur-date"
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={dateOpen}
                      className={`block h-[22px] w-full truncate bg-transparent text-start text-base leading-[22px] !shadow-none !outline-none !ring-0 ${date ? "text-foreground" : "text-muted-foreground"}`}
                      onClick={() => {
                        setDateOpen((v) => !v);
                        setTimeOpen(false);
                      }}
                    >
                      {date ? formatDate(date) : "Date"}
                    </button>
                    {dateOpen && (
                      <div
                        role="dialog"
                        className="absolute -start-10 top-[calc(100%+14px)] z-50 w-[19rem] max-w-[calc(100vw-4rem)] rounded-xl border border-border bg-popover p-3 text-foreground shadow-lg sm:start-0"
                      >
                        <div className="flex items-center justify-between pb-2">
                          <button
                            type="button"
                            tabIndex={-1}
                            disabled={!canPrev}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-border disabled:opacity-30"
                            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                          >
                            <ChevronLeftIcon className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-medium capitalize">
                            {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
                          </span>
                          <button
                            type="button"
                            tabIndex={-1}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-border"
                            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                          >
                            <ChevronRightIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-7 border-t border-border pt-2 text-center text-xs text-muted-foreground">
                          {WEEKDAYS.map((d) => (
                            <span key={d} className="py-1.5">
                              {d}
                            </span>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 text-center text-sm">
                          {days.map((day, i) => {
                            if (!day) return <span key={`e-${i}`} />;
                            const current = new Date(month.getFullYear(), month.getMonth(), day);
                            const disabled = current < today;
                            const selected = date && startOfDay(date).getTime() === current.getTime();
                            return (
                              <button
                                key={day}
                                type="button"
                                tabIndex={-1}
                                disabled={disabled}
                                className={`mx-auto flex h-9 w-full max-w-9 items-center justify-center rounded-full transition-colors hover:bg-accent disabled:text-muted-foreground/50 disabled:line-through disabled:hover:bg-transparent ${selected ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}
                                onClick={() => {
                                  setDate(current);
                                  setDateOpen(false);
                                }}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <span aria-hidden="true" className="my-auto h-11 shrink-0 border-s border-hairline dark:border-border lg:h-12" />

            <div className="search-field lg:flex-1" ref={timeRef}>
              <ClockIcon />
              <div className="relative">
                <label htmlFor="chauffeur-pickupTime" className="block text-[13px] font-semibold">
                  Time
                </label>
                <div>
                  <div className="relative">
                    <button
                      id="chauffeur-pickupTime"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={timeOpen}
                      className={`flex h-[22px] w-full items-center justify-between gap-2 bg-transparent text-start text-base leading-[22px] !shadow-none !outline-none !ring-0 ${time ? "text-foreground" : "text-muted-foreground"}`}
                      onClick={() => {
                        setTimeOpen((v) => !v);
                        setDateOpen(false);
                      }}
                    >
                      <span className="truncate">{time ?? "Time"}</span>
                    </button>
                    {timeOpen && (
                      <div className="absolute end-0 top-[calc(100%+14px)] z-50 flex max-h-72 w-full min-w-[9rem] flex-col rounded-xl border border-border bg-popover p-1.5 text-foreground shadow-lg">
                        <ul role="listbox" className="relative min-h-0 overflow-y-auto overscroll-contain">
                          {TIMES.map((t) => (
                            <li key={t} role="option" aria-selected={time === t} data-time={t}>
                              <button
                                type="button"
                                tabIndex={-1}
                                className={`w-full rounded-lg px-3 py-2 text-start font-mono text-sm transition-colors hover:bg-accent ${time === t ? "bg-accent" : ""}`}
                                onClick={() => {
                                  setTime(t);
                                  setTimeOpen(false);
                                }}
                              >
                                {t}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button
            className="mt-2 inline-flex h-[52px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 font-sans text-[15px] font-semibold leading-none text-primary-foreground transition-[color,background-color,border-color,transform] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 lg:mt-0 lg:h-[62px] lg:rounded-md lg:px-7 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0"
            type="submit"
          >
            <span>View options</span>
            <ArrowRightIcon />
          </button>
        </div>
      </form>
    </div>
  );
}

function ServiceToggle({
  service,
  onChange,
  desktop = false,
}: {
  service: "one-way" | "hourly";
  onChange: (v: "one-way" | "hourly") => void;
  desktop?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Service"
      className={`flex rounded-full p-1 ${desktop ? "border border-card/70 bg-card/70 shadow-sm dark:border-secondary dark:bg-secondary" : "bg-muted dark:bg-background/50"}`}
    >
      <button
        type="button"
        role="radio"
        aria-checked={service === "one-way"}
        className={`min-w-[6.75rem] flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors lg:min-w-[7.5rem] lg:py-2.5 lg:text-[15px] ${
          service === "one-way"
            ? "bg-primary text-primary-foreground shadow-sm"
            : desktop
              ? "hover:bg-card dark:hover:bg-border"
              : "text-muted-foreground hover:text-foreground"
        }`}
        onClick={() => onChange("one-way")}
      >
        One way
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={service === "hourly"}
        className={`min-w-[6.75rem] flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors lg:min-w-[7.5rem] lg:py-2.5 lg:text-[15px] ${
          service === "hourly"
            ? "bg-primary text-primary-foreground shadow-sm"
            : desktop
              ? "hover:bg-card dark:hover:bg-border"
              : "text-muted-foreground hover:text-foreground"
        }`}
        onClick={() => onChange("hourly")}
      >
        By the hour
      </button>
    </div>
  );
}
