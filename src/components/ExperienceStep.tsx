import { useEffect, useRef, useState, type ReactNode } from "react";
import type { BookingApi } from "../hooks/useBooking";
import { useLg } from "../hooks/useMedia";
import { AMENITY_GALLERY, CARD_IMAGE, INTERIOR_IMAGE, STUDIO_IMAGE, luggageOptions, seatOptions } from "../lib/assets";
import { money, VAT_RATE, type ClassId } from "../lib/classes";
import { copy } from "../lib/copy";
import {
  ArrowDownIcon,
  BatteryChargingIcon,
  CalendarCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  GlassWaterIcon,
  InfoIcon,
  LuggageIcon,
  SignpostIcon,
  UsersIcon,
} from "./Icons";
import { BookingAside, BookingLayout, MobileBar, PriceCard, PriceRow, PrimaryButton } from "./BookingChrome";

const CARD =
  "flex w-[85%] max-w-[max(15rem,calc(75svh-17.5rem))] shrink-0 flex-col snap-center rounded-2xl border-2 [--card-inset:12px] p-[calc(var(--card-inset)-2px)] sm:w-[46%] sm:max-w-none sm:snap-start lg:w-[calc((100%-2rem)/3)] 2xl:w-[calc((100%-3rem)/4)]";
const PHOTO = "aspect-[3/4] w-full rounded-[calc(var(--radius-2xl)-var(--card-inset))] max-lg:min-h-24";

export function ExperienceStep({ booking, onSelect }: { booking: BookingApi; onSelect: () => void }) {
  const desktop = useLg();
  const selected = booking.selectedClass;
  const [sheet, setSheet] = useState(false);

  const heading = (
    <>
      <h1 className="text-center text-2xl font-medium tracking-tight sm:text-3xl lg:text-start [@media(max-height:620px)]:max-lg:sr-only">
        {copy.experienceTitle}
      </h1>
      <ClassCarousel booking={booking} onOpenSelected={desktop ? undefined : () => setSheet(true)} />
    </>
  );

  if (desktop) {
    return (
      <BookingLayout
        aside={
          <BookingAside booking={booking}>
            <PriceCard booking={booking} />
            {booking.error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {booking.error}
              </p>
            )}
            <PrimaryButton className="mt-3 flex w-full" disabled={!selected} onClick={onSelect}>
              {selected ? copy.selectClass(selected.name) : ""}
            </PrimaryButton>
          </BookingAside>
        }
      >
        {heading}
        {selected ? (
          <>
            <a href="#class-details" className="mt-6 flex w-fit items-center gap-2 text-sm hover:underline">
              <ArrowDownIcon className="h-4 w-4" />
              {copy.explore(selected.name)}
            </a>
            <ClassDetails booking={booking} classId={selected.id} />
          </>
        ) : (
          <DetailsSkeleton />
        )}
      </BookingLayout>
    );
  }

  return (
    <>
      <div className={`${"mx-auto w-full max-w-[1600px] px-6 sm:px-11 lg:px-gutter"} flex min-h-0 flex-1 flex-col pb-7 pt-6 sm:pt-8 [@media(max-height:620px)]:py-3`}>
        {heading}
        {selected ? (
          <p className="mt-3 text-sm text-muted-foreground">{copy.orSimilar(selected.vehicle)}</p>
        ) : (
          <div aria-hidden="true" className="mt-3 flex h-5 items-center">
            <div className="h-3.5 w-56 animate-pulse rounded bg-accent" />
          </div>
        )}
      </div>
      <MobileBar>
        {booking.error && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {booking.error}
          </p>
        )}
        <PrimaryButton className="flex w-full" disabled={!selected} onClick={onSelect}>
          {selected ? copy.selectClass(selected.name) : ""}
        </PrimaryButton>
      </MobileBar>
      {sheet && selected && (
        <DetailsSheet
          title={selected.name}
          onClose={() => setSheet(false)}
          footer={
            <MobileBar>
              <PrimaryButton className="flex w-full" onClick={onSelect}>
                {copy.selectClass(selected.name)}
              </PrimaryButton>
            </MobileBar>
          }
        >
          <ClassDetails booking={booking} classId={selected.id} />
        </DetailsSheet>
      )}
    </>
  );
}

function ClassCarousel({ booking, onOpenSelected }: { booking: BookingApi; onOpenSelected?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const left = Math.abs(el.scrollLeft);
    setEdges({ start: left < 8, end: left + el.clientWidth >= el.scrollWidth - 8 });
  };

  useEffect(measure, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !booking.classes) return;
    const cards = [...el.children] as HTMLElement[];
    const onEnd = () => {
      if (getComputedStyle(cards[0]).scrollSnapAlign !== "center") return;
      const max = el.scrollWidth - el.clientWidth;
      const rtl = getComputedStyle(el).direction === "rtl" ? -max : 0;
      const distances = cards.map((card) => {
        const target = Math.min(Math.max(el.scrollLeft + center(card) - center(el), rtl), rtl + max);
        return Math.abs(target - el.scrollLeft);
      });
      const nearest = Math.min(...distances);
      const pressed = cards.findIndex((card) => card.getAttribute("aria-pressed") === "true");
      const index = distances[pressed] === nearest ? pressed : distances.indexOf(nearest);
      if (booking.classes?.[index]) booking.selectClass(booking.classes[index].id);
    };
    el.addEventListener("scrollend", onEnd);
    return () => el.removeEventListener("scrollend", onEnd);
  }, [booking.classes, booking.selectClass]);

  useEffect(() => {
    const el = ref.current;
    const selected = el?.querySelector(`[aria-pressed="true"]`);
    if (el && selected) el.scrollLeft += center(selected) - center(el);
  }, [booking.classes]);

  const scroll = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="relative mt-3 min-h-0 max-lg:flex max-lg:flex-col [@media(max-height:620px)]:max-lg:mt-0">
      <div
        ref={ref}
        onScroll={measure}
        className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 py-3 [scrollbar-width:none] sm:-mx-11 sm:scroll-px-11 sm:px-11 lg:-mx-2 lg:scroll-px-2 lg:px-2 [&::-webkit-scrollbar]:hidden"
      >
        {booking.classes
          ? booking.classes.map((cls) => {
              const selected = booking.selectedClass?.id === cls.id;
              return (
                <ClassCard
                  key={cls.id}
                  cls={cls}
                  selected={selected}
                  detailsHint={onOpenSelected ? selected : undefined}
                  onSelect={(node) => {
                    if (selected && onOpenSelected) return onOpenSelected();
                    booking.selectClass(cls.id);
                    node.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                  }}
                />
              );
            })
          : booking.unpricedClasses.map((cls) => (
              <ClassCard key={cls.id} cls={cls} selected={false} detailsHint={!onOpenSelected ? undefined : false} />
            ))}
      </div>
      {booking.classes && !edges.start && <CarouselButton side="start" onClick={() => scroll(-1)} />}
      {booking.classes && !edges.end && <CarouselButton side="end" onClick={() => scroll(1)} />}
    </div>
  );
}

function center(el: Element) {
  const box = el.getBoundingClientRect();
  return box.left + box.width / 2;
}

function CarouselButton({ side, onClick }: { side: "start" | "end"; onClick: () => void }) {
  const Icon = side === "start" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-label={side === "start" ? copy.prevClasses : copy.nextClasses}
      onClick={onClick}
      className={`absolute top-[38%] hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-input bg-background/90 shadow-md backdrop-blur sm:flex ${
        side === "start" ? "-start-3" : "-end-3"
      }`}
    >
      <Icon />
    </button>
  );
}

function ClassCard({
  cls,
  selected,
  detailsHint,
  onSelect,
}: {
  cls: { id: ClassId; name: string; vehicle: string; maxPassengers: number; amount?: number };
  selected: boolean;
  detailsHint?: boolean;
  onSelect?: (node: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      disabled={!onSelect}
      aria-pressed={selected}
      onClick={(e) => onSelect?.(e.currentTarget)}
      className={`${CARD} group bg-card text-start shadow-sm transition duration-200 ease-out motion-reduce:transition-none ${
        selected ? "scale-[1.05] border-primary shadow-md lg:scale-[1.03]" : "border-transparent hover:border-border"
      }`}
    >
      <div className={`${PHOTO} relative overflow-hidden bg-white`}>
        <img
          src={CARD_IMAGE[cls.id]}
          alt={copy.orSimilar(cls.vehicle)}
          width={900}
          height={1200}
          className="absolute inset-0 h-full w-full object-cover transition-transform [transition-duration:400ms] ease-in-out motion-reduce:transition-none lg:group-hover:scale-105"
        />
      </div>
      <div className="w-full px-2 pb-2 pt-4 tracking-tight">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-medium">{cls.name}</span>
          {cls.amount === undefined ? (
            <span aria-hidden="true" className="h-5 w-16 animate-pulse rounded bg-accent" />
          ) : (
            <span className="font-medium">{money(cls.amount, 0)}</span>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1.5" aria-label={copy.passengersAria(cls.maxPassengers)}>
            <UsersIcon />
            {cls.maxPassengers}
          </span>
        </div>
        {detailsHint !== undefined && (
          <span className={`mt-1.5 flex items-center gap-0.5 text-sm text-muted-foreground ${detailsHint ? "" : "invisible"}`}>
            {copy.viewDetails}
            <ChevronRightIcon />
          </span>
        )}
      </div>
    </button>
  );
}

function DetailsSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mt-6 h-5 w-56 animate-pulse rounded bg-accent" />
      <hr className="my-8 border-hairline" />
      <div className="overflow-hidden rounded-2xl border border-hairline">
        <div className="aspect-[16/9] animate-pulse bg-accent" />
        <div className="px-4 py-3">
          <div className="h-5 w-1/2 animate-pulse rounded bg-accent" />
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-xl flex-col items-center text-xl">
        <div className="flex h-[1.625em] w-full items-center">
          <div className="h-6 w-full animate-pulse rounded bg-accent" />
        </div>
        <div className="flex h-[1.625em] w-2/3 items-center">
          <div className="h-6 w-full animate-pulse rounded bg-accent" />
        </div>
      </div>
    </div>
  );
}

function ClassDetails({ booking, classId }: { booking: BookingApi; classId: ClassId }) {
  const selected = booking.classes?.find((c) => c.id === classId) ?? booking.selectedClass;
  const quote = booking.quote;
  if (!selected) return null;
  return (
    <div id="class-details" className="scroll-mt-28">
      <hr className="my-8 border-hairline" />
      <Gallery classId={classId} />
      <p className="mx-auto mt-10 max-w-xl text-balance text-center text-xl leading-relaxed text-muted-foreground">
        {copy.taglines[classId]}
      </p>
      <hr className="my-10 border-hairline" />
      <h2 className="text-xl font-medium tracking-tight sm:text-2xl">{copy.includedTitle}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
        {[
          { icon: SignpostIcon, text: copy.includedSign },
          ...(quote
            ? [
                ...(quote.freeWaitMinutes ? [{ icon: ClockIcon, text: copy.includedWait(quote.freeWaitMinutes) }] : []),
                { icon: CalendarCheckIcon, text: copy.includedCancel(quote.freeCancellationHours) },
              ]
            : []),
          { icon: BatteryChargingIcon, text: copy.includedChargers },
          { icon: LuggageIcon, text: copy.includedBags },
          { icon: GlassWaterIcon, text: copy.includedDrinks },
        ].map(({ icon: Icon, text }) => (
          <li key={text} className="flex flex-col gap-2 text-sm">
            <Icon className="h-6 w-6" strokeWidth={1.5} />
            {text}
          </li>
        ))}
      </ul>
      <hr className="my-10 border-hairline" />
      <Capacity classId={classId} passengers={selected.maxPassengers} />
      <hr className="my-10 border-hairline" />
      <div className="rounded-xl border border-hairline bg-card p-5 sm:p-6">
        <h2 className="text-xl font-medium tracking-tight">{copy.priceTitle}</h2>
        <dl className="mt-5 flex flex-col gap-3 text-sm">
          <PriceRow label={copy.fare} value={money(selected.amount - selected.vatAmount, 2)} />
          <PriceRow label={copy.vat(VAT_RATE)} value={money(selected.vatAmount, 2)} />
          <PriceRow label={copy.total} value={money(selected.amount, 2)} strong />
        </dl>
        <h3 className="mt-8 text-sm font-medium">{copy.notesTitle}</h3>
        <ul className="mt-3 flex flex-col gap-3 text-sm text-muted-foreground">
          {[copy.notesLimits, copy.notesPhotos, copy.notesWheelchair].map((note) => (
            <li key={note} className="flex gap-2.5">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
              {note}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Gallery({ classId }: { classId: ClassId }) {
  const photos: Array<{ src: string; white?: boolean; caption: string }> = [
    { src: STUDIO_IMAGE[classId], white: true, caption: copy.taglines[classId] },
    { src: INTERIOR_IMAGE[classId], caption: copy.galleryCabin },
    ...AMENITY_GALLERY.map((item) => ({ src: item.image, caption: `${item.title}. ${item.body}` })),
  ];
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [classId]);
  const photo = photos[index];
  const move = (dir: number) => setIndex((i) => (i + dir + photos.length) % photos.length);
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline">
      <div className="relative">
        <img
          src={photo.src}
          alt=""
          className={`aspect-[16/9] w-full object-cover animate-in fade-in duration-300 ${photo.white ? "bg-white object-left" : "bg-band"}`}
        />
        <button
          type="button"
          aria-label={copy.galleryPrev}
          onClick={() => move(-1)}
          className="absolute start-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-input bg-background/90"
        >
          <ChevronLeftIcon />
        </button>
        <button
          type="button"
          aria-label={copy.galleryNext}
          onClick={() => move(1)}
          className="absolute end-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-input bg-background/90"
        >
          <ChevronRightIcon />
        </button>
      </div>
      <div className="flex items-start justify-between gap-4 px-4 py-3">
        <p className="m-0 text-sm">{photo.caption}</p>
        <div className="mt-1.5 flex shrink-0 gap-1.5">
          {photos.map((item, i) => (
            <button
              key={item.src + i}
              type="button"
              aria-label={copy.galleryPhoto(i + 1)}
              onClick={() => setIndex(i)}
              className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-foreground" : "bg-foreground/30"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Capacity({ classId, passengers }: { classId: ClassId; passengers: number }) {
  const [tab, setTab] = useState<"luggage" | "seating" | "childSeats">("luggage");
  const [option, setOption] = useState(0);
  const luggage = luggageOptions(classId);
  const seats = seatOptions(classId);
  const tabs = {
    luggage: {
      label: copy.luggage,
      note: copy.luggageNote,
      options: luggage.map((item) => ({
        label:
          item.id === "carryOn" ? copy.carryOn : item.id === "standard" ? copy.standardBag : copy.extraLarge,
        body:
          item.id === "carryOn"
            ? copy.carryOnCount(item.count)
            : item.id === "standard"
              ? copy.standardCount(item.count)
              : copy.extraLargeCount(item.count),
        image: item.image,
      })),
    },
    seating: {
      label: copy.seating,
      options: [{ label: copy.upToPassengers(passengers), image: INTERIOR_IMAGE[classId], body: "" }],
    },
    childSeats: {
      label: copy.childSeats,
      note: copy.childSeatsNote,
      options: seats.map((item) => ({
        label: item.id === "baby" ? copy.babySeat : item.id === "child" ? copy.childSeat : copy.boosterSeat,
        body: item.id === "baby" ? copy.babySeatBody : item.id === "child" ? copy.childSeatBody : copy.boosterSeatBody,
        image: item.image,
      })),
    },
  };
  const current = tabs[tab];
  const chosen = current.options[Math.min(option, current.options.length - 1)];

  useEffect(() => {
    Object.values(tabs)
      .flatMap((group) => group.options.map((item) => item.image))
      .forEach((src) => {
        const img = new Image();
        img.src = src;
      });
  }, [classId]);

  return (
    <div>
      <h2 className="text-xl font-medium tracking-tight sm:text-2xl">{copy.capacityTitle}</h2>
      <div role="tablist" className="mt-4 flex gap-6 border-b border-hairline">
        {(Object.keys(tabs) as Array<keyof typeof tabs>).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setOption(0);
            }}
            className={`-mb-px border-b-2 pb-2 text-sm ${tab === key ? "border-foreground" : "border-transparent text-muted-foreground"}`}
          >
            {tabs[key].label}
          </button>
        ))}
      </div>
      {"note" in current && current.note && <p className="mt-4 text-sm text-muted-foreground">{current.note}</p>}
      <div className="mt-4 flex flex-wrap gap-2 rounded-full bg-accent p-1">
        {current.options.map((item, i) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={item === chosen}
            onClick={() => setOption(i)}
            className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-center text-sm ${item === chosen ? "bg-primary text-primary-foreground" : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <img src={chosen.image} alt="" className="mt-4 aspect-[16/9] w-full rounded-2xl bg-band object-cover" />
      {chosen.body && <p className="m-0 mt-3 text-sm text-muted-foreground">{chosen.body}</p>}
    </div>
  );
}

function DetailsSheet({
  title,
  children,
  onClose,
  footer,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer: ReactNode;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[70] lg:hidden">
      <button type="button" aria-label={copy.close} onClick={onClose} className="absolute inset-0 bg-foreground/30 animate-in fade-in" />
      <div role="dialog" aria-modal="true" aria-label={title} className="absolute inset-x-0 bottom-0 top-0 flex flex-col bg-background animate-in slide-in-from-bottom duration-300">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl font-medium tracking-tight">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
