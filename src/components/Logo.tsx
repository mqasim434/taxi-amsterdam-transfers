import { brand } from "../brand";

type LogoProps = {
  variant?: "header" | "footer";
};

export function Logo({ variant = "header" }: LogoProps) {
  if (variant === "footer") {
    return (
      <span className="logo-wordmark logo-wordmark-footer" aria-hidden="true">
        <span>Taxi Amsterdam</span>
        <span>Transfers</span>
      </span>
    );
  }

  return (
    <span className="logo-wordmark logo-wordmark-header" aria-hidden="true">
      Taxi Amsterdam
      <br />
      Transfers
    </span>
  );
}

export function LogoLink({ variant = "header" }: LogoProps) {
  return (
    <a href="/" aria-label={`${brand.name} home`} className={variant === "footer" ? "inline-flex" : undefined}>
      <Logo variant={variant} />
    </a>
  );
}
