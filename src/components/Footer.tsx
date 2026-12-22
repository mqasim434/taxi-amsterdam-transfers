import { brand } from "../brand";
import { InstagramIcon, TikTokIcon } from "./Icons";
import { LogoLink } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-hairline bg-background">
      <div className="mx-auto w-full max-w-[1320px] px-gutter py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))] lg:gap-10">
          <div className="flex flex-col gap-4">
            <LogoLink variant="footer" />
            <p className="max-w-[240px] text-sm leading-relaxed text-muted-foreground">{brand.tagline}</p>
            <div className="mt-1 flex flex-col gap-1.5 font-mono text-xs text-muted-foreground">
              <a href={`tel:${brand.phoneTel}`} className="transition-colors hover:text-foreground">
                {brand.phoneDisplay}
              </a>
              <a href={`mailto:${brand.email}`} className="transition-colors hover:text-foreground">
                {brand.email}
              </a>
              <div className="mt-1 flex items-center gap-3">
                <a
                  href="#"
                  aria-label={`${brand.name} Instagram`}
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  <InstagramIcon />
                </a>
                <a
                  href="#"
                  aria-label={`${brand.name} TikTok`}
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  <TikTokIcon />
                </a>
              </div>
            </div>
          </div>

          <FooterCol
            title="Services"
            links={[
              ["/sir-app", "App"],
              ["/tours", "Tours"],
              ["/group-travel", "Group travel"],
              ["/guides", "Guides"],
            ]}
          />
          <FooterCol
            title="Transport"
            links={[
              ["/taxi-amsterdam-centre", "Taxi in Amsterdam Centrum (City Centre)"],
              ["/schiphol-taxi", "Schiphol taxi"],
              ["/chauffeur-service-amsterdam", "Chauffeur service Amsterdam"],
              ["/taxibus-amsterdam", "Taxi van Amsterdam"],
              ["/minibus-hire", "Minibus hire"],
              ["/coach-hire", "Coach hire"],
            ]}
          />
          <FooterCol
            title="Company"
            links={[
              ["/about-us", "About us"],
              ["/contact", "Contact"],
              ["/faq", "FAQ"],
              ["/bookings", "Account"],
            ]}
          />
          <FooterCol
            title="Legal"
            links={[
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
            ]}
          />
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-hairline pt-6 font-mono text-[11px] text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1">
          <span>© {brand.name}</span>
          <span>CoC {brand.coc}</span>
          <span>VAT {brand.vat}</span>
          <span>{brand.address}</span>
        </div>
        <div className="mt-6 text-xs leading-relaxed text-muted-foreground">
          This site is protected by reCAPTCHA and the Google{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Privacy Policy
          </a>{" "}
          and{" "}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Terms of Service
          </a>{" "}
          apply.
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: Array<[string, string]> }) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="text-label text-muted-foreground">{title}</div>
      <nav className="flex flex-col gap-2.5 text-sm">
        {links.map(([href, label]) => (
          <a key={href} className="text-muted-foreground transition-colors hover:text-foreground" href={href}>
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}
