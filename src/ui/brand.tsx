import Image from "next/image";
import logo from "../../kalendra_logo.png";
import baznas from "../../logo_baznas.png";

export function KalendraLogo({ size }: { size: number }) {
  return <Image src={logo} alt="" width={size} height={size} loading="eager" />;
}

export function BaznasLogo({ width, height }: { width: number; height: number }) {
  return <Image className="baznas-logo" src={baznas} alt="" width={width} height={height} loading="eager" />;
}
