import Image from 'next/image';
import logo from '../../../public/images/logo.png';
import logoMark from '../../../public/images/logo-mark.png';

/** The symbol only (cross and stethoscope), for small spaces. */
export function LogoMark({ className = 'h-10 w-auto' }: { className?: string }) {
  return <Image src={logoMark} alt="" aria-hidden="true" className={className} />;
}

/** Full logo: "Meridian Diagnostic Center". The image carries the name, so links around it get their label from the alt text. */
export function Logo({ className = 'h-11 w-auto', priority = false }: { className?: string; priority?: boolean }) {
  return <Image src={logo} alt="Meridian Diagnostic Center" priority={priority} className={className} />;
}
