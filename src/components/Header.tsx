import { useEffect, useRef, useState } from "react";
import { brand } from "../brand";
import {
  CheckIcon,
  CloseIcon,
  FlagAR,
  FlagDE,
  FlagEN,
  FlagES,
  FlagFR,
  FlagIT,
  FlagNL,
  FlagTR,
  GlobeIcon,
  MenuIcon,
  MessageCircleMoreIcon,
  MessageSquareIcon,
  PhoneIcon,
  UserIcon,
  WhatsAppIcon,
} from "./Icons";
import { LogoLink } from "./Logo";

const NAV = [
  { href: "/tours", label: "Tours" },
  { href: "/group-travel", label: "Group travel" },
  { href: "/guides", label: "Guides" },
  { href: "/faq", label: "FAQ" },
  { href: "/about-us", label: "About us" },
];

const LANGS = [
  { code: "en", label: "English", Flag: FlagEN },
  { code: "nl", label: "Nederlands", Flag: FlagNL },
  { code: "de", label: "Deutsch", Flag: FlagDE },
  { code: "fr", label: "Français", Flag: FlagFR },
  { code: "it", label: "Italiano", Flag: FlagIT },
  { code: "es", label: "Español", Flag: FlagES },
  { code: "tr", label: "Türkçe", Flag: FlagTR },
  { code: "ar", label: "العربية", Flag: FlagAR },
];

const btnOutline =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans font-medium transition-[color,background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border bg-transparent hover:border-foreground/30";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const langRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      setIsDesktop(mq.matches);
      if (mq.matches) setMenuOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!langRef.current?.contains(e.target as Node)) setLangOpen(false);
      if (!contactRef.current?.contains(e.target as Node)) setContactOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen && !isDesktop ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen, isDesktop]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solidHeader = scrolled || (menuOpen && !isDesktop);

  return (
    <div className="fixed inset-x-0 top-0 z-50">
      <header
        className={`sticky top-0 z-50 h-[76px] shrink-0 border-b ${
          solidHeader ? "border-hairline bg-background" : "border-transparent"
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-3 px-gutter text-[15px] font-medium">
          <div className="flex min-w-0 flex-1 items-center">
            {!isDesktop && (
              <div className="flex shrink-0 items-center lg:relative">
                <button
                  type="button"
                  className="-mx-2 grid size-11 place-items-center rounded-full hover:bg-primary/5 aria-expanded:bg-primary/5"
                  aria-label="Menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  {menuOpen ? <CloseIcon /> : <MenuIcon />}
                </button>
              </div>
            )}
            {isDesktop && (
              <nav className="flex w-max items-center gap-4 pe-3 xl:gap-6">
                {NAV.map((item) => (
                  <a key={item.href} className="py-3 hover:text-muted-foreground" href={item.href}>
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
          </div>

          <LogoLink />

          <div className="flex min-w-0 flex-1 justify-end">
            <div className="flex w-max shrink-0 items-center gap-4 ps-3 xl:gap-5">
              {isDesktop && (
                <div className="flex items-center gap-4 xl:gap-5">
                  <div className="relative" ref={langRef}>
                    <button
                      className={`${btnOutline} h-11 border-primary/30 px-4 text-[15px] hover:bg-primary/5`}
                      type="button"
                      aria-label="Language: English"
                      aria-haspopup="menu"
                      aria-expanded={langOpen}
                      onClick={() => {
                        setLangOpen((v) => !v);
                        setContactOpen(false);
                      }}
                    >
                      <GlobeIcon />
                      <span>EN</span>
                    </button>
                    {langOpen && (
                      <div
                        role="menu"
                        aria-label="Language"
                        className="absolute end-0 top-full z-[4000] mt-2 w-48 rounded-md border bg-popover p-1.5 text-popover-foreground shadow-md"
                      >
                        {LANGS.map(({ code, label, Flag }) => (
                          <a
                            key={code}
                            role="menuitem"
                            href={code === "en" ? "/" : `/${code}/`}
                            hrefLang={code}
                            lang={code}
                            aria-current={code === "en" ? "true" : undefined}
                            className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent hover:text-accent-foreground ${code === "en" ? "font-medium" : ""}`}
                          >
                            <Flag />
                            <span className="flex-1">{label}</span>
                            {code === "en" && <CheckIcon className="lucide lucide-check text-primary" />}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <a
                    aria-label="Account"
                    className="inline-flex size-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-primary/30 bg-transparent font-sans text-sm font-medium transition-[color,background-color,border-color,transform] hover:border-foreground/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:pointer-events-none"
                    href="/bookings"
                  >
                    <UserIcon />
                  </a>
                </div>
              )}

              <div className="relative" ref={contactRef}>
                <button
                  type="button"
                  className={`${btnOutline} header-contact h-11 w-full border-primary/30 px-5 text-[15px] hover:bg-primary/5 aria-expanded:bg-primary/5`}
                  aria-label="Contact"
                  aria-haspopup="menu"
                  aria-expanded={contactOpen}
                  onClick={() => {
                    setContactOpen((v) => !v);
                    setLangOpen(false);
                  }}
                >
                  <MessageCircleMoreIcon />
                  <span className="header-contact-label">Contact</span>
                </button>
                {contactOpen && (
                  <div
                    role="menu"
                    className="absolute end-0 top-full z-[4000] mt-1 w-56 rounded-md border bg-popover p-1.5 text-popover-foreground shadow-md"
                  >
                    <a
                      role="menuitem"
                      href={`sms:${brand.phoneTel}`}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <MessageSquareIcon className="lucide lucide-message-square text-muted-foreground" />
                      Text message
                    </a>
                    <a
                      role="menuitem"
                      href={`https://wa.me/${brand.phoneTel.replace("+", "")}`}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <WhatsAppIcon />
                      WhatsApp
                    </a>
                    <a
                      role="menuitem"
                      href={`tel:${brand.phoneTel}`}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <PhoneIcon className="lucide lucide-phone text-muted-foreground" />
                      Call
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {menuOpen && !isDesktop && (
          <nav className="mobile-navigation bg-background lg:bg-popover lg:start-0">
            {NAV.map((item) => (
              <a
                key={item.href}
                className="block py-4 text-xl hover:text-muted-foreground lg:rounded-lg lg:px-4 lg:py-3 lg:text-[15px] lg:hover:bg-accent"
                href={item.href}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-hairline pt-4 lg:mt-1 lg:p-3">
              <a
                className="inline-flex h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                href="/bookings"
              >
                <UserIcon width={18} height={18} />
                Account
              </a>
              <div className="relative" ref={langRef}>
                <button
                  className={`${btnOutline} h-11 border-primary/30 px-4 text-[15px] hover:bg-primary/5`}
                  type="button"
                  aria-label="Language: English"
                  aria-haspopup="menu"
                  aria-expanded={langOpen}
                  onClick={() => setLangOpen((v) => !v)}
                >
                  <GlobeIcon />
                  <span>EN</span>
                </button>
                {langOpen && (
                  <div
                    role="menu"
                    aria-label="Language"
                    className="absolute end-0 bottom-full z-[4000] mb-2 w-48 rounded-md border bg-popover p-1.5 text-popover-foreground shadow-md"
                  >
                    {LANGS.map(({ code, label, Flag }) => (
                      <a
                        key={code}
                        role="menuitem"
                        href={code === "en" ? "/" : `/${code}/`}
                        hrefLang={code}
                        lang={code}
                        aria-current={code === "en" ? "true" : undefined}
                        className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent hover:text-accent-foreground ${code === "en" ? "font-medium" : ""}`}
                      >
                        <Flag />
                        <span className="flex-1">{label}</span>
                        {code === "en" && <CheckIcon className="lucide lucide-check text-primary" />}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>
    </div>
  );
}
