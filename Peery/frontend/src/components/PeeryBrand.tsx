import peeryMarkImg from '../assets/peery-mark.png';

interface PeeryBrandProps {
  /** 'dark' renders dark ink wordmark (on white backgrounds); 'light' renders white wordmark (on navy). */
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md';
  compact?: boolean;
}

/** Official Peery circular mark (downloaded locally from Figma) + lowercase wordmark. */
export default function PeeryBrand({ tone = 'dark', size = 'md', compact = false }: PeeryBrandProps) {
  const iconBox = size === 'sm' ? 'h-[32px] w-[33px]' : 'h-[39px] w-[40px]';
  const textSize = size === 'sm' ? 'text-[21px]' : 'text-[25px]';
  const textColor = tone === 'light' ? 'text-white' : 'text-text-primary';

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 select-none">
      <span
        className={`relative block shrink-0 overflow-hidden rounded-full ${iconBox}`}
        aria-hidden="true"
      >
        <img
          src={peeryMarkImg}
          alt=""
          className="pointer-events-none absolute left-[-102.12%] top-[-88.2%] h-[479.3%] w-[338.12%] max-w-none"
        />
      </span>
      {!compact && (
        <span className={`font-normal leading-none tracking-[-0.01em] ${textSize} ${textColor}`}>
          peery
        </span>
      )}
    </span>
  );
}
