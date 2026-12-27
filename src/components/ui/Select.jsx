import { ChevronDown } from 'lucide-react';

export default function Select({
  className = '',
  wrapperClassName = '',
  children,
  ...props
}) {
  return (
    <div className={`relative inline-flex items-center ${wrapperClassName}`}>
      <select
        className={`appearance-none bg-none pl-3.5 pr-9 py-2 ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" />
    </div>
  );
}
