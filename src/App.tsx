import { useEffect, useLayoutEffect, useState } from "react";
import { BookingForm } from "./components/BookingForm";
import { CheckoutStep } from "./components/CheckoutStep";
import { DetailsStep } from "./components/DetailsStep";
import { ExperienceStep } from "./components/ExperienceStep";
import { Footer } from "./components/Footer";
import { Header, type TripSummary } from "./components/Header";
import { UsersIcon } from "./components/Icons";
import { brand } from "./brand";
import { useBooking } from "./hooks/useBooking";
import { mapsEnabled } from "./lib/maps";
import { formatLongDate, shortPlace } from "./lib/time";
import { SuccessPage } from "./pages/SuccessPage";

const STEPS = ["search", "experience", "pickup", "checkout"] as const;
type Step = (typeof STEPS)[number];

const FLEET = [
  {
    name: "Business Class",
    model: "Mercedes-Benz E-Class or similar",
    seats: 3,
    img: "/chauffeur/business-studio.webp",
    img640: "/chauffeur/business-studio-640.webp",
    alt: "Mercedes-Benz E-Class",
  },
  {
    name: "Electric Class",
    model: "Mercedes-Benz EQE or similar",
    seats: 3,
    img: "/chauffeur/electric-studio.webp",
    img640: "/chauffeur/electric-studio-640.webp",
    alt: "Mercedes-Benz EQE",
  },
  {
    name: "Business Van/SUV",
    model: "Mercedes-Benz V-Class or similar",
    seats: 7,
    img: "/chauffeur/van-studio.webp",
    img640: "/chauffeur/van-studio-640.webp",
    alt: "Mercedes-Benz V-Class",
  },
  {
    name: "First Class",
    model: "Mercedes-Benz S-Class or similar",
    seats: 3,
    img: "/chauffeur/first-studio.webp",
    img640: "/chauffeur/first-studio-640.webp",
    alt: "Mercedes-Benz S-Class",
  },
];

const AMENITIES = [
  {
    img: "/chauffeur/amenity-drinks.webp",
    img640: "/chauffeur/amenity-drinks-640.webp",
    title: "Refreshments on board",
    text: "Chilled drinks wait in the rear console.",
  },
  {
    img: "/chauffeur/amenity-charging.webp",
    img640: "/chauffeur/amenity-charging-640.webp",
    title: "Charged on arrival",
    text: "USB-C charging at hand for every passenger.",
  },
  {
    img: "/chauffeur/amenity-details.webp",
    img640: "/chauffeur/amenity-details-640.webp",
    title: "Quiet details",
    text: "Ambient light, leather and space to unwind.",
  },
];

function readStep(): Step {
  const value = new URLSearchParams(window.location.search).get("step");
  return STEPS.includes(value as Step) ? (value as Step) : "search";
}

export default function App() {
  const booking = useBooking();
  const success = window.location.pathname.replace(/\/$/, "") === "/chauffeur/success";
  const [stepParam, setStepParam] = useState(readStep);
  const hasTrip = booking.form.pickup.lat != null || (!mapsEnabled() && !!booking.form.pickup.address.trim());
  const step: Step = !success && stepParam !== "search" && hasTrip ? stepParam : "search";
  const experience = step === "experience";

  useEffect(() => {
    const onPop = () => setStepParam(readStep());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    window.history.scrollRestoration = experience ? "manual" : "auto";
    if (experience && !window.location.hash) window.scrollTo(0, 0);
  }, [experience]);

  useEffect(() => {
    if (success) return;
    if (booking.restored && stepParam !== "search" && step === "search") {
      window.history.replaceState({}, "", "/");
      setStepParam("search");
    }
  }, [booking.restored, stepParam, step, success]);

  const go = (next: Step) => {
    booking.setError(null);
    const url = next === "search" ? "/" : `/?step=${next}`;
    window.history.pushState({}, "", url);
    setStepParam(next);
    window.scrollTo(0, 0);
  };

  const trip: TripSummary | null =
    step === "search" || success
      ? null
      : {
          from: shortPlace(booking.form.pickup.address),
          to: booking.form.service === "hourly" ? `${booking.form.hours} hours` : shortPlace(booking.form.dropoff.address),
          date: formatLongDate(booking.when.date),
          time: booking.when.time,
          flight: booking.flightNumber,
          onEdit: () => {
            booking.setError(null);
            window.history.pushState({}, "", "/");
            setStepParam("search");
            window.scrollTo(0, 0);
          },
        };

  if (success) {
    return (
      <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
        <Header overlay={false} />
        <main className="flex-1">
          <SuccessPage />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-background font-sans text-foreground ${
        experience ? "max-lg:h-svh max-lg:min-h-[32rem]" : ""
      }`}
    >
      <Header overlay={step === "search"} trip={step !== "search"} center={trip} />
      <main className={`flex-1 ${experience ? "max-lg:flex max-lg:min-h-0 max-lg:flex-col" : ""}`}>
        {step === "search" ? (
          <HomePage
            booking={booking}
            onSearch={async () => {
              if (await booking.search()) go("experience");
            }}
          />
        ) : (
          <>
            {step === "experience" && (
              <ExperienceStep booking={booking} onSelect={() => booking.chooseClass() && go("pickup")} />
            )}
            {step === "pickup" && (
              <DetailsStep
                booking={booking}
                onNext={async () => {
                  if (await booking.checkDetails()) go("checkout");
                }}
                onStep={(next) => go(next)}
              />
            )}
            {step === "checkout" && <CheckoutStep booking={booking} onStep={(next) => go(next === "search" ? "search" : next)} />}
          </>
        )}
      </main>
      {step === "search" && <Footer />}
    </div>
  );
}

function HomePage({ booking, onSearch }: { booking: ReturnType<typeof useBooking>; onSearch: () => void }) {
  return (
    <>
        <section className="limestone relative isolate sm:flex sm:min-h-[100svh] sm:flex-col">
          <div className="limestone-scene relative flex flex-1 flex-col overflow-hidden text-balance text-center">
            <h1 className="px-4 font-bold leading-[1.08] tracking-[-0.05em]">Your private chauffeur in Amsterdam</h1>
            <p className="mx-auto hidden px-gutter font-normal text-foreground/75 sm:block">
              Schiphol Airport transfers, hourly chauffeur service and private rides across the Netherlands.
            </p>
            <picture className="relative -z-10 flex-1">
              <source
                media="(width < 640px) and ((width < 568px) or (height > 500px)) and (prefers-color-scheme: dark)"
                sizes="162.5vw"
                srcSet="/chauffeur/limestone-dusk-mobile-1200.webp 1200w, /assets/limestone-dusk-mobile-DvMrzBpJ.webp 1664w"
              />
              <source
                media="(width < 640px) and ((width < 568px) or (height > 500px))"
                sizes="162.5vw"
                srcSet="/chauffeur/limestone-day-mobile-1200.webp 1200w, /assets/limestone-day-mobile-BcR8b_7X.webp 1664w"
              />
              <source media="(prefers-color-scheme: dark)" srcSet="/assets/limestone-dusk-BE03Juf0.webp" />
              <img
                src="/assets/limestone-day-DyDnK-43.webp"
                width={3120}
                height={1664}
                alt="Black Mercedes-Benz S-Class beside a limestone wall"
                fetchPriority="high"
                className="absolute left-0 top-1/2 -translate-y-[64%] sm:left-1/2 sm:-translate-x-1/2"
              />
            </picture>
          </div>
          <BookingForm booking={booking} onSearch={onSearch} />
        </section>

        <section>
          <div className="mx-auto w-full max-w-[1320px] px-gutter py-20 text-center sm:py-28">
            <h2 className="text-balance text-4xl font-medium leading-[1.05] tracking-tightest sm:text-[3.25rem]">
              Travel well. Arrive ready.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">Every ride planned around you.</p>
            <div className="mt-12 grid gap-5 text-start md:grid-cols-2">
              <article className="rounded-xl border border-hairline bg-card p-6 sm:p-8">
                <h3 className="text-2xl font-medium tracking-tight sm:text-[2rem]">Landed? We are already there.</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  Book by flight arrival and your pickup time moves with your landing. 60 minutes of complimentary waiting
                  time from your pickup time.
                </p>
              </article>
              <article className="rounded-xl border border-hairline bg-card p-6 sm:p-8">
                <h3 className="text-2xl font-medium tracking-tight sm:text-[2rem]">Your day, your schedule.</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  Keep one chauffeur for 2 to 24 hours, with 40 km per hour included. They wait for you between every stop.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="bg-band">
          <div className="mx-auto w-full max-w-[1320px] px-gutter py-section-lg">
            <h2 className="text-balance text-center text-4xl font-medium leading-[1.05] tracking-tightest sm:text-[3.25rem]">
              Your calm between meetings.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-lg text-muted-foreground">
              Small comforts and a discreet chauffeur make the ride your own quiet time.
            </p>
            <div className="-mx-gutter mt-12 flex snap-x snap-mandatory scroll-px-gutter gap-4 overflow-x-auto px-gutter [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
              {AMENITIES.map((item) => (
                <figure key={item.title} className="relative m-0 w-[82%] shrink-0 snap-start overflow-hidden rounded-xl sm:w-auto">
                  <img
                    src={item.img}
                    srcSet={`${item.img640} 640w, ${item.img} 1200w`}
                    sizes="auto, (max-width: 639px) 82vw, 33vw"
                    alt=""
                    width={800}
                    height={800}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <figcaption className="absolute inset-x-3 bottom-3 rounded-lg border border-white/15 bg-black/45 p-4 text-start text-white backdrop-blur-md">
                    <span className="block text-lg font-medium">{item.title}</span>
                    <span className="mt-1 block text-white/80">{item.text}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="fleet" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-[1320px] px-gutter py-section-lg">
            <h2 className="text-balance text-4xl font-medium leading-[1.05] tracking-tightest sm:text-[3.25rem]">
              Explore our vehicle classes.
            </h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FLEET.map((car) => (
                <article key={car.name} className="overflow-hidden rounded-xl border border-hairline bg-white dark:bg-card">
                  <img
                    src={car.img}
                    srcSet={`${car.img640} 640w, ${car.img} 2000w`}
                    sizes="auto, (max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                    alt={car.alt}
                    width={1024}
                    height={1024}
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-white object-cover object-left"
                  />
                  <div className="p-4">
                    <h3 className="font-medium">{car.name}</h3>
                    <p className="text-sm text-muted-foreground">{car.model}</p>
                    <div className="mt-3 flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1.5">
                        <UsersIcon className="h-4 w-4" />
                        {car.seats}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div className="bg-band">
          <section className="relative">
            <div className="mx-auto w-full max-w-[1320px] px-gutter py-section pb-0 sm:pb-0">
              <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                <div>
                  <h2 className="text-balance text-4xl font-medium leading-[1.05] tracking-tightest sm:text-[3.25rem]">
                    Get the app
                  </h2>
                  <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
                    Book rides, see your driver and pay in a few taps. Scan the code or tap your app store badge to download{" "}
                    {brand.shortName}.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <div className="flex flex-wrap items-center gap-4 lg:hidden">
                      <a
                        href="#"
                        className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <img
                          src="/assets/appstore-badge.svg"
                          alt={`Download ${brand.name} on the App Store`}
                          className="h-10 w-auto"
                        />
                      </a>
                      <a
                        href="#"
                        className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <img
                          src="/assets/google-play-badge.png"
                          alt={`Get ${brand.name} on Google Play`}
                          className="-mx-[10px] h-[60px] w-auto max-w-none"
                          loading="lazy"
                        />
                      </a>
                    </div>
                    <div className="hidden items-center gap-3 lg:flex">
                      <div className="rounded-lg bg-white p-1.5">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=138x138&data=${encodeURIComponent(`https://${brand.domain}`)}`}
                          alt="Scan to download"
                          className="h-[138px] w-[138px]"
                          width={138}
                          height={138}
                        />
                      </div>
                      <span className="max-w-[5.5rem] font-mono text-xs leading-snug text-muted-foreground">Scan to download</span>
                    </div>
                  </div>
                </div>
                <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:self-end lg:justify-self-end">
                  <img
                    src="/assets/app-showcase-android.webp"
                    alt={`${brand.name} app on Android`}
                    className="hidden w-full lg:absolute lg:bottom-0 lg:end-[58%] lg:block lg:w-[88%]"
                    loading="lazy"
                  />
                  <img
                    src="/assets/app-showcase-iphone.webp"
                    alt={`${brand.name} app on iPhone`}
                    className="relative block w-full lg:block"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
    </>
  );
}
